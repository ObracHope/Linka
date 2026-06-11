import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../services/upload_service.dart';
import '../../utils/constants.dart';

class JobApplyScreen extends StatefulWidget {
  final String jobId;
  final String jobTitle;
  const JobApplyScreen({super.key, required this.jobId, required this.jobTitle});

  @override
  State<JobApplyScreen> createState() => _JobApplyScreenState();
}

class _JobApplyScreenState extends State<JobApplyScreen> {
  final _api = ApiService();
  final _upload = UploadService();
  final _coverController = TextEditingController();
  String? _cvUrl;
  String? _cvName;
  bool _uploading = false;
  bool _loading = false;
  String? _message;
  String? _error;
  Map<String, dynamic>? _job;

  @override
  void initState() {
    super.initState();
    _api.getJob(widget.jobId).then((res) {
      if (mounted) setState(() => _job = res['data'] as Map<String, dynamic>?);
    });
  }

  Future<void> _pickCv() async {
    setState(() {
      _uploading = true;
      _error = null;
    });
    try {
      final url = await _upload.pickAndUploadCv();
      setState(() {
        _cvUrl = url;
        _cvName = 'CV uploaded';
      });
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _uploading = false);
    }
  }

  Future<void> _apply() async {
    if (_cvUrl == null) {
      setState(() => _error = 'Please upload your CV (PDF)');
      return;
    }
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await _api.applyForJob(widget.jobId, {
        'cv_url': _cvUrl,
        'cover_letter': _coverController.text.trim(),
      });
      setState(() => _message = 'Application submitted!');
    } catch (e) {
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.jobTitle)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_job != null) ...[
            Text(_job!['description']?.toString() ?? '', style: const TextStyle(color: AppColors.textSecondary)),
            const SizedBox(height: 24),
          ],
          const Text('Apply', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: _uploading ? null : _pickCv,
            icon: _uploading
                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2))
                : const Icon(Icons.upload_file),
            label: Text(_cvName ?? 'Upload CV (PDF)'),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _coverController,
            decoration: const InputDecoration(
              labelText: 'Cover letter (optional)',
              border: OutlineInputBorder(),
            ),
            maxLines: 4,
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
            onPressed: _loading ? null : _apply,
            style: FilledButton.styleFrom(backgroundColor: AppColors.primary, padding: const EdgeInsets.symmetric(vertical: 14)),
            child: Text(_loading ? 'Submitting...' : 'Submit Application'),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _coverController.dispose();
    super.dispose();
  }
}
