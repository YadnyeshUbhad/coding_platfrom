# CRT Coding Practice Platform

The **CRT Coding Practice Platform** is a production-ready, secure, and scalable coding assessment and preparation application designed for colleges, training institutes, placement preparation programs, and Campus Recruitment Training (CRT) sessions.

It replaces informal training workflows (like sharing coding questions over WhatsApp or email) with a centralized coding environment. Teachers can publish coding questions, monitor student submissions, view leaderboard rankings, and track detailed performance analytics in real time.

---

## Key Features

- **Multi-Tenant Session Isolation**: Multiple teachers can run independent CRT sessions simultaneously.
- **Secure Code Execution**: Real-time compilation and execution of C, C++, Java, Python, and JavaScript using Judge0.
- **Strict Submission Modes**: 
  - *Practice*: Immediate feedback, no restrictions.
  - *Strict CRT*: Students must pass all visible test cases before unlocking the "Submit" option.
  - *Contest*: Code executes against hidden test cases without revealing outcomes until submission.
- **Gamified Achievements**: Students earn streak indicators and badges based on their performance (e.g., First Solve, Streaks, Perfect solves).
- **Comprehensive Analytics**: Dashboard tracking topic performance, difficulty breakdown, success rates, average runtime, and error distributions.
- **Audit Logs**: Secure tracking of administrative actions for transparency.
- **Bulk Imports/Exports**: Import questions in bulk from CSV/JSON formats.

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  CLIENT (Vercel)                 │
│  React + TypeScript + Vite + Tailwind + ShadCN  │
│  Monaco Editor · React Query · React Router     │
└────────────────┬────────────────────────────────┘
                 │ HTTPS / REST
┌────────────────▼────────────────────────────────┐
│              BACKEND (Render)                   │
│        Node.js + Express + TypeScript           │
│  JWT Auth · RBAC · Rate Limit · Helmet · Zod   │
└────┬─────────────────────┬──────────────────────┘
     │                     │
┌────▼──────┐    ┌─────────▼──────────┐
│ Supabase  │    │    Judge0 API      │
│ PostgreSQL│    │  Code Execution    │
│ Storage   │    │  C/C++/Java/       │
└───────────┘    │  Python/JS         │
                 └────────────────────┘
```

---

## Directory Structure

```
crt-platform/
├── backend/            # Express.js + TypeScript REST API
│   ├── src/
│   │   ├── config/     # Environment validation via Zod
│   │   ├── controllers/# API Controllers
│   │   ├── db/         # PostgreSQL Pool connection
│   │   ├── middleware/ # Auth, RBAC, Rate limiting, Audit logs
│   │   ├── routes/     # Express Routers
│   │   ├── services/   # Judge0, Leaderboard, Achievements, Notifications
│   │   ├── types/      # TypeScript interfaces
│   │   └── utils/      # Logger, JWT, Pagination, Sanitize, Slug
│   ├── tsconfig.json
│   └── Dockerfile
├── frontend/           # React + TypeScript + Vite Single Page App
│   ├── src/
│   │   ├── components/ # Reusable UI components (Layout, Cards, Dialogs)
│   │   ├── hooks/      # Custom React hooks
│   │   ├── lib/        # API client configuration
│   │   ├── pages/      # Dashboards, Editor, Question Bank, Profile
│   │   ├── store/      # Auth state management context
│   │   └── index.css   # Custom CSS and Tailwind utilities
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── Dockerfile
├── database/
│   ├── migrations/     # Database schema and trigger functions
│   └── seeds/          # Pre-defined roles, achievements, and questions
├── docker-compose.yml  # Docker Compose environment definition
├── .env.example        # Reference environment configuration
└── README.md           # Documentation
```

---

## Getting Started

### Method 1: Running with Docker Compose (Recommended)

The easiest way to run the entire platform (database, backend, and frontend) is using Docker Compose. The database container is configured to automatically run all migrations and seed scripts on initial start.

1. Clone the repository.
2. Build and start the containers:
   ```bash
   docker-compose up --build
   ```
3. Once the build finishes, access the services:
   - **Frontend**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:5000/api/v1](http://localhost:5000/api/v1)
   - **Database**: `localhost:5432`

---

### Method 2: Manual Local Setup

If you prefer to run the services outside Docker, follow these steps:

#### 1. Database Setup
Create a PostgreSQL database (or use a free Supabase instance) and execute the SQL scripts in the following order:
1. `database/migrations/001_initial_schema.sql`
2. `database/migrations/002_functions_and_triggers.sql`
3. `database/seeds/001_seed_roles.sql`
4. `database/seeds/002_seed_achievements.sql`
5. `database/seeds/003_seed_categories.sql`
6. `database/seeds/004_seed_admin.sql` (Creates default admin: `admin@crtplatform.com` / Password: `AdminPassword123!`)
7. `database/seeds/005_seed_sample_data.sql` (Adds sample staff, students, and questions)

#### 2. Backend API Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in the database URL and JWT secret keys.
4. Run the API in development mode:
   ```bash
   npm run dev
   ```

#### 3. Frontend Setup
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the app on [http://localhost:3000](http://localhost:3000).

---

## Seed Accounts & Testing

To test the role-based access control, use these default seeded accounts:

- **Admin User**:
  - Email: `admin@crtplatform.com`
  - Password: `AdminPassword123!`
  - Role: `admin`

- **Staff User (Teacher)**:
  - Email: `teacher@crtplatform.com`
  - Password: `StaffPassword123!`
  - Role: `staff`

- **Student User**:
  - Email: `student@crtplatform.com`
  - Password: `StudentPassword123!`
  - Role: `student`

---

## API Documentation Summary

The API endpoints are grouped under `/api/v1` and are protected with roles.

| Resource | Methods | Route | Access |
|---|---|---|---|
| **Auth** | `POST` | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` | Public |
| **Admin** | `GET`/`POST`/`PUT` | `/admin/dashboard`, `/admin/users`, `/admin/staff`, `/admin/sessions`, `/admin/submissions`, `/admin/audit-logs`, `/admin/reports/export` | Admin |
| **Sessions** | `GET`/`POST`/`PUT` | `/sessions`, `/sessions/join`, `/sessions/:id/members`, `/sessions/:id/analytics`, `/sessions/:id/regenerate-code` | Staff / Student |
| **Questions** | `GET`/`POST`/`PUT` | `/questions`, `/questions/:id`, `/questions/:id/duplicate`, `/questions/:id/versions`, `/questions/bulk-import`, `/questions/export` | Staff / Admin |
| **Execution** | `POST` | `/execute/run` (runs visible cases), `/execute/submit` (evaluates all cases and records submission) | Student |
| **Leaderboard** | `GET` | `/sessions/:id/leaderboard` | Session Members |
| **Solutions** | `GET`/`POST` | `/sessions/:id/questions/:qid/solution` | Session Members |
| **Discussions** | `GET`/`POST` | `/questions/:id/discussions`, `/discussions/:id/replies`, `/discussions/:id/pin` | Session Members |
| **Achievements** | `GET` | `/achievements`, `/users/:id/achievements` | All |
| **Collections** | `GET`/`POST`/`PUT` | `/collections`, `/collections/:id/questions` | Staff |
| **Profile** | `GET`/`PUT` | `/profile`, `/profile/activity-calendar` | All |
#   c o d i n g _ p l a t f r o m  
 