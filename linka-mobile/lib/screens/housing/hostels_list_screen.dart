import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';
import '../../widgets/location_dropdowns.dart';
import 'hostel_detail_screen.dart';

class HostelsListScreen extends StatefulWidget {
  const HostelsListScreen({super.key});

  @override
  State<HostelsListScreen> createState() => _HostelsListScreenState();
}

class _HostelsListScreenState extends State<HostelsListScreen> {
  final _api = ApiService();
  final _searchController = TextEditingController();
  List<dynamic> _hostels = [];
  bool _loading = true;
  bool _availableOnly = true;
  Map<String, String?> _location = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final hasLocation = _location.values.any((v) => v != null && v!.isNotEmpty);
      final hasQuery = _searchController.text.trim().isNotEmpty;

      if (hasLocation || hasQuery || _availableOnly) {
        final filters = <String, String>{};
        _location.forEach((k, v) {
          if (v != null && v.isNotEmpty) filters[k] = v;
        });
        if (hasQuery) filters['q'] = _searchController.text.trim();
        if (_availableOnly) filters['available_only'] = 'true';
        final res = await _api.searchHostels(filters: filters);
        setState(() {
          _hostels = res['data'] as List<dynamic>? ?? [];
          _loading = false;
        });
      } else {
        final res = await _api.getHostels();
        setState(() {
          _hostels = res['data']?['hostels'] ?? [];
          _loading = false;
        });
      }
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Hostels')),
      body: Column(
        children: [
          Expanded(
            flex: 0,
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _searchController,
                    decoration: const InputDecoration(
                      labelText: 'Jina / alama ya karibu',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  LocationDropdowns(
                    onLocationChange: (loc) => _location = loc,
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Vyumba vinavyopatikana tu'),
                    value: _availableOnly,
                    onChanged: (v) => setState(() => _availableOnly = v ?? true),
                  ),
                  FilledButton(
                    onPressed: _load,
                    style: FilledButton.styleFrom(backgroundColor: AppColors.primary),
                    child: const Text('Tafuta Hostels'),
                  ),
                ],
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _hostels.isEmpty
                    ? const Center(child: Text('Hakuna hostels'))
                    : ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _hostels.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (context, i) {
                          final h = _hostels[i] as Map<String, dynamic>;
                          final loc = h['location'] as Map<String, dynamic>?;
                          final price = h['price_range'] as Map<String, dynamic>?;
                          return Card(
                            child: ListTile(
                              title: Text(h['name']?.toString() ?? ''),
                              subtitle: Text(
                                '📍 ${loc?['full_address'] ?? h['address'] ?? ''}',
                              ),
                              trailing: price?['min'] != null
                                  ? Text(
                                      'From ${price!['min']}',
                                      style: const TextStyle(
                                        color: AppColors.primary,
                                        fontSize: 12,
                                      ),
                                    )
                                  : null,
                              onTap: () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => HostelDetailScreen(
                                    hostelId: h['id'].toString(),
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }
}
