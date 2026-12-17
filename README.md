# InternFlow — Internship Application Manager (MERN Stack)

A full-stack, database-driven **Internship Application Manager** built for the MERN Stack Lab Exhibition. It manages the complete internship lifecycle from opportunity discovery and validated applications to conflict-free interview scheduling, digital offers, progress milestones, completion certificate verification, analytics, and CSV reporting.

## Technology Stack
- **Frontend (`client/`)**: React 18, Vite, Tailwind CSS (Light & Dark modes), React Router DOM, Axios, Recharts, React Hook Form, Zod, React Hot Toast, Lucide React Icons.
- **Backend (`server/`)**: Node.js, Express.js, Mongoose ODM, JWT (`jsonwebtoken`), `bcryptjs`, Zod validation, Multer, Cloudinary (with access-controlled local storage fallback), Helmet, CORS, `express-rate-limit`.
- **Database (`MongoDB`)**: 10 normalized collections (`Users`, `StudentProfiles`, `Internships`, `Applications`, `Interviews`, `Offers`, `InternshipProgress`, `CompletionRecords`, `Notifications`, `ActivityLogs`).

---

## Project Structure

```text
MERN-STACK-REPO/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/ui/   # StatCard, StatusBadge, Modal, ConfirmDialog, Pagination, etc.
│       ├── context/         # AuthContext, ThemeContext
│       ├── layouts/         # PublicLayout, DashboardLayout
│       ├── pages/           # public/, student/, admin/
│       ├── routes/          # ProtectedRoute (RBAC)
│       ├── services/        # Axios instance & protected file URL helper
│       └── utils/           # Constants & formatters
├── server/                  # Express + Mongoose backend
│   ├── config/              # MongoDB & Cloudinary config
│   ├── controllers/         # Modular route handlers
│   ├── middleware/          # Auth, RBAC, Multer, Zod validate, Rate limit, Error handler
│   ├── models/              # 10 Mongoose schemas
│   ├── routes/              # 13 REST route modules
│   ├── scripts/             # seed.js & createAdmin.js
│   ├── services/            # Storage, Notifications, ActivityLog, Lifecycle, CSV
│   ├── tests/               # Supertest integration tests
│   └── validators/          # Zod request schemas
└── docs/
    └── API.md               # REST API documentation
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v20+` (tested on `v24.13.0`)
- MongoDB `v7+` / `v8+` running locally or MongoDB Atlas URI
- Optional: Cloudinary account (when omitted, files are stored securely in `server/uploads/` and served through authenticated endpoints)

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy the example environment files and configure your secrets:

**Backend (`server/.env`):**
```bash
cp server/.env.example server/.env
```
Update `JWT_SECRET`, `MONGO_URI`, `CLIENT_URL`, and seed credentials inside `server/.env`. Never commit `.env` files or expose default production credentials.

**Frontend (`client/.env`):**
```bash
cp client/.env.example client/.env
```

### 4. Creating the Initial Admin Account (Production / Custom Setup)
To create a clean initial administrator account interactively without running the full sample seed:
```bash
npm run create-admin --prefix server
```
Alternatively, provide `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env` and run the command above.

### 5. Seeding Sample Exhibition Data
Ensure `ADMIN_PASSWORD` and `SEED_STUDENT_PASSWORD` are set in `server/.env`, then run:
```bash
npm run seed
```
This seeds:
- 1 Admin account
- 12 Student accounts (with complete profiles, skills, education, and valid sample PDF resumes)
- 16 Internship opportunities (across Engineering, AI/ML, Cloud, Design, Cybersecurity, Product, IoT, etc.)
- 15 Applications covering all 11 lifecycle statuses
- Scheduled & completed interviews, released/accepted/rejected offers, ongoing progress records, completion certificates, notifications, and activity logs.

### 6. Running the Application
Start backend and frontend in separate terminals:
```bash
# Terminal 1 — Backend (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev:client
```

### 7. Running Tests & Production Build
```bash
# Backend integration tests
npm run test:server

# Frontend production build check
npm run build:client
```

---

## Deploying to Render (Backend) & Vercel (Frontend)

### Option A: Backend on Render (`server/`)
1. Connect your GitHub repository (`darshan5462-maker/InternFlow`) in Render (`New +` → `Blueprint` using [render.yaml](file:///c:/Users/mangd/Desktop/MERN-STACK-REPO/render.yaml), or `New +` → `Web Service`).
2. Configure the Web Service:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set Environment Variables on Render:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = strong random secret
   - `CLIENT_URL` = your deployed Vercel URL (e.g., `https://intern-flow.vercel.app`)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` *(recommended on Render so uploaded resumes/certificates persist across restarts)*
4. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` (or Render outbound IPs).

### Option B: Frontend on Vercel (`client/`)
1. Import `darshan5462-maker/InternFlow` in Vercel (`Add New` → `Project`).
2. Configure Build Settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - *(SPA routing rewrites are preconfigured in [client/vercel.json](file:///c:/Users/mangd/Desktop/MERN-STACK-REPO/client/vercel.json).)*
3. Set Environment Variable on Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com/api`
4. After Vercel deploys, copy your Vercel domain into Render's `CLIENT_URL` environment variable so CORS permits browser requests.
