# LINKA Demo Credentials

Use this account for local development and testing across **web**, **mobile**, and **API**.

| Field | Value |
|-------|-------|
| Phone | `255627909023` |
| Password | `SecurePass123` |
| Role | `admin` (can access admin, seller, and buyer flows) |

## Apply seed data

```bash
cd linka-backend
npm run seed
```

## Login

- **Web:** http://localhost:3000/auth/login
- **Mobile:** Sign in screen after splash
- **API:** `POST /api/v1/auth/login` with `{ "identifier": "255627909023", "password": "SecurePass123" }`
