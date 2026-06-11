import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/cart_provider.dart';
import '../../services/api_service.dart';
import '../../services/auth_service.dart';
import '../../utils/constants.dart';
import '../auth/login_screen.dart';

class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({super.key});

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _api = ApiService();
  final _addressController = TextEditingController();
  final _phoneController = TextEditingController(text: DemoLogin.phone.replaceFirst('255', '0'));

  String _category = 'mobile_money';
  String _provider = 'mpesa';
  bool _loading = false;
  String? _message;
  String? _controlNumber;
  String? _error;

  Map<String, dynamic>? _methods;

  @override
  void initState() {
    super.initState();
    _checkAuth();
    _loadMethods();
  }

  Future<void> _checkAuth() async {
    final auth = AuthService();
    await auth.loadToken();
    if (!await auth.isLoggedIn() && mounted) {
      Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
    }
  }

  Future<void> _loadMethods() async {
    try {
      final res = await _api.getPaymentMethods();
      setState(() => _methods = res['data'] as Map<String, dynamic>?);
    } catch (_) {}
  }

  List<Map<String, dynamic>> get _currentMethods {
    if (_methods == null) return [];
    if (_category == 'bank') {
      return List<Map<String, dynamic>>.from(_methods!['banks'] ?? []);
    }
    if (_category == 'other') {
      return List<Map<String, dynamic>>.from(_methods!['other'] ?? []);
    }
    return List<Map<String, dynamic>>.from(_methods!['mobile_money'] ?? []);
  }

  String get _paymentType {
    if (_category == 'bank') return 'bank';
    if (_category == 'other') return _provider == 'wallet' ? 'wallet' : 'cash';
    return 'mobile_money';
  }

  Future<void> _pollPayment(String paymentId) async {
    for (var i = 0; i < 30; i++) {
      await Future.delayed(const Duration(seconds: 2));
      try {
        final st = await _api.getPaymentStatus(paymentId);
        final status = st['data']?['status']?.toString() ?? '';
        if (status == 'success' || status == 'completed') {
          if (mounted) setState(() => _message = 'Payment confirmed!');
          return;
        }
        if (status == 'failed' && mounted) {
          setState(() => _error = 'Payment failed');
          return;
        }
      } catch (_) {}
    }
  }

  String _formatPhone(String phone) {
    if (phone.startsWith('255')) return phone;
    return '255${phone.replaceFirst(RegExp(r'^0'), '')}';
  }

  Future<void> _pay() async {
    final cart = context.read<CartProvider>();
    if (cart.items.isEmpty) return;

    setState(() {
      _loading = true;
      _error = null;
      _message = null;
      _controlNumber = null;
    });

    try {
      final phone = _formatPhone(_phoneController.text.trim());
      final res = await _api.checkout({
        'items': cart.items
            .map((i) => {'product_id': i.productId, 'quantity': i.quantity})
            .toList(),
        'delivery_address': {'address': _addressController.text.trim(), 'phone': phone},
        'payment_method': {
          'type': _paymentType,
          'provider': _provider,
          'account': phone,
        },
      });

      final data = res['data'] as Map<String, dynamic>? ?? {};
      final status = data['status']?.toString() ?? '';
      cart.clear();

      if (data['control_number'] != null) {
        setState(() {
          _controlNumber = data['control_number'].toString();
          _message = data['instruction']?.toString() ?? 'Pay using the control number above';
        });
      } else if (status == 'completed' || data['wallet_balance_after'] != null) {
        setState(() => _message = 'Payment completed!');
      } else if (status == 'awaiting_cash') {
        setState(() => _message = 'Order confirmed — pay cash on delivery');
      } else if (status == 'pending' && data['payment_id'] != null) {
        setState(() => _message = data['message']?.toString() ?? 'STK push sent. Enter PIN on your phone.');
        _pollPayment(data['payment_id'].toString());
      } else {
        setState(() => _message = data['message']?.toString() ?? 'Order placed. Check Orders tab.');
      }
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final cart = context.watch<CartProvider>();
    final methods = _currentMethods;

    return Scaffold(
      appBar: AppBar(title: const Text('Checkout')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Order summary', style: TextStyle(fontWeight: FontWeight.bold)),
                  ...cart.items.map((i) => Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(child: Text('${i.title} × ${i.quantity}')),
                            Text('TZS ${(i.price * i.quantity).toStringAsFixed(0)}'),
                          ],
                        ),
                      )),
                  const Divider(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Total', style: TextStyle(fontWeight: FontWeight.bold)),
                      Text(
                        'TZS ${cart.total.toStringAsFixed(0)}',
                        style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.primary),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _addressController,
            decoration: const InputDecoration(
              labelText: 'Delivery address',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 16),
          const Text('Payment category', style: TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              _catChip('mobile_money', '📱 Mobile'),
              _catChip('bank', '🏦 Bank'),
              _catChip('other', '💵 Other'),
            ],
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(
            value: methods.any((m) => m['name'] == _provider)
                ? _provider
                : (methods.isNotEmpty ? methods.first['name'] as String : _provider),
            decoration: const InputDecoration(labelText: 'Payment method', border: OutlineInputBorder()),
            items: methods.isEmpty
                ? [const DropdownMenuItem(value: 'mpesa', child: Text('M-Pesa'))]
                : methods
                    .map((m) => DropdownMenuItem(
                          value: m['name'] as String,
                          child: Text(m['display_name']?.toString() ?? m['name'].toString()),
                        ))
                    .toList(),
            onChanged: (v) => setState(() => _provider = v ?? _provider),
          ),
          if (_paymentType == 'mobile_money' && _provider != 'halopesa') ...[
            const SizedBox(height: 16),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Phone number',
                hintText: '0712345678',
                border: OutlineInputBorder(),
              ),
            ),
          ],
          if (_error != null) ...[
            const SizedBox(height: 16),
            Text(_error!, style: const TextStyle(color: AppColors.error)),
          ],
          if (_controlNumber != null) ...[
            const SizedBox(height: 16),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                border: Border.all(color: AppColors.primary, width: 2),
                borderRadius: BorderRadius.circular(12),
                color: AppColors.primary.withValues(alpha: 0.08),
              ),
              child: Column(
                children: [
                  const Text('YOUR CONTROL NUMBER', style: TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  Text(_controlNumber!, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold, letterSpacing: 2)),
                ],
              ),
            ),
          ],
          if (_message != null) ...[
            const SizedBox(height: 16),
            Text(_message!, style: const TextStyle(color: AppColors.success)),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _loading || cart.items.isEmpty ? null : _pay,
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.primary,
              padding: const EdgeInsets.symmetric(vertical: 14),
            ),
            child: Text(_loading ? 'Processing...' : 'Pay TZS ${cart.total.toStringAsFixed(0)}'),
          ),
        ],
      ),
    );
  }

  Widget _catChip(String value, String label) {
    final selected = _category == value;
    return ChoiceChip(
      label: Text(label),
      selected: selected,
      selectedColor: AppColors.primary.withValues(alpha: 0.2),
      onSelected: (_) {
        setState(() {
          _category = value;
          List<Map<String, dynamic>> list;
          if (value == 'bank') {
            list = List<Map<String, dynamic>>.from(_methods?['banks'] ?? []);
          } else if (value == 'other') {
            list = List<Map<String, dynamic>>.from(_methods?['other'] ?? []);
          } else {
            list = List<Map<String, dynamic>>.from(_methods?['mobile_money'] ?? []);
          }
          if (list.isNotEmpty) _provider = list.first['name'] as String;
        });
      },
    );
  }

  @override
  void dispose() {
    _addressController.dispose();
    _phoneController.dispose();
    super.dispose();
  }
}
