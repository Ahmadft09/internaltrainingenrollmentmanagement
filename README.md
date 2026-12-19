# Internal Training Enrollment Management System — Frontend (FSD-32)

> **Live Application URL**: _Pending deployment (will be updated immediately after deployment)_

A responsive React + TypeScript web application for the **Internal Training Enrollment Management System**, providing role-based portals for **Employees** and **Trainers** with real-time seat availability tracking, enrollment status management, and JWT authentication.

---

## Live Deployment Links

- **Live Frontend URL**: _Pending deployment_
- **Live Backend API URL**: _Pending deployment_
- **Backend GitHub Repository**: https://github.com/Ahmadft09/InternalTrainingEnrollmentManagement_API

---

## Project Overview

- **Authentication**: User registration (with role selection: `EMPLOYEE` or `TRAINER`) and login backed by JWT tokens persisted securely in browser storage and verified via `/api/auth/me`.
- **Role-Based Access Control**: Frontend routes are guarded by `ProtectedRoute` based on authenticated user roles (`EMPLOYEE` vs `TRAINER`), matching backend API RBAC enforcement.
- **Employee Portal**:
  - Browse available training programs with search, category, and open-seat filters.
  - Inspect live seat capacity (`enrolledCount / seatLimit`, available seats, `FULL` status).
  - Enroll in open training programs (enrollments are rejected when the seat limit is reached).
  - View personal enrollment status (`ENROLLED`, `COMPLETED`, `CANCELLED`) and cancel active enrollments.
- **Trainer Portal**:
  - Create, edit, and delete training programs with defined seat limits and schedules.
  - View enrolled employees per training program and update enrollment statuses (`ENROLLED`, `COMPLETED`, `CANCELLED`).
  - Monitor all enrollments across owned trainings in the Enrollment Overview.

---

## Tech Stack

- **Framework**: React 19, TypeScript, Vite
- **Routing**: React Router DOM 7
- **Icons & Styling**: `lucide-react`, responsive CSS Grid/Flexbox design system
- **API Integration**: Fetch API client (`src/api/client.ts`) configured via `VITE_API_BASE_URL`
- **Testing**: Vitest, React Testing Library, `jsdom`
- **Hosting**: Vercel (`vercel.json` SPA rewrites)

---

## Project Structure

```text
InternalTrainingEnrollmentManagement_FrontEnd/
├── src/
│   ├── api/
│   │   └── client.ts                   # Typed Fetch API client & error handling
│   ├── components/
│   │   ├── Navbar.tsx                  # Role-aware navigation bar
│   │   ├── ProtectedRoute.tsx          # JWT & role-based route guard
│   │   ├── SeatMeter.tsx               # Visual seat capacity progress indicator
│   │   └── StatusBadge.tsx             # Status pills for trainings & enrollments
│   ├── context/
│   │   └── AuthContext.tsx             # JWT session & user state provider
│   ├── pages/
│   │   ├── EmployeeDashboard.tsx       # Training catalog & enrollment actions
│   │   ├── EmployeeEnrollmentsPage.tsx # Employee enrollment status view
│   │   ├── LoginPage.tsx               # Login screen
│   │   ├── RegisterPage.tsx            # Registration screen with role selector
│   │   ├── TrainerDashboard.tsx        # Training CRUD & per-training roster modal
│   │   └── TrainerEnrollmentsPage.tsx  # Trainer enrollment overview table
│   ├── types/
│   │   └── api.ts                      # Frontend API DTO interfaces
│   ├── utils/
│   │   └── date.ts                     # Date formatting helpers
│   ├── App.tsx                         # Route definitions
│   ├── index.css                       # Responsive theme & component styles
│   └── main.tsx                        # React entrypoint
├── tests/
│   ├── App.test.tsx                    # Route guard & UI component tests
│   └── setup.ts
├── .env.example                        # Environment variable template
├── vercel.json                         # SPA routing rewrite config
├── vite.config.ts
└── package.json
```

---

## User Roles & Permissions

| Route / Feature | Public | `EMPLOYEE` | `TRAINER` |
| --- | :---: | :---: | :---: |
| `/login` & `/register` | Yes | Redirects to `/employee` | Redirects to `/trainer` |
| `/employee` (Training Catalog & Enroll) | No (redirects to `/login`) | Yes | Redirects to `/trainer` |
| `/employee/enrollments` (Enrollment Status) | No (redirects to `/login`) | Yes | Redirects to `/trainer` |
| `/trainer` (Create/Manage Trainings & Roster) | No (redirects to `/login`) | Redirects to `/employee` | Yes |
| `/trainer/enrollments` (Enrollment Overview) | No (redirects to `/login`) | Redirects to `/employee` | Yes |

---

## API Endpoints Integrated

All requests target `VITE_API_BASE_URL` with `Authorization: Bearer <JWT_TOKEN>` for protected routes:

- `POST /api/auth/register` & `POST /api/auth/login` & `GET /api/auth/me`
- `GET /api/trainings`, `POST /api/trainings`, `PUT /api/trainings/:id`, `DELETE /api/trainings/:id`
- `GET /api/trainings/:id/enrollments`
- `POST /api/enrollments`, `GET /api/enrollments/my`, `PATCH /api/enrollments/:id/cancel`
- `GET /api/enrollments/trainer`, `PATCH /api/enrollments/:id/status`

---

## Database Collections Overview

Persisted in MongoDB Atlas by the backend API across three collections:
- `users`: `_id`, `name`, `email`, `passwordHash`, `role` (`EMPLOYEE` | `TRAINER`), `department`, `createdAt`, `updatedAt`
- `trainings`: `_id`, `title`, `description`, `category`, `location`, `startDate`, `endDate`, `seatLimit`, `enrolledCount`, `status` (`OPEN` | `CLOSED`), `trainerId`, `createdAt`, `updatedAt`
- `enrollments`: `_id`, `trainingId`, `employeeId`, `status` (`ENROLLED` | `COMPLETED` | `CANCELLED`), `notes`, `enrolledAt`, `updatedAt` (with partial unique index on active enrollments)

---

## Steps to Run Locally

1. **Clone the repository and install dependencies**
   ```bash
   git clone https://github.com/Ahmadft09/InternalTrainingEnrollmentManagement_FrontEnd.git
   cd InternalTrainingEnrollmentManagement_FrontEnd
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Ensure `VITE_API_BASE_URL` points to your running backend API (default `http://localhost:5000`).

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

4. **Run tests and production build**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
