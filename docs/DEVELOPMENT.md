# LINKA Development Guide

## Three Applications Required

Per project specification, LINKA requires:

1. **Mobile App** — Flutter, Android 8+ & iOS 13+
2. **Web Application** — React + Next.js, responsive desktop/tablet
3. **Backend API** — Node.js + PostgreSQL, shared by both clients

## MVP Priority (Phase 1)

### Must Have
- User registration & login (phone + OTP)
- JWT authentication
- Product CRUD & search
- Cart & order creation
- M-Pesa STK push (sandbox)
- Basic admin (web only)

### Mobile Screens (16 total, P1 first)
Splash, Onboarding, Login, Register, OTP, Home, Products, Detail, Cart, Payment, Orders, Profile

### Web Pages (12 total)
Homepage, Products, Detail, Checkout, User Dashboard, Seller/Landlord/Employer/Admin dashboards, Hostels, Jobs

## API Contract

All clients use:

```
Base URL: /api/v1
Auth: Bearer JWT
Response: { success, data, message, errors, meta }
```

## External Integrations (Phase 1–2)

| Service | Provider | Use |
|---------|----------|-----|
| Mobile Money | M-Pesa, Airtel, Tigo | Payments |
| SMS | Africa's Talking | OTP |
| Email | SendGrid | Receipts |
| Push | Firebase FCM | Order updates |
| Maps | Google Maps | Housing, delivery |
| Storage | AWS S3 / MinIO | Images, CVs |

## Implemented (Phase 2 progress)

### Backend
- Housing: `GET/POST /hostels`, `GET /rooms/:id/availability`, `POST /bookings`
- Jobs: `GET/POST /jobs`, `POST /jobs/:id/apply`, `GET /jobs/applications/me`
- Payments: M-Pesa STK service (sandbox + dev fallback), `GET /payments/:id/status`
- Seller: `GET /seller/dashboard`

### Web
- Product detail, cart, checkout (M-Pesa), orders list
- OTP verification, hostels & jobs listing pages
- Seller dashboard with stats
- **Admin dashboard** — overview, users, transactions, product moderation

### Mobile
- Splash → login/register/OTP flow
- Token persistence, logout from profile

## Demo Login

**Phone:** `255627909023` · **Password:** `SecurePass123`  
See `docs/DEMO.md`.

## Next Implementation Steps

1. File upload (images, CVs) to S3/MinIO
3. Flutter cart, checkout, payment screens
4. Push notifications (FCM)
5. Unit tests (80% coverage target)
