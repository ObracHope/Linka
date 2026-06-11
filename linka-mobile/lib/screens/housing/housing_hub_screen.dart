import 'package:flutter/material.dart';
import '../../utils/constants.dart';
import 'hostels_list_screen.dart';
import 'properties_list_screen.dart';

class HousingHubScreen extends StatelessWidget {
  const HousingHubScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Housing')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Two types of housing — do not mix them',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
            ),
            const SizedBox(height: 16),
            _Card(
              icon: Icons.home,
              title: 'Nyumba za Kupanga',
              subtitle: 'Houses & apartments — one unit per listing',
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PropertiesListScreen())),
            ),
            const SizedBox(height: 12),
            _Card(
              icon: Icons.bed,
              title: 'Hostels',
              subtitle: 'Buildings with multiple rooms — book per room',
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const HostelsListScreen())),
            ),
          ],
        ),
      ),
    );
  }
}

class _Card extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _Card({required this.icon, required this.title, required this.subtitle, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            children: [
              Icon(icon, size: 40, color: AppColors.primary),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Text(subtitle, style: const TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right),
            ],
          ),
        ),
      ),
    );
  }
}
