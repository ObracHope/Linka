import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';
import '../../widgets/location_dropdowns.dart';
import 'property_detail_screen.dart';

class PropertiesListScreen extends StatefulWidget {
  const PropertiesListScreen({super.key});

  @override
  State<PropertiesListScreen> createState() => _PropertiesListScreenState();
}

class _PropertiesListScreenState extends State<PropertiesListScreen> {
  final _api = ApiService();
  final _cityController = TextEditingController();
  List<dynamic> _properties = [];
  bool _loading = true;
  String _propertyType = '';
  String _bedrooms = '';
  Map<String, String?> _location = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final filters = <String, String>{};
      if (_cityController.text.trim().isNotEmpty) {
        filters['city'] = _cityController.text.trim();
      }
      if (_propertyType.isNotEmpty) filters['property_type'] = _propertyType;
      if (_bedrooms.isNotEmpty) filters['bedrooms'] = _bedrooms;
      _location.forEach((k, v) {
        if (v != null && v.isNotEmpty) filters[k] = v;
      });
      final res = await _api.getProperties(filters: filters.isEmpty ? null : filters);
      setState(() {
        _properties = res['data']?['properties'] ?? [];
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Nyumba za Kupanga')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                TextField(
                  controller: _cityController,
                  decoration: const InputDecoration(
                    labelText: 'Mji (mf. Dar es Salaam)',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 8),
                LocationDropdowns(onLocationChange: (loc) => _location = loc),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _propertyType.isEmpty ? null : _propertyType,
                        decoration: const InputDecoration(
                          labelText: 'Aina',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: const [
                          DropdownMenuItem(value: 'house', child: Text('Nyumba')),
                          DropdownMenuItem(value: 'apartment', child: Text('Apartment')),
                          DropdownMenuItem(value: 'studio', child: Text('Studio')),
                          DropdownMenuItem(value: 'villa', child: Text('Villa')),
                        ],
                        onChanged: (v) => setState(() => _propertyType = v ?? ''),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: DropdownButtonFormField<String>(
                        value: _bedrooms.isEmpty ? null : _bedrooms,
                        decoration: const InputDecoration(
                          labelText: 'Vyumba',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        items: const [
                          DropdownMenuItem(value: '1', child: Text('1+')),
                          DropdownMenuItem(value: '2', child: Text('2+')),
                          DropdownMenuItem(value: '3', child: Text('3+')),
                        ],
                        onChanged: (v) => setState(() => _bedrooms = v ?? ''),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _load,
                    style: FilledButton.styleFrom(backgroundColor: AppColors.primary),
                    child: const Text('Tafuta'),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _properties.isEmpty
                    ? const Center(child: Text('Hakuna nyumba zilizopatikana'))
                    : ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        itemCount: _properties.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (context, i) {
                          final p = _properties[i] as Map<String, dynamic>;
                          final loc = p['location'] as Map<String, dynamic>?;
                          return Card(
                            child: ListTile(
                              title: Text(p['title']?.toString() ?? ''),
                              subtitle: Text(
                                '${p['type'] ?? ''} · ${p['bedrooms'] ?? '-'} vyumba · ${loc?['address'] ?? ''}',
                              ),
                              trailing: Text(
                                '${p['price_per_month']}/mwezi',
                                style: const TextStyle(
                                  color: AppColors.primary,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 12,
                                ),
                              ),
                              onTap: () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => PropertyDetailScreen(propertyId: p['id'].toString()),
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
    _cityController.dispose();
    super.dispose();
  }
}
