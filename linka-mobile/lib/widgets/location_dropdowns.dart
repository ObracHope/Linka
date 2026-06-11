import 'package:flutter/material.dart';
import '../services/api_service.dart';

class LocationDropdowns extends StatefulWidget {
  final void Function(Map<String, String?>) onLocationChange;
  final Map<String, String?>? initialValues;

  const LocationDropdowns({
    super.key,
    required this.onLocationChange,
    this.initialValues,
  });

  @override
  State<LocationDropdowns> createState() => _LocationDropdownsState();
}

class _LocationDropdownsState extends State<LocationDropdowns> {
  final _api = ApiService();

  List<dynamic> _regions = [];
  List<dynamic> _districts = [];
  List<dynamic> _wards = [];
  List<dynamic> _streets = [];

  String? _regionId;
  String? _districtId;
  String? _wardId;
  String? _streetId;
  String _houseNumber = '';

  bool _loadingRegions = false;
  bool _loadingDistricts = false;
  bool _loadingWards = false;
  bool _loadingStreets = false;

  @override
  void initState() {
    super.initState();
    _regionId = widget.initialValues?['region_id'];
    _districtId = widget.initialValues?['district_id'];
    _wardId = widget.initialValues?['ward_id'];
    _streetId = widget.initialValues?['street_id'];
    _houseNumber = widget.initialValues?['house_number'] ?? '';
    _loadRegions();
    if (_regionId != null) _loadDistricts(_regionId!);
    if (_districtId != null) _loadWards(_districtId!);
    if (_wardId != null) _loadStreets(_wardId!);
  }

  void _notify() {
    widget.onLocationChange({
      'region_id': _regionId,
      'district_id': _districtId,
      'ward_id': _wardId,
      'street_id': _streetId,
      'house_number': _houseNumber.isEmpty ? null : _houseNumber,
    });
  }

  Future<void> _loadRegions() async {
    setState(() => _loadingRegions = true);
    try {
      final res = await _api.getRegions();
      setState(() => _regions = res['data'] as List<dynamic>? ?? []);
    } finally {
      if (mounted) setState(() => _loadingRegions = false);
    }
  }

  Future<void> _loadDistricts(String regionId) async {
    setState(() => _loadingDistricts = true);
    try {
      final res = await _api.getDistricts(regionId);
      setState(() => _districts = res['data'] as List<dynamic>? ?? []);
    } finally {
      if (mounted) setState(() => _loadingDistricts = false);
    }
  }

  Future<void> _loadWards(String districtId) async {
    setState(() => _loadingWards = true);
    try {
      final res = await _api.getWards(districtId);
      setState(() => _wards = res['data'] as List<dynamic>? ?? []);
    } finally {
      if (mounted) setState(() => _loadingWards = false);
    }
  }

  Future<void> _loadStreets(String wardId) async {
    setState(() => _loadingStreets = true);
    try {
      final res = await _api.getStreets(wardId);
      setState(() => _streets = res['data'] as List<dynamic>? ?? []);
    } finally {
      if (mounted) setState(() => _loadingStreets = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DropdownButtonFormField<String>(
          decoration: const InputDecoration(
            labelText: 'Mkoa (Region)',
            border: OutlineInputBorder(),
          ),
          value: _regionId,
          items: [
            const DropdownMenuItem(value: null, child: Text('-- Chagua Mkoa --')),
            ..._regions.map((r) => DropdownMenuItem(
                  value: r['id'].toString(),
                  child: Text('${r['name_sw']} (${r['name']})'),
                )),
          ],
          onChanged: _loadingRegions
              ? null
              : (value) {
                  setState(() {
                    _regionId = value;
                    _districtId = null;
                    _wardId = null;
                    _streetId = null;
                    _districts = [];
                    _wards = [];
                    _streets = [];
                  });
                  if (value != null) _loadDistricts(value);
                  _notify();
                },
        ),
        if (_loadingDistricts) const LinearProgressIndicator(),
        if (_regionId != null) ...[
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            decoration: const InputDecoration(
              labelText: 'Wilaya (District)',
              border: OutlineInputBorder(),
            ),
            value: _districtId,
            items: [
              const DropdownMenuItem(value: null, child: Text('-- Chagua Wilaya --')),
              ..._districts.map((d) => DropdownMenuItem(
                    value: d['id'].toString(),
                    child: Text('${d['name_sw']} (${d['name']})'),
                  )),
            ],
            onChanged: (value) {
              setState(() {
                _districtId = value;
                _wardId = null;
                _streetId = null;
                _wards = [];
                _streets = [];
              });
              if (value != null) _loadWards(value);
              _notify();
            },
          ),
        ],
        if (_loadingWards) const LinearProgressIndicator(),
        if (_districtId != null) ...[
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            decoration: const InputDecoration(
              labelText: 'Kata (Ward)',
              border: OutlineInputBorder(),
            ),
            value: _wardId,
            items: [
              const DropdownMenuItem(value: null, child: Text('-- Chagua Kata --')),
              ..._wards.map((w) => DropdownMenuItem(
                    value: w['id'].toString(),
                    child: Text(
                      w['postal_code'] != null
                          ? '${w['name_sw']} · ${w['postal_code']}'
                          : '${w['name_sw']} (${w['name']})',
                    ),
                  )),
            ],
            onChanged: (value) {
              setState(() {
                _wardId = value;
                _streetId = null;
                _streets = [];
              });
              if (value != null) _loadStreets(value);
              _notify();
            },
          ),
        ],
        if (_loadingStreets) const LinearProgressIndicator(),
        if (_wardId != null) ...[
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            decoration: const InputDecoration(
              labelText: 'Mtaa (Street)',
              border: OutlineInputBorder(),
            ),
            value: _streetId,
            items: [
              const DropdownMenuItem(value: null, child: Text('-- Chagua Mtaa --')),
              ..._streets.map((s) => DropdownMenuItem(
                    value: s['id'].toString(),
                    child: Text(s['name_sw'].toString()),
                  )),
            ],
            onChanged: (value) {
              setState(() => _streetId = value);
              _notify();
            },
          ),
        ],
        const SizedBox(height: 12),
        TextFormField(
          decoration: const InputDecoration(
            labelText: 'Nyumba Namba (si lazima)',
            border: OutlineInputBorder(),
          ),
          initialValue: _houseNumber,
          onChanged: (value) {
            _houseNumber = value;
            _notify();
          },
        ),
      ],
    );
  }
}
