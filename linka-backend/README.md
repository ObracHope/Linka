# LINKA Backend API

REST API for the LINKA marketplace platform.

## Endpoints (MVP)

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/verify-otp`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`

### Users
- `GET /api/v1/users/me` (auth)
- `PUT /api/v1/users/me` (auth)
- `GET /api/v1/users/:id`

### Products
- `GET /api/v1/products`
- `GET /api/v1/products/:id`
- `POST /api/v1/products` (auth, seller)
- `PUT /api/v1/products/:id` (auth)
- `DELETE /api/v1/products/:id` (auth)

### Admin (admin role only)
- `GET /admin/analytics/dashboard`
- `GET /admin/users`
- `PUT /admin/users/:id/suspend`
- `PUT /admin/users/:id/activate`
- `GET /admin/transactions`
- `GET /admin/products`

### Orders & Payments
- `POST /api/v1/orders` (auth)
- `GET /api/v1/orders` (auth)
- `POST /api/v1/orders/:id/payment` (auth)
- `POST /webhooks/mpesa`

## Demo Login

| Phone | Password |
|-------|----------|
| `255627909023` | `SecurePass123` |

Run `npm run seed` to create/update the demo admin account and sample data.

## Scripts

```bash
npm run dev      # Development with nodemon
npm run migrate  # Run database schema
npm run seed     # Insert demo users
npm test         # Jest tests
```
