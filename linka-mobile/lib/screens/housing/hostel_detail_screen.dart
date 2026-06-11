import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';
import 'room_booking_screen.dart';

class HostelDetailScreen extends StatefulWidget {
  final String hostelId;
  const HostelDetailScreen({super.key, required this.hostelId});

  @override
  State<HostelDetailScreen> createState() => _HostelDetailScreenState();
}

class _HostelDetailScreenState extends State<HostelDetailScreen> {
  final _api = ApiService();
  Map<String, dynamic>? _hostel;
  List<dynamic> _rooms = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await _api.getHostel(widget.hostelId);
      final data = res['data'] as Map<String, dynamic>?;
      setState(() {
        _hostel = data?['hostel'] as Map<String, dynamic>?;
        _rooms = data?['rooms'] as List<dynamic>? ?? [];
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(body: Center(child: CircularProgressIndicator()));
    final h = _hostel;
    if (h == null) return const Scaffold(body: Center(child: Text('Hostel not found')));

    return Scaffold(
      appBar: AppBar(title: Text(h['name']?.toString() ?? 'Hostel')),
      body: ListView(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('★ ${h['rating']} (${h['total_reviews']} reviews)'),
                Text(h['address']?.toString() ?? '', style: const TextStyle(color: AppColors.textSecondary)),
                if (h['rules'] != null) ...[
                  const SizedBox(height: 8),
                  Text('Rules: ${h['rules']}', style: const TextStyle(fontSize: 12)),
                ],
              ],
            ),
          ),
          const Padding(
            padding: EdgeInsets.symmetric(horizontal: 16),
            child: Text('ROOMS AVAILABLE', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
          ..._rooms.map((r) {
            final room = r as Map<String, dynamic>;
            final available = room['is_available'] == true;
            final cap = room['capacity'] as int? ?? 1;
            final occ = room['current_occupancy'] as int? ?? 0;
            return ListTile(
              title: Text('ROOM ${room['room_number']} — ${room['name']}'),
              subtitle: Text('TZS ${room['price_per_month']}/mo · $occ/$cap occupied'),
              trailing: Icon(
                available ? Icons.check_circle : Icons.cancel,
                color: available ? AppColors.success : AppColors.error,
              ),
              onTap: available
                  ? () => Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => RoomBookingScreen(
                            hostelId: widget.hostelId,
                            room: room,
                            hostelName: h['name']?.toString() ?? '',
                          ),
                        ),
                      )
                  : null,
            );
          }),
        ],
      ),
    );
  }
}
