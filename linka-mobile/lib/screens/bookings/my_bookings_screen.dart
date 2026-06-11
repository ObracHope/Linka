import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';

class MyBookingsScreen extends StatefulWidget {
  const MyBookingsScreen({super.key});

  @override
  State<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends State<MyBookingsScreen> {
  final _api = ApiService();
  List<dynamic> _bookings = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await _api.getMyHostelBookings();
      setState(() {
        _bookings = res['data']?['bookings'] ?? [];
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString().replaceFirst('Exception: ', '');
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My Bookings')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _bookings.isEmpty
                  ? const Center(child: Text('No hostel bookings yet'))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: _bookings.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 8),
                        itemBuilder: (context, i) {
                          final b = _bookings[i] as Map<String, dynamic>;
                          return Card(
                            child: ListTile(
                              title: Text(b['booking_number']?.toString() ?? 'Booking'),
                              subtitle: Text('${b['hostel_name']} · Room ${b['room_number']}\n${b['check_in']} → ${b['check_out']}'),
                              isThreeLine: true,
                              trailing: Text(
                                b['status']?.toString() ?? '',
                                style: TextStyle(
                                  color: b['status'] == 'confirmed' ? AppColors.success : AppColors.textSecondary,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
    );
  }
}
