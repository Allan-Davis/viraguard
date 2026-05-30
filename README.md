# 🧬 ViraGuard — Outbreak Care Platform

> Remote patient monitoring, quarantine tracking, and clinical coordination for infectious disease outbreaks (Ebola, Mpox, COVID-19, Cholera).

Built for East & Central Africa. Designed for movement-restricted quarantine scenarios.

---

## 🌟 What it does

| Role | Features |
|------|----------|
| **Patient** | Self-assessment with risk scoring · Daily vitals reporting · Quarantine tracker · Real GPS location check-in · Doctor booking · Vaccine scheduling · Secure chat · Support requests |
| **Doctor** | Patient queue sorted by risk · Full patient profiles · Temperature trend charts · Location map · Clinical actions (video call, prescribe, refer, escalate) · Secure messaging · Analytics |
| **Admin** | Live outbreak heatmap (OpenStreetMap) · Case statistics · Facility capacity · Alert management · Vaccination coverage · Report exports · System configuration |

---

## 🚀 Quick Start (local)

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or use SQLite for dev — setup script handles this)

### 1. Clone & install
```bash
git clone https://github.com/yourorg/viraguard
cd viraguard
chmod +x setup.sh && ./setup.sh
```

### 2. Configure database
```bash
# backend/.env
DATABASE_URL="postgresql://user:password@localhost:5432/viraguard"
JWT_SECRET="your-secret-min-32-chars"
```

### 3. Run migrations & seed
```bash
cd backend
npx prisma db push
node src/db/seed.js
```

### 4. Start servers
```bash
# Terminal 1
cd backend && npm start        # API on :5000

# Terminal 2
cd frontend && npm run dev     # App on :3000
```

### 5. Open http://localhost:3000

**Demo credentials:**
| Role | Phone | Password |
|------|-------|----------|
| Admin | `+254700000000` | `Admin1234!` |
| Doctor | `+254711000001` | `Doctor1234!` |
| Patient | `+254722000001` | `Patient1234!` |

---

## 🐳 Deploy with Docker (production)

```bash
cp .env.production .env
# Edit .env with your values
docker compose up -d
```

That's it. Postgres + backend + frontend in one command.

---

## ☁️ Cloud Deployment

### Railway (recommended — free tier available)
1. Push to GitHub
2. New project → Deploy from GitHub
3. Add PostgreSQL plugin
4. Set environment variables:
   - `DATABASE_URL` (from PostgreSQL plugin)
   - `JWT_SECRET` (random 64-char string)
   - `FRONTEND_URL` (your frontend URL)
5. Deploy backend service
6. Create second service for frontend with `NEXT_PUBLIC_API_URL`

### Render
1. Create Web Service for backend (Node)
2. Create Web Service for frontend (Node)
3. Create PostgreSQL database
4. Set env vars as above

### DigitalOcean App Platform
1. Connect GitHub repo
2. Add PostgreSQL managed database
3. Deploy both services

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register (PATIENT/DOCTOR/ADMIN) |
| POST | `/api/auth/login` | Login with phone + password |
| GET | `/api/auth/me` | Get current user |

### Patient
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/patients` | List patients (doctor/admin) |
| GET | `/api/patients/me/profile` | Own profile (patient) |
| POST | `/api/patients/location` | Log GPS location |
| GET | `/api/patients/:id/compliance` | Quarantine compliance |
| POST | `/api/patients/support-request` | Request food/meds/help |

### Assessment
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/assessments` | Submit assessment (risk scored) |
| GET | `/api/assessments/latest` | Latest assessment |

### Appointments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/appointments` | Book consultation |
| GET | `/api/appointments` | List appointments |
| GET | `/api/appointments/vaccines` | Available vaccine slots |
| POST | `/api/appointments/vaccines/book` | Book vaccine slot |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reports` | Submit daily vitals |
| GET | `/api/reports` | Get report history |
| GET | `/api/reports/temperature-trend` | Temperature chart data |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/overview` | Dashboard stats |
| GET | `/api/admin/heatmap` | Patient location data |
| GET | `/api/admin/alerts` | Active alerts |
| PUT | `/api/admin/config` | Update outbreak config |

---

## 🏗️ Architecture

```
viraguard/
├── backend/
│   ├── src/
│   │   ├── server.js          # Express + Socket.io
│   │   ├── middleware/auth.js  # JWT middleware
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── patients.js
│   │   │   ├── assessments.js  # Risk scoring engine
│   │   │   ├── appointments.js
│   │   │   ├── reports.js
│   │   │   ├── messages.js
│   │   │   └── admin.js
│   │   └── db/seed.js
│   └── prisma/schema.prisma   # Full data model
│
├── frontend/
│   └── src/app/
│       ├── login/             # Auth (register/login)
│       ├── patient/
│       │   ├── home/          # Dashboard + tasks
│       │   ├── assess/        # 4-step assessment wizard
│       │   ├── track/         # Vitals + chat
│       │   ├── book/          # Appointments + vaccines
│       │   └── location/      # GPS check-in + support
│       ├── doctor/
│       │   ├── dashboard/     # Patient queue
│       │   ├── patients/      # List + [id] detail
│       │   ├── analytics/     # Charts + timeline
│       │   └── messages/      # Secure chat
│       └── admin/
│           ├── overview/      # Live stats + alerts
│           ├── heatmap/       # OpenStreetMap + markers
│           ├── reports/       # Analytics + exports
│           └── settings/      # Config + users
│
└── docker-compose.yml
```

**Tech stack:**
- Frontend: Next.js 14 · TypeScript · Tailwind CSS · React Query · Zustand
- Backend: Node.js · Express · Prisma ORM · Socket.io
- Database: PostgreSQL
- Maps: OpenStreetMap (Leaflet) — no API key needed
- Real-time: WebSockets (Socket.io)

---

## 🔌 Integrations to add in production

| Feature | Service | Notes |
|---------|---------|-------|
| SMS alerts | Africa's Talking | Works across East Africa, Safaricom |
| WhatsApp | Twilio / Africa's Talking | High penetration in Kenya/Uganda/DRC |
| Video calls | Daily.co / Jitsi | Self-hostable option |
| Push notifications | Firebase FCM | For mobile app later |
| Email | Resend / SendGrid | For reports |
| File storage | Cloudflare R2 / S3 | For photo uploads |
| Payments | M-Pesa (Daraja API) | For premium consults |

---

## 🔒 Security & Compliance

- All routes protected by JWT auth
- Role-based access control (PATIENT / DOCTOR / ADMIN)
- Rate limiting on all API endpoints
- Passwords hashed with bcrypt (12 rounds)
- Location data encrypted, not shared with third parties
- Compliant with Kenya Data Protection Act 2019
- HTTPS enforced in production (set up via Nginx/Cloudflare)

---

## 📄 License

MIT — free to use, modify, and deploy for public health purposes.

Built for East & Central Africa outbreak response.
