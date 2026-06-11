import 'dart:typed_data';
import 'package:file_picker/file_picker.dart';
import 'package:image_picker/image_picker.dart';
import 'api_service.dart';

class UploadService {
  final _api = ApiService();
  final _imagePicker = ImagePicker();

  Future<String> pickAndUploadImage({ImageSource source = ImageSource.gallery}) async {
    final picked = await _imagePicker.pickImage(source: source, maxWidth: 1920, imageQuality: 85);
    if (picked == null) throw Exception('No image selected');
    final bytes = await picked.readAsBytes();
    final name = picked.name.isNotEmpty ? picked.name : 'photo.jpg';
    final res = await _api.uploadFile(bytes: bytes, filename: name, type: 'product_image');
    return res['data']['url'] as String;
  }

  Future<List<String>> pickAndUploadImages({bool multiple = true}) async {
    if (multiple) {
      final result = await FilePicker.platform.pickFiles(
        type: FileType.image,
        allowMultiple: true,
        withData: true,
      );
      if (result == null || result.files.isEmpty) throw Exception('No images selected');
      final urls = <String>[];
      for (final f in result.files) {
        if (f.bytes == null) continue;
        final res = await _api.uploadFile(
          bytes: f.bytes!,
          filename: f.name,
          type: 'product_image',
        );
        urls.add(res['data']['url'] as String);
      }
      return urls;
    }
    return [await pickAndUploadImage()];
  }

  Future<String> pickAndUploadCv() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf'],
      withData: true,
    );
    if (result == null || result.files.isEmpty) throw Exception('No CV selected');
    final f = result.files.first;
    final bytes = f.bytes;
    if (bytes == null) throw Exception('Could not read file');
    final res = await _api.uploadFile(bytes: bytes, filename: f.name, type: 'cv');
    return res['data']['url'] as String;
  }

  Future<String> uploadBytes(Uint8List bytes, String filename, String type) async {
    final res = await _api.uploadFile(bytes: bytes, filename: filename, type: type);
    return res['data']['url'] as String;
  }
}
