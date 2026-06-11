import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../services/upload_service.dart';
import '../../utils/constants.dart';

class CreateProductScreen extends StatefulWidget {
  const CreateProductScreen({super.key});

  @override
  State<CreateProductScreen> createState() => _CreateProductScreenState();
}

class _CreateProductScreenState extends State<CreateProductScreen> {
  final _api = ApiService();
  final _upload = UploadService();
  final _titleController = TextEditingController();
  final _descController = TextEditingController();
  final _priceController = TextEditingController();
  final _locationController = TextEditingController(text: 'Dar es Salaam');
  final List<String> _imageUrls = [];
  String _condition = 'like_new';
  bool _uploading = false;
  bool _loading = false;
  String? _error;
  String? _message;

  Future<void> _addImages() async {
    setState(() {
      _uploading = true;
      _error = null;
    });
    try {
      final urls = await _upload.pickAndUploadImages();
      setState(() => _imageUrls.addAll(urls));
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _uploading = false);
    }
  }

  Future<void> _submit() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await _api.createProduct({
        'title': _titleController.text.trim(),
        'description': _descController.text.trim(),
        'price': double.parse(_priceController.text),
        'category_id': 1,
        'condition': _condition,
        'location': _locationController.text.trim(),
        'images': _imageUrls,
      });
      setState(() => _message = 'Product listed!');
      if (mounted) Navigator.pop(context);
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sell a Product')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(controller: _titleController, decoration: const InputDecoration(labelText: 'Title', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _descController, decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder()), maxLines: 3),
          const SizedBox(height: 12),
          TextField(controller: _priceController, decoration: const InputDecoration(labelText: 'Price (TZS)', border: OutlineInputBorder()), keyboardType: TextInputType.number),
          const SizedBox(height: 12),
          TextField(controller: _locationController, decoration: const InputDecoration(labelText: 'Location', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            value: _condition,
            decoration: const InputDecoration(labelText: 'Condition', border: OutlineInputBorder()),
            items: const [
              DropdownMenuItem(value: 'new', child: Text('New')),
              DropdownMenuItem(value: 'like_new', child: Text('Like New')),
              DropdownMenuItem(value: 'good', child: Text('Good')),
            ],
            onChanged: (v) => setState(() => _condition = v ?? 'like_new'),
          ),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: _uploading ? null : _addImages,
            icon: const Icon(Icons.add_photo_alternate),
            label: Text(_uploading ? 'Uploading...' : 'Add photos (${_imageUrls.length})'),
          ),
          if (_imageUrls.isNotEmpty)
            SizedBox(
              height: 80,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _imageUrls.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, i) => ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.network(_imageUrls[i], width: 80, height: 80, fit: BoxFit.cover),
                ),
              ),
            ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: const TextStyle(color: AppColors.error)),
          ],
          if (_message != null) ...[
            const SizedBox(height: 12),
            Text(_message!, style: const TextStyle(color: AppColors.success)),
          ],
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _loading ? null : _submit,
            style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.symmetric(vertical: 14)),
            child: Text(_loading ? 'Publishing...' : 'Publish Listing'),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _priceController.dispose();
    _locationController.dispose();
    super.dispose();
  }
}
