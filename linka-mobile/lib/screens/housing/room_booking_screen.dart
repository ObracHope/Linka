import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';

class RoomBookingScreen extends StatefulWidget {
  final String hostelId;
  final String hostelName;
  final Map<String, dynamic> room;

  const RoomBookingScreen({
    super.key,
    required this.hostelId,
    required this.hostelName,
    required this.room,
  });

  @override
  State<RoomBookingScreen> createState() => _RoomBookingScreenState();
}

class _RoomBookingScreenState extends State<RoomBookingScreen> {
  final _api = ApiService();
  String _checkIn = '2026-07-01';
  String _checkOut = '2026-12-31';
  int _beds = 1;
  bool _loading = false;
  String? _message;

  bool get _isShared => (widget.room['room_type']?.toString() ?? '').startsWith('shared');

  Future<void> _book() async {
    setState(() => _loading = true);
    try {
      final res = await _api.createHostelBooking({
        'room_id': widget.room['id'],
        'check_in': _checkIn,
        'check_out': _checkOut,
        'number_of_beds': _beds,
        'tenant_phone': DemoLogin.phone,
      });
      setState(() {
        _message = '${res['data']?['booking_number']} — Upfront TZS ${res['data']?['total_upfront']}';
      });
    } catch (e) {
      setState(() => _message = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final price = (widget.room['price_per_month'] as num).toDouble();
    final months = 6;
    final total = price * _beds * months;

    return Scaffold(
      appBar: AppBar(title: Text('Room ${widget.room['room_number']}')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(widget.hostelName, style: const TextStyle(fontWeight: FontWeight.bold)),
            Text(widget.room['name']?.toString() ?? ''),
            Text('TZS $price/month${_isShared ? ' per bed' : ''}', style: const TextStyle(color: AppColors.primary)),
            const SizedBox(height: 16),
            TextField(
              decoration: const InputDecoration(labelText: 'Check-in', border: OutlineInputBorder()),
              onChanged: (v) => _checkIn = v,
              controller: TextEditingController(text: _checkIn),
            ),
            const SizedBox(height: 12),
            TextField(
              decoration: const InputDecoration(labelText: 'Check-out', border: OutlineInputBorder()),
              onChanged: (v) => _checkOut = v,
              controller: TextEditingController(text: _checkOut),
            ),
            if (_isShared) ...[
              const SizedBox(height: 12),
              TextField(
                decoration: const InputDecoration(labelText: 'Beds', border: OutlineInputBorder()),
                keyboardType: TextInputType.number,
                onChanged: (v) => _beds = int.tryParse(v) ?? 1,
                controller: TextEditingController(text: '$_beds'),
              ),
            ],
            const SizedBox(height: 16),
            Text('Est. rent: TZS ${total.toStringAsFixed(0)}', style: const TextStyle(fontWeight: FontWeight.bold)),
            const Spacer(),
            if (_message != null) Text(_message!, textAlign: TextAlign.center),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: _loading ? null : _book,
              style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.symmetric(vertical: 14)),
              child: Text(_loading ? 'Booking...' : 'BOOK THIS ROOM'),
            ),
          ],
        ),
      ),
    );
  }
}
