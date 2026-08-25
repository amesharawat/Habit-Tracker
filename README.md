# Habit Tracker with Streaks

A full-stack habit tracking application where users can create daily habits, check in once per local calendar day, backfill missed dates, and track current and longest streaks.

The core challenge of this project is timezone-aware streak calculation. Streaks are based on the user's **local calendar days**, not the number of elapsed hours between check-ins.

## Features

- User registration and login
- JWT-based authentication
- Secure password hashing
- IANA timezone selection during signup
- Browser timezone auto-detection
- Habit creation, editing, deletion, and listing
- One-click check-in for today
- Backfill check-ins for previous dates
- Duplicate local-day prevention
- Future-date validation
- Prevention of check-ins before habit creation
- Habit ownership validation
- Current streak calculation
- Longest streak calculation
- Completion status for the user's current local day
- Detailed check-in history
- Timezone updates
- Responsive React interface
- Server-side validation and error handling
- Automated tests for API, timezone, and streak behavior
- Database-level enforcement of one check-in per habit per local day

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Axios
- Lucide React

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Luxon
- Zod
- JWT
- bcryptjs

### Testing

- Vitest
- Supertest

## Project Structure

```text
Habit-Tracker/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   └── 0_init/
│   │   │       └── migration.sql
│   │   └── schema.prisma
│   │
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── checkinController.ts
│   │   │   └── habitController.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   └── errorHandler.ts
│   │   ├── routes/
│   │   │   ├── authRoutes.ts
│   │   │   └── habitRoutes.ts
│   │   ├── services/
│   │   │   ├── streakService.ts
│   │   │   └── timezoneService.ts
│   │   ├── tests/
│   │   │   ├── api.test.ts
│   │   │   └── streakService.test.ts
│   │   ├── validators/
│   │   │   └── schemas.ts
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── BackfillModal.tsx
│   │   │   ├── CreateHabitModal.tsx
│   │   │   ├── HabitCard.tsx
│   │   │   ├── HabitHistoryModal.tsx
│   │   │   ├── Navbar.tsx
│   │   │   └── TimezoneModal.tsx
│   │   ├── context/
│   │   │   └── AuthContext.tsx
│   │   ├── pages/
│   │   │   ├── AuthPage.tsx
│   │   │   └── DashboardPage.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   └── timezones.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
├── package.json
└── README.md
```

## Local-Day Model

The most important rule in the application is:

> A streak is measured using the user's local calendar days, not elapsed hours.

Each user stores an IANA timezone such as:

```text
Asia/Kolkata
America/New_York
Europe/London
```

Timezone-sensitive business logic lives primarily in:

```text
backend/src/services/timezoneService.ts
```

Streak calculation is isolated in:

```text
backend/src/services/streakService.ts
```

The frontend displays streak information returned by the backend. It does not determine whether a streak is active.

## Check-In Model

Each check-in stores:

- `createdAt`, which records when the check-in record was created
- `localDate`, the `YYYY-MM-DD` calendar date that the check-in counts toward in the user's timezone
- an optional note

The streak engine uses `localDate` rather than calculating streaks from elapsed time between timestamps.

Conceptually:

```text
UTC timestamp
      |
      v
User's IANA timezone
      |
      v
Local calendar date (YYYY-MM-DD)
      |
      v
Streak calculation
```

For example, for a user in `Asia/Kolkata`:

```text
2026-03-10T14:30:00Z
        ↓
2026-03-10 20:00 IST
        ↓
localDate = 2026-03-10
```

A later check-in can occur fewer than 24 hours later while still belonging to the next local calendar day.

## Worked Timezone Example

For `Asia/Kolkata` (UTC+05:30):

| Check-in | UTC time | Local time | Local day |
|---|---|---|---|
| A | `2026-03-10T14:30Z` | `2026-03-10 20:00` | `2026-03-10` |
| B | `2026-03-11T10:30Z` | `2026-03-11 16:00` | `2026-03-11` |
| C | `2026-03-11T21:30Z` | `2026-03-12 03:00` | `2026-03-12` |
| D | `2026-03-12T17:30Z` | `2026-03-12 23:00` | `2026-03-12` |

A, B, and C belong to three consecutive local days, so the streak becomes `3`.

D belongs to the same local day as C and is therefore rejected as a duplicate.

## Database-Level Duplicate Protection

The database enforces the one-check-in-per-local-day rule using a composite unique constraint:

```prisma
@@unique([habitId, localDate])
```

This means two check-ins cannot exist for the same habit and local calendar date even if simultaneous requests reach the server.

The application also validates duplicates before insertion so the user receives a meaningful error response.

## Streak Calculation

Streak calculation is performed on the backend.

### Current Streak

The current streak represents consecutive local calendar days ending:

- today, when the habit has been completed today, or
- yesterday, when today has not yet been completed.

This allows a streak to remain active during the current day before the user has checked in.

If neither today nor yesterday belongs to the streak, the current streak is `0`.

### Longest Streak

The longest streak is calculated by examining the habit's unique local check-in dates in chronological order and finding the longest sequence of consecutive calendar dates.

Because streaks are recomputed from stored local dates, inserting a historical check-in through backfill can correctly change both the current and longest streak.

## Backfill Validation

Users can add a check-in for a missed historical date.

The backend rejects a backfill when:

- the requested date is in the user's local future
- the date is before the habit's local creation date
- a check-in already exists for that habit and local date
- the habit does not belong to the authenticated user

After a valid backfill, streak information is recalculated from the complete set of local check-in dates.

## Timezone Updates

Users can update their timezone.

Existing check-ins retain their stored `localDate`. Historical check-ins are therefore not retroactively reassigned when a timezone changes.

The updated timezone is used for future local-day calculations.

This keeps historical check-in dates stable and avoids silently changing the calendar day that an existing check-in originally represented.

## Authentication and Security

Authentication uses JWT bearer tokens.

Passwords are hashed using `bcryptjs` before being stored.

Protected API routes verify the JWT and use the authenticated user ID when accessing habits.

Habit operations also verify ownership so one authenticated user cannot read or modify another user's habits.

The JWT secret and database credentials are supplied through environment variables and are not committed to the repository.

## Input Validation

Request payloads are validated using Zod.

Validation covers operations including:

- registration
- login
- habit creation and updates
- timezone updates
- check-ins
- backfills

The API returns meaningful errors for invalid operations such as duplicate check-ins and invalid backfill dates.

## Getting Started

### Prerequisites

Install:

- Node.js
- npm
- PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/amesharawat/Habit-Tracker.git
cd Habit-Tracker
```

### 2. Install dependencies

Install the root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
```

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

Then return to the project root:

```bash
cd ..
```

### 3. Configure environment variables

Create:

```text
backend/.env
```

Configure the backend environment variables required by the application.

Example:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
DIRECT_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE"
JWT_SECRET="replace-with-a-secure-secret"
JWT_EXPIRES_IN="7d"
PORT=5000
CORS_ORIGIN="http://localhost:5173"
```

`DATABASE_URL` and `DIRECT_URL` should contain valid PostgreSQL connection strings for the database environment being used.

Do not commit `.env` files.

### 4. Generate Prisma Client

From the backend directory:

```bash
cd backend
npm run prisma:generate
```

### 5. Apply Database Migrations

The repository contains the initial Prisma migration under:

```text
backend/prisma/migrations/
```

For a fresh database, apply the committed migrations with:

```bash
npx prisma migrate deploy
```

Then return to the project root:

```bash
cd ..
```

### 6. Start the Application

From the project root:

```bash
npm run dev
```

The root development command starts both the backend and frontend using `concurrently`.

By default:

```text
Frontend: http://localhost:5173
Backend:  http://localhost:5000
```

They can also be started independently.

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
```

## Available Scripts

From the project root:

```bash
npm run dev
```

Starts the backend and frontend development servers.

```bash
npm run build
```

Builds both applications.

```bash
npm test
```

Runs the backend test suite.

Backend-specific scripts:

```bash
npm run dev
npm run build
npm start
npm test
npm run prisma:generate
npm run prisma:push
```

`prisma:push` is retained as a development utility, while fresh/reproducible database setup should use the committed migration history with `prisma migrate deploy`.

Frontend-specific scripts:

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

## Testing

Backend tests use Vitest and Supertest.

Run them from the project root:

```bash
npm test
```

or directly from the backend:

```bash
cd backend
npm test
```

The tests cover core API and streak behavior, including timezone-aware scenarios, duplicate check-ins, authentication, backfill validation, and habit operations.

## API Overview

### Health Check

```text
GET     /health
```

Returns a simple server status response and UTC timestamp. This endpoint does not require authentication.

### Authentication

```text
POST    /api/auth/register
POST    /api/auth/login
GET     /api/auth/me
PATCH   /api/auth/timezone
```

`GET /api/auth/me` and `PATCH /api/auth/timezone` are protected endpoints.

### Habits

All habit endpoints require authentication.

```text
POST    /api/habits
GET     /api/habits
GET     /api/habits/:id
PATCH   /api/habits/:id
DELETE  /api/habits/:id
```

### Check-Ins

All check-in endpoints require authentication.

```text
POST    /api/habits/:id/checkin
POST    /api/habits/:id/backfill
DELETE  /api/habits/:id/checkin/:localDate
GET     /api/habits/:id/history
```

Protected endpoints require the JWT bearer token:

```http
Authorization: Bearer <token>
```

## Design Decisions

### Why store `localDate`?

Reconstructing historical local dates from timestamps every time would make streak behavior dependent on the user's current timezone.

Instead, the application stores the calendar day that each check-in counted toward when it was created.

### Why use IANA timezones?

IANA timezone identifiers represent real geographic timezone rules and allow timezone-aware date calculations rather than relying on fixed UTC offsets.

### Why calculate streaks on the server?

Streak status is business logic and should have one authoritative implementation.

The backend calculates `currentStreak`, `longestStreak`, and completion state. The frontend only renders those results.

### Why use a database unique constraint?

Application-level duplicate checking alone can suffer from race conditions.

The `(habitId, localDate)` unique constraint provides database-level enforcement of the most important invariant in the assignment.

## Known Scope

The implementation intentionally focuses on the requirements of the assignment rather than adding unrelated features.

Historical check-ins preserve their original stored local dates after a timezone change. This behavior is intentional and keeps previously recorded history stable.

## Author

Amesha Rawat