import 'package:flutter/material.dart';
import '../../utils/constants.dart';
import '../../widgets/bottom_nav_bar.dart';
import '../products/product_list_screen.dart';
import '../profile/profile_screen.dart';
import '../cart/cart_screen.dart';
import '../orders/orders_screen.dart';
import '../housing/housing_hub_screen.dart';
import '../jobs/jobs_list_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _index = 0;

  final _screens = const [
    _HomeDashboard(),
    ProductListScreen(),
    CartScreen(),
    OrdersScreen(),
    ProfileScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: _screens[_index],
      bottomNavigationBar: LinkaBottomNav(
        currentIndex: _index,
        onTap: (i) => setState(() => _index = i),
      ),
    );
  }
}

class _HomeDashboard extends StatelessWidget {
  const _HomeDashboard();

  @override
  Widget build(BuildContext context) {
    final categories = <(String, String, VoidCallback)>[
      ('🛍️', 'Buy/Sell', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ProductListScreen()))),
      ('🏠', 'Housing', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const HousingHubScreen()))),
      ('💼', 'Jobs', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const JobsListScreen()))),
      ('👨‍💻', 'Freelance', () {}),
      ('📝', 'Notes', () {}),
      ('🎫', 'Events', () {}),
    ];

    return SafeArea(
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('LINKA', style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: AppColors.primary)),
                  const SizedBox(height: 16),
                  TextField(
                    decoration: InputDecoration(
                      hintText: 'Search products, houses, jobs...',
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
                      prefixIcon: const Icon(Icons.search),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text('Categories', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: AppColors.secondary)),
                  const SizedBox(height: 12),
                  GridView.count(
                    crossAxisCount: 3,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    children: categories.map((c) => Card(
                      child: InkWell(
                        onTap: c.$3,
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(c.$1, style: const TextStyle(fontSize: 28)),
                            const SizedBox(height: 4),
                            Text(c.$2, style: const TextStyle(fontSize: 12)),
                          ],
                        ),
                      ),
                    )).toList(),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

