import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';

class PropertyDetailScreen extends StatefulWidget {
  final String propertyId;
  const PropertyDetailScreen({super.key, required this.propertyId});

  @override
  State<PropertyDetailScreen> createState() => _PropertyDetailScreenState();
}

class _PropertyDetailScreenState extends State<PropertyDetailScreen> {
  final _api = ApiService();
  Map<String, dynamic>? _property;
  final _checkInController = TextEditingController(text: '2026-08-01');
  bool _loading = true;
  String? _message;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await _api.getProperty(widget.propertyId);
      setState(() {
        _property = res['data'] as Map<String, dynamic>?;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _book() async {
    try {
      final res = await _api.bookProperty(widget.propertyId, {
        'check_in': _checkInController.text,
        'minimum_stay': 6,
        'tenant_phone': DemoLogin.phone,
      });
      setState(() {
        _message = 'Booked! Upfront TZS ${res['data']?['total_upfront']}';
      });
    } catch (e) {
      setState(() => _message = e.toString().replaceFirst('Exception: ', ''));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final p = _property;
    if (p == null) return const Scaffold(body: Center(child: Text('Property not found')));

    return Scaffold(
      appBar: AppBar(title: Text(p['title']?.toString() ?? 'Property')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'TZS ${p['price_per_month']}/month',
            style: const TextStyle(fontSize: 22, color: AppColors.primary, fontWeight: FontWeight.bold),
          ),
          Text('Deposit: TZS ${p['deposit_required']}'),
          const SizedBox(height: 12),
          Text(p['description']?.toString() ?? ''),
          if (p['status'] == 'available') ...[
            const SizedBox(height: 24),
            TextField(
              controller: _checkInController,
              decoration: const InputDecoration(labelText: 'Check-in (YYYY-MM-DD)', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: _book,
              style: FilledButton.styleFrom(backgroundColor: AppColors.primary),
              child: const Text('BOOK NOW'),
            ),
          ],
          if (_message != null) ...[
            const SizedBox(height: 12),
            Text(_message!),
          ],
        ],
      ),
    );
  }

  @override
  void dispose() {
    _checkInController.dispose();
    super.dispose();
  }
}
