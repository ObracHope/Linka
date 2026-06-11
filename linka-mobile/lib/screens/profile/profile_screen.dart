import 'package:flutter/material.dart';

import '../../services/auth_service.dart';

import '../../utils/constants.dart';

import '../auth/login_screen.dart';

import '../bookings/my_bookings_screen.dart';

import '../orders/orders_screen.dart';

import '../jobs/jobs_list_screen.dart';

import '../seller/create_product_screen.dart';



class ProfileScreen extends StatefulWidget {

  const ProfileScreen({super.key});



  @override

  State<ProfileScreen> createState() => _ProfileScreenState();

}



class _ProfileScreenState extends State<ProfileScreen> {

  final _auth = AuthService();

  String? _name;

  bool _loggedIn = false;



  @override

  void initState() {

    super.initState();

    _load();

  }



  Future<void> _load() async {

    final loggedIn = await _auth.isLoggedIn();

    final name = await _auth.getUserName();

    if (mounted) setState(() { _loggedIn = loggedIn; _name = name; });

  }



  Future<void> _logout() async {

    await _auth.logout();

    if (!mounted) return;

    Navigator.of(context).pushAndRemoveUntil(

      MaterialPageRoute(builder: (_) => const LoginScreen()),

      (_) => false,

    );

  }



  void _nav(Widget screen) {

    if (!_loggedIn) {

      Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));

      return;

    }

    Navigator.push(context, MaterialPageRoute(builder: (_) => screen));

  }



  @override

  Widget build(BuildContext context) {

    return ListView(

      padding: const EdgeInsets.all(16),

      children: [

        const CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40)),

        const SizedBox(height: 12),

        Text(_name ?? 'Guest User', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),

        const SizedBox(height: 24),

        _tile(Icons.shopping_bag_outlined, 'My Orders', () => _nav(const OrdersScreen())),

        _tile(Icons.home_work_outlined, 'My Bookings', () => _nav(const MyBookingsScreen())),

        _tile(Icons.work_outline, 'Jobs', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const JobsListScreen()))),

        _tile(Icons.sell_outlined, 'Sell a Product', () => _nav(const CreateProductScreen())),

        _tile(Icons.account_balance_wallet_outlined, 'Wallet', () {}),

        _tile(Icons.notifications_outlined, 'Notifications', () {}),

        _tile(Icons.settings_outlined, 'Settings', () {}),

        const SizedBox(height: 16),

        if (_loggedIn)

          ListTile(

            leading: const Icon(Icons.logout, color: AppColors.error),

            title: const Text('Logout'),

            onTap: _logout,

          )

        else

          ListTile(

            leading: const Icon(Icons.login, color: AppColors.primary),

            title: const Text('Sign in'),

            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())),

          ),

      ],

    );

  }



  Widget _tile(IconData icon, String title, VoidCallback onTap) {

    return Card(

      margin: const EdgeInsets.only(bottom: 8),

      child: ListTile(

        leading: Icon(icon),

        title: Text(title),

        trailing: const Icon(Icons.chevron_right),

        onTap: onTap,

      ),

    );

  }

}


