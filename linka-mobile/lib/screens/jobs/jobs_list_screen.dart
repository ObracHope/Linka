import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../utils/constants.dart';
import 'job_apply_screen.dart';

class JobsListScreen extends StatefulWidget {
  const JobsListScreen({super.key});

  @override
  State<JobsListScreen> createState() => _JobsListScreenState();
}

class _JobsListScreenState extends State<JobsListScreen> {
  final _api = ApiService();
  List<dynamic> _jobs = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await _api.getJobs();
      setState(() {
        _jobs = res['data']?['jobs'] ?? [];
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Jobs')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _jobs.isEmpty
              ? const Center(child: Text('No jobs posted yet'))
              : ListView.separated(
                  padding: const EdgeInsets.all(16),
                  itemCount: _jobs.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 8),
                  itemBuilder: (context, i) {
                    final job = _jobs[i] as Map<String, dynamic>;
                    return Card(
                      child: ListTile(
                        title: Text(job['title']?.toString() ?? ''),
                        subtitle: Text('${job['location'] ?? 'Tanzania'} · ${job['job_type'] ?? ''}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => JobApplyScreen(
                              jobId: job['id'].toString(),
                              jobTitle: job['title']?.toString() ?? 'Job',
                            ),
                          ),
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}
