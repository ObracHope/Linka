import 'package:shared_preferences/shared_preferences.dart';
import 'api_service.dart';

class AuthService {
  final ApiService _api = ApiService();
  static const _tokenKey = 'linka_token';
  static const _userKey = 'linka_user';

  Future<void> loadToken() async {
    final prefs = await SharedPreferences.getInstance();
    _api.setToken(prefs.getString(_tokenKey));
  }

  Future<Map<String, dynamic>> login(String identifier, String password) async {
    final res = await _api.login(identifier, password);
    await _saveSession(res['data']);
    return res;
  }

  Future<Map<String, dynamic>> register(Map<String, dynamic> data) async {
    return _api.request('/auth/register', method: 'POST', body: data);
  }

  Future<Map<String, dynamic>> verifyOtp(String phone, String code) async {
    final res = await _api.request('/auth/verify-otp', method: 'POST', body: {
      'phone': phone,
      'code': code,
    });
    await _saveSession(res['data']);
    return res;
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.remove(_userKey);
    _api.setToken(null);
  }

  Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(_tokenKey);
    if (token != null) _api.setToken(token);
    return token != null;
  }

  Future<String?> getUserName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_userKey);
  }

  ApiService get api => _api;

  Future<void> _saveSession(Map<String, dynamic> data) async {
    final token = data['access_token'] as String?;
    final user = data['user'] as Map<String, dynamic>?;
    final prefs = await SharedPreferences.getInstance();
    if (token != null) {
      await prefs.setString(_tokenKey, token);
      _api.setToken(token);
    }
    if (user != null) {
      await prefs.setString(_userKey, user['full_name']?.toString() ?? '');
    }
  }
}
