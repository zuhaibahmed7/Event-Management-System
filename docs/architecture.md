# Campus Event Management System — Architecture

## 1. Component Diagram

```mermaid
flowchart LR
    %% Users
    subgraph Users
        direction LR
        Guest[Guest / Visitor]
        Attendee[Attendee]
        Organizer[Organizer]
        Admin[Administrator]
    end

    %% Frontend
    subgraph Frontend[Frontend (React + Vite)]
        direction LR
        App[App.jsx — Router, Providers]
        Pages[Pages / Routes]
            Public[Public: Landing, Explore, Event Details, About]
            Auth[Auth: Login, Signup, Forgot Password]
            Attd[Attendee: Dashboard, Browse, My Regs, Profile, Notifications]
            Org[Organizer: Dashboard, Events, Reports, Attendance]
            Adm[Admin: Dashboard, Users, Events, Venues, Categories, Reports, Audit]
        Shared[Shared UI Components]
            UC[ui/ EventCard, SearchFilterPagination, FormControls, ErrorBoundary, DashboardWidget, etc.]
            LC[layout/ DashboardLayout, Navbar, Sidebar, Footer, RouteGuards/RequireRole]
            BC[backgrounds/ 3D Hero/Auth scenes]
    end

    %% API Service (mock REST over HTTP)
    subgraph API[API Service (src/services/api.js — in-memory store)]\n(delay/validation/clientside)
        direction LR
        AuthAPI[/auth, /signup, /login, /logout\nUsers: /users, /profile, /toggle-active]
        MetaAPI[/venues, /categories\nGet metadata, Admin: save/toggle]
        EventAPI[/events, /public-events, /event/:id\nCreate, enrich, venue-clash detection]
        RegAPI[/registrations, /organizer-registrations\nRegister, review, attendance, QR check-in]
        NotifAPI[/notifications, /reminders\nGet, schedule, process due, mark read]
        ReportAPI[/reports, /audit-log, /archival-export\nSystem reports, audit trail, PDF export]
        WaitAPI[/waitlist\nJoin, leave, status]
    end

    %% Database (in-memory store; planned MySQL)
    subgraph DB[(Database)\n(in-memory JavaScript store)\n---Planned: MySQL---]
        direction LR
        UsersTbl[users table\n(SEED_USERS + runtime additions)\nPlanned: email, passwords, timestamps]
        VenuesTbl[venues table\n(SEED_VENUES)\nPlanned: bookings, schedules]
        CatsTbl[categories table\n(SEED_CATEGORIES)\nPlanned: hierarchies, approvals]
        EventsTbl[events table\n(SEED_EVENTS)\nPlanned: timestamps, publishing workflow]
        RegsTbl[registrations table\n(SEED_REGISTRATIONS)\nPlanned: extended fields, timestamps]
        NotifTbl[notifications table\n(SEED_NOTIFICATIONS)\nPlanned: read status, preferences]
        AuditTbl[auditLog table\n(SEED_AUDIT_LOG)\nPlanned: full immutability]
        RemindersTbl[reminders table\n(SEED_REMINDERS)\nPlanned: delivery status, cron jobs]
        WaitlistTbl[waitlist table\n(SEED_WAITLIST)\nPlanned: expiry, notification tracking]
    end

    %% External Services
    subgraph Ext[External Services]
        direction LR
        SMTP[SMTP Email Service\n(planned / not implemented)\nemailSimulated in API]
    end

    %% Connections
    Users -->|Roles & Actions| Frontend
    Frontend -->|REST/JSON HTTP| API
    API -->|parameterized SQL queries| DB
    API -->|SMTP send mail request| Ext
    DB -->|read/write data| API
```

**Arrow labels:**
- `Users → Frontend`: Role-based navigation (Guest/Attendee/Organizer/Admin)
- `Frontend → API`: `REST/JSON` — all data operations
- `API → DB`: `parameterized SQL` — in-memory store; planned MySQL
- `API → Ext`: `SMTP` — email service; currently `emailSimulated` only

---

## 2. Request Flow Diagram: Attendee registers for an event

```mermaid
sequenceDiagram
    participant A as Attendee (Browser)
    participant R as React Frontend
    participant API as api.js (in-memory store)
    participant DB as MySQL (planned)
    participant EM as SMTP Email

    A->>R: Clicks "Register" on event page
    R->>A: Show registration form
    A->>R: Submits name, email, department
    R->>A: Validate form fields
    R->>A: Check if user is logged in (AuthContext)
    alt Not logged in
        R->>A: Redirect to /login
        A->>R: Login credentials submitted
        R->>API: POST /auth/login
        API-->>R: Return cloned user object
        R->>A: Set user state → isGuest = false
    end

    R->>API: POST /registrations (eventId, userId)
    API->>API: delay(300-620ms) — simulate network
    API->>API: Validate: registration deadline passed?, seats available?, already registered?
    alt Validation fails
        API-->>R: Throw error (message)
        R->>A: Show error toast
    else Seats available / not registered
        API->>API: Check venue clash (detectVenueClash) — instant
        API->>API: Create registration with status PENDING
        API->>API: Enrich registration with event + user details
        API->>DB: INSERT INTO registrations (simulated)
        API->>API: emitChange() — broadcast to all listeners
        R->>A: Show success state, "Pending approval" message
        alt Organizer requires approval (isOrg)
            API->>API: Push notification to admins: "New organizer approval request"
            A->>A: Admin receives notification
            Admin->>API: POST /admin/approvals (approve/reject)
            API->>API: Update registration status to APPROVED/REJECTED
            API->>API: Push notification to attendee
            API->>EM: Simulated: "Decision email queued for {email}"
        end
        API-->>R: Return registration confirmation (status, reference)
        R->>A: Show success / wait for approval
    end
```

---

## 3. Deployment View

```mermaid
flowchart LR
    subgraph Client[Client Browser]
        direction LR
        ViteDev[Vite dev server (port 3000)\nor Production build]
        Browser[Chrome / Edge / Safari]
    end

    subgraph Server[Node/Express Server\n(src/services/api.js mock)]
        direction LR
        APIEndpoint[REST API endpoints]\n— in-memory store\n— delay(300-620ms) latency
        Auth[Auth middleware: login/session]\n— RequireRole guards
        Latency[Latency simulator]\n— configurable 300-620ms
    end

    subgraph LocalDB[(MySQL — local development)]
        direction LR
        Schema[Schema: users, venues, categories,
               events, registrations, notifications,\n auditLog, reminders, waitlist]
        JDBC[ node mysql2 / knex connector ]
    end

    Browser -->|HTTPS/HTTP| APIEndpoint
    APIEndpoint <-->|parameterized SQL| JDBC
    JDBC <-->|read/write| Schema
    APIEndpoint -->|SMTP send mail request| SMTP[SMTP Service\n(planned / not implemented)]

    style Client fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style Server fill:#e8f5e9,stroke:#388e3c,stroke-width:2px
    style LocalDB fill:#fff3e0,stroke:#fb8c00,stroke-width:2px
```

**Notes:**
- Local dev: `npm run dev` → Vite → browser → fetch to `http://localhost:3000/api/...` (if proxy configured) or direct mock calls
- Production: Static `dist/` served via Vite build; API remains in-memory for demo; MySQL would replace in-memory store
- SMTP: currently `emailSimulated` — no real mail transport configured