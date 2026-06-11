# LINKA Deployment Guide

## Quick local stack (Docker)

```bash
docker compose up --build
```

| Service | URL |
|---------|-----|
| Web | http://localhost:3000 |
| API | http://localhost:4000 |
| Health | http://localhost:4000/health |

Demo login after seed: `255627909023` / `SecurePass123`

## Manual production checklist

### 1. PostgreSQL
- Create database `linka`
- Set `DATABASE_URL` on the API

### 2. Backend (`linka-backend`)
```bash
npm ci --omit=dev
npm run migrate
npm run seed   # first deploy only
node server.js
```

Required env:
- `DATABASE_URL`
- `JWT_SECRET` (long random string)
- `CORS_ORIGIN` (your web URL)
- `UPLOAD_PUBLIC_URL` or S3/MinIO vars (see `.env.example`)

### 3. Web (`linka-web`)
```bash
npm ci
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1 npm run build
npm run start
```

### 4. Mobile
```bash
flutter build apk --dart-define=API_BASE_URL=https://api.yourdomain.com/api/v1
```

### 5. File uploads (production)
Use MinIO or AWS S3 — set in API `.env`:
```
S3_ENDPOINT=https://minio.yourdomain.com
S3_BUCKET=linka
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
S3_PUBLIC_URL=https://cdn.yourdomain.com/linka
S3_FORCE_PATH_STYLE=true
```

## CI
GitHub Actions runs on push: backend tests (with Postgres) + web lint.

## Verify features after deploy

| Feature | Test |
|---------|------|
| Cart/checkout | Add product → checkout → M-Pesa STK or cash |
| Hostels | `/hostels` → pick room → book (logged in) |
| Jobs + CV | `/jobs` → apply with PDF upload |
| Seller | `/dashboard/seller` → add product with images |
| Admin | Login as demo admin → `/dashboard/admin` |
