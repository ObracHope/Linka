# LINKA Digital Marketplace Platform

Integrated marketplace for East Africa: **buy & sell**, **housing/hostels**, **jobs**, **freelancers**, **events**, **digital products**, and **mobile money payments**.

## Applications

| App | Folder | Stack | Status |
|-----|--------|-------|--------|
| Backend API | `linka-backend/` | Node.js, Express, PostgreSQL | Auth, products, orders, housing, jobs, M-Pesa |
| Web App | `linka-web/` | Next.js 16, React, Tailwind | Homepage, cart, checkout, dashboards |
| Mobile App | `linka-mobile/` | Flutter (Android + iOS) | Auth flow, home, products, profile |

All three clients connect to the **same REST API** and database.

## Quick Start

### 1. Backend

```bash
cd linka-backend
cp .env.example .env
# Edit DATABASE_URL and JWT_SECRET
npm install
npm run migrate
npm run seed
npm run dev
```

API: `http://localhost:4000`  
Health: `GET /health`  
API base: `http://localhost:4000/api/v1`

**Demo login** (after seed): phone `255627909023`, password `SecurePass123`  
See [docs/DEMO.md](docs/DEMO.md) for details.

### 2. Web App

```bash
cd linka-web
cp .env.example .env.local
npm install
npm run dev
```

Web: `http://localhost:3000`

### 3. Mobile App

Requires [Flutter SDK](https://docs.flutter.dev/get-started/install).

```bash
cd linka-mobile
flutter pub get
flutter run
```

## Development Phases (from spec)

| Phase | Weeks | Deliverables |
|-------|-------|--------------|
| 1 — Setup | 1 | Auth, DB, project structure |
| 2 — Core API | 2–3 | Products, orders, M-Pesa |
| 3 — Mobile MVP | 4–6 | Login, browse, cart, payment |
| 4 — Web MVP | 4–6 | Homepage, marketplace, checkout |
| 5 — Housing | 7–8 | Hostels, rooms, booking |
| 6 — Jobs | 9 | Posting, applications, CV upload |
| 7 — Dashboards | 10–11 | Seller, admin, landlord |
| 8 — Launch | 12 | Testing, deployment |

## Brand Guidelines

- Primary: `#FF6B35`
- Secondary: `#2D3E50`
- Fonts: Poppins (headings), Inter (body)

## Testing

```bash
# Backend (requires PostgreSQL + migrate + seed)
cd linka-backend && npm test

# Web lint
cd linka-web && npm run lint
```

## Docker (all-in-one)

```bash
docker compose up --build
```

See [docs/DEPLOY.md](docs/DEPLOY.md) for production deployment.

## Feature checklist

| Feature | Web | Mobile |
|---------|-----|--------|
| Cart + checkout + payments | ✅ | ✅ |
| Hostels + rentals | ✅ | ✅ |
| Jobs + CV upload | ✅ | ✅ |
| Seller dashboard + list product | ✅ | ✅ (sell via profile) |
| Admin dashboard | ✅ | — |

Demo: `255627909023` / `SecurePass123`

## Documentation

Full SDLC, SRS, BRD, ERD, and API specs are in `docs/` (see project requirements).

## Repository Structure

```
Linka/
├── linka-backend/    # REST API (Node.js)
├── linka-web/        # Web application (Next.js)
├── linka-mobile/     # Mobile app (Flutter)
└── docs/             # Project documentation
```
