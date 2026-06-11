import 'dart:convert';
import 'package:http/http.dart' as http;
import '../utils/constants.dart';

class ApiService {
  static final ApiService instance = ApiService._();
  ApiService._();
  factory ApiService() => instance;

  String? _token;

  void setToken(String? token) => _token = token;
  String? get token => _token;

  Future<Map<String, dynamic>> request(
    String endpoint, {
    String method = 'GET',
    Map<String, dynamic>? body,
  }) async {
    final uri = Uri.parse('${ApiConstants.baseUrl}$endpoint');
    final headers = {
      'Content-Type': 'application/json',
      if (_token != null) 'Authorization': 'Bearer $_token',
    };

    http.Response response;
    switch (method) {
      case 'POST':
        response = await http.post(uri, headers: headers, body: jsonEncode(body));
        break;
      case 'PUT':
        response = await http.put(uri, headers: headers, body: jsonEncode(body));
        break;
      case 'DELETE':
        response = await http.delete(uri, headers: headers);
        break;
      default:
        response = await http.get(uri, headers: headers);
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400) {
      throw Exception(data['message'] ?? 'Request failed');
    }
    return data;
  }

  Future<Map<String, dynamic>> uploadFile({
    required List<int> bytes,
    required String filename,
    required String type,
  }) async {
    final uri = Uri.parse('${ApiConstants.baseUrl}/uploads?type=$type');
    final request = http.MultipartRequest('POST', uri);
    if (_token != null) {
      request.headers['Authorization'] = 'Bearer $_token';
    }
    request.files.add(http.MultipartFile.fromBytes('file', bytes, filename: filename));
    final streamed = await request.send();
    final response = await http.Response.fromStream(streamed);
    final data = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400) {
      throw Exception(data['message'] ?? 'Upload failed');
    }
    return data;
  }

  Future<Map<String, dynamic>> login(String identifier, String password) {
    return request('/auth/login', method: 'POST', body: {
      'identifier': identifier,
      'password': password,
    });
  }

  Future<Map<String, dynamic>> register(Map<String, dynamic> data) {
    return request('/auth/register', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> verifyOtp(String phone, String code) {
    return request('/auth/verify-otp', method: 'POST', body: {
      'phone': phone,
      'code': code,
    });
  }

  Future<Map<String, dynamic>> getProfile() => request('/users/me');

  Future<Map<String, dynamic>> getProducts({Map<String, String>? filters}) {
    final query = filters != null ? '?${Uri(queryParameters: filters).query}' : '';
    return request('/products$query');
  }

  Future<Map<String, dynamic>> getProduct(String id) => request('/products/$id');

  Future<Map<String, dynamic>> getOrders() => request('/orders');

  Future<Map<String, dynamic>> getPaymentMethods() => request('/payments/methods');

  Future<Map<String, dynamic>> checkout(Map<String, dynamic> data) {
    return request('/checkout', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> getPaymentStatus(String paymentId) {
    return request('/payments/$paymentId/status');
  }

  Future<Map<String, dynamic>> applyForJob(String jobId, Map<String, dynamic> data) {
    return request('/jobs/$jobId/apply', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> getJobs() => request('/jobs');

  Future<Map<String, dynamic>> getJob(String id) => request('/jobs/$id');

  Future<Map<String, dynamic>> createProduct(Map<String, dynamic> data) {
    return request('/products', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> getRegions() => request('/locations/regions');

  Future<Map<String, dynamic>> getDistricts(String regionId) =>
      request('/locations/regions/$regionId/districts');

  Future<Map<String, dynamic>> getWards(String districtId) =>
      request('/locations/districts/$districtId/wards');

  Future<Map<String, dynamic>> getStreets(String wardId) =>
      request('/locations/wards/$wardId/streets');

  Future<Map<String, dynamic>> searchHostels({Map<String, String>? filters}) {
    final query = filters != null && filters.isNotEmpty
        ? '?${Uri(queryParameters: filters).query}'
        : '';
    return request('/hostels/search$query');
  }

  Future<Map<String, dynamic>> getProperties({Map<String, String>? filters}) {
    final query = filters != null && filters.isNotEmpty
        ? '?${Uri(queryParameters: filters).query}'
        : '';
    return request('/properties$query');
  }

  Future<Map<String, dynamic>> getProperty(String id) => request('/properties/$id');

  Future<Map<String, dynamic>> bookProperty(String id, Map<String, dynamic> data) {
    return request('/properties/$id/book', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> getHostels() => request('/hostels');

  Future<Map<String, dynamic>> getHostel(String id) => request('/hostels/$id');

  Future<Map<String, dynamic>> createHostelBooking(Map<String, dynamic> data) {
    return request('/hostel/bookings', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> getMyHostelBookings() => request('/hostel/my-bookings');
}
