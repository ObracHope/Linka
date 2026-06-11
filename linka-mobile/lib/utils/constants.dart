import 'package:flutter/material.dart';

class AppColors {
  static const primary = Color(0xFFFF6B35);
  static const secondary = Color(0xFF2D3E50);
  static const background = Color(0xFFF8F9FA);
  static const textPrimary = Color(0xFF212529);
  static const textSecondary = Color(0xFF6C757D);
  static const success = Color(0xFF28A745);
  static const error = Color(0xFFDC3545);
}

class ApiConstants {
  static const baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/api/v1',
  );
}

class DemoLogin {
  static const phone = '255627909023';
  static const password = 'SecurePass123';
}
