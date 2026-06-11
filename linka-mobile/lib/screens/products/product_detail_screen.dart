import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../models/cart_item.dart';
import '../../providers/cart_provider.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';

class ProductDetailScreen extends StatefulWidget {
  final String productId;
  const ProductDetailScreen({super.key, required this.productId});

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  final _api = ApiService();
  Map<String, dynamic>? _product;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await _api.getProduct(widget.productId);
      setState(() {
        _product = res['data'] as Map<String, dynamic>?;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  void _addToCart() {
    final p = _product!;
    final images = p['images'] as List<dynamic>?;
    String? img;
    if (images != null && images.isNotEmpty) {
      final first = images.first;
      img = first is Map ? first['image_url']?.toString() : first.toString();
    }
    img ??= p['image']?.toString();
    context.read<CartProvider>().addItem(CartItem(
          productId: p['id'].toString(),
          title: p['title']?.toString() ?? 'Product',
          price: (p['price'] as num).toDouble(),
          image: img,
        ));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Added to cart'), duration: Duration(seconds: 2)),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (_error != null || _product == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Product')),
        body: Center(child: Text(_error ?? 'Not found')),
      );
    }

    final p = _product!;
    final price = (p['price'] as num).toDouble();
    final images = p['images'] as List<dynamic>?;
    String? heroImage;
    if (images != null && images.isNotEmpty) {
      final first = images.first;
      heroImage = first is Map ? first['image_url']?.toString() : first.toString();
    }
    heroImage ??= p['image']?.toString();

    return Scaffold(
      appBar: AppBar(title: Text(p['title']?.toString() ?? 'Product')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          AspectRatio(
            aspectRatio: 1.2,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.grey.shade200,
                borderRadius: BorderRadius.circular(12),
                image: heroImage != null
                    ? DecorationImage(image: NetworkImage(heroImage), fit: BoxFit.cover)
                    : null,
              ),
              child: heroImage == null
                  ? const Icon(Icons.image, size: 64, color: Colors.grey)
                  : null,
            ),
          ),
          const SizedBox(height: 16),
          Text(
            p['title']?.toString() ?? '',
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Text(
            'TZS ${price.toStringAsFixed(0)}',
            style: const TextStyle(fontSize: 20, color: AppColors.primary, fontWeight: FontWeight.bold),
          ),
          if (p['location'] != null) ...[
            const SizedBox(height: 8),
            Text(p['location'].toString(), style: const TextStyle(color: AppColors.textSecondary)),
          ],
          if (p['description'] != null) ...[
            const SizedBox(height: 16),
            Text(p['description'].toString()),
          ],
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: _addToCart,
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.primary,
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              child: const Text('Add to Cart', style: TextStyle(fontSize: 16)),
            ),
          ),
        ],
      ),
    );
  }
}
