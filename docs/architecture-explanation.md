# Architecture Explanation

## Overview
The Campus Event Management System is a React + Vite frontend that communicates with a Node/Express mock API layer (`src/services/api.js`) using an in-memory JavaScript store. Data persistence is simulated; production would replace this with a MySQL database.

## Components

**Frontend (React + Vite)**
- `App.jsx` orchestrates routing via React Router and wraps the app in context providers (Auth, Notification, Theme, Toast).
- Pages are lazy-loaded; role-based guards (`RequireRole`) restrict access to Attendee, Organizer, and Admin areas.
- Shared UI components (`ui/`, `layout/`) provide consistent styling and interactions.
- 3D backgrounds (`backgrounds/`) use Three.js for hero scenes.

**API Service Layer (src/services/api.js)**
- Entirely in-memory store seeded with sample data (`SEED_USERS`, `SEED_EVENTS`, etc.).
- All operations go through this layer, which adds `delay(300-620ms)` to simulate network latency.
- Core responsibilities:
  - **Auth & Users**: login, signup, profile updates, password reset, admin user toggling, organizer approval flow.
  - **Metadata**: venues, categories CRUD (admin only).
  - **Events**: public event listing, event detail lookup, venue clash detection, event creation/editing with validation.
  - **Registrations & Attendance**: event registration (with waitlist support), registration review/approval by organizers/admins, QR check-in, attendance marking (only after event starts).
  - **Notifications**: push notifications (in-memory), event reminders (1-hour or 24-hour leads), simulated email dispatch (`emailSimulated`).
  - **Audit Log**: immutable audit trail of all state changes (user deactivations, venue/category updates, registration decisions, archival exports).
  - **System Reports**: counts by status/category, present/absent tallies, export archival PDF data.

**Database (Planned: MySQL)**
- Currently an in-memory JavaScript object graph. Production would use a MySQL schema with tables: `users`, `venues`, `categories`, `events`, `registrations`, `notifications`, `auditLog`, `reminders`, `waitlist`.
- All API operations would translate to parameterized SQL queries via a connector (e.g., `mysql2` or `knex`).

**External Services**
- **SMTP Email**: Currently `emailSimulated` — no real mail transport is configured. Future work would integrate a service like SendGrid or Nodemailer.

## Data Flow
1. User interacts with the React frontend (browses events, logs in, registers).
2. Frontend calls REST JSON endpoints on the API service.
3. API validates, applies business rules, updates the in-memory store, and emits changes.
4. Frontend re-renders via `subscribeStore` listeners.
5. Admins can trigger archival PDF exports; reminder emails are simulated (not sent).

## Planned / Not Implemented
- MySQL database replacement for the in-memory store.
- Real SMTP email transport (currently simulated only).
- Scheduled job queue for processing due reminders (currently manual via `processDueReminders`).
- CSRF protection, rate limiting, and full test suites are absent.