# LINKA Mobile App (Flutter)

Android & iOS client for the LINKA marketplace platform.

## Prerequisites

1. Install [Flutter SDK](https://docs.flutter.dev/get-started/install) (3.16+)
2. Android Studio / Xcode for emulators
3. Running LINKA backend API (`linka-backend`)

## Demo Login

| Phone | Password |
|-------|----------|
| `255627909023` | `SecurePass123` |

Run `npm run seed` in `linka-backend` first.

## Setup

```bash
cd linka-mobile
flutter pub get
```

## Run

```bash
# Android emulator (API uses 10.0.2.2 for host machine)
flutter run

# Physical device — pass your machine IP
flutter run --dart-define=API_BASE_URL=http://192.168.1.100:4000/api/v1
```

## MVP Screens (Phase 1)

- [x] Home dashboard with categories
- [x] Product listing (API)
- [x] Bottom navigation
- [x] Profile screen
- [x] Auth (login, register, OTP)
- [x] Product detail, cart, checkout (all Tanzania payment methods)
- [x] Orders list
- [x] Hostel & property booking
- [x] Jobs list + apply with CV upload
- [x] Sell product with photo upload
- [x] File upload (product images, CVs)

## Architecture

```
lib/
├── main.dart
├── screens/     # UI screens by module
├── widgets/     # Reusable components
├── services/    # API, auth, payment
├── models/      # Data models
└── utils/       # Constants, helpers
```
