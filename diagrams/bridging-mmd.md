# Bridging Diagram: Frontend API ↔ MySQL Data Model

This diagram maps the **frontend `src/services/api.js` mock operations** to the **MySQL `database/schema.sql`** definitions, showing how the in-memory store corresponds to the planned database layer.

## Legend
- **Blue**: Frontend API endpoints (api.js)
- **Green**: MySQL tables & triggers (schema.sql)
- **Orange**: Business rule mappings
- **Dotted**: Future/Planned (not yet implemented)

---

## 1. User Authentication & Authorization

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `login({email, password})` | `users` table + `password_hash` column | Verifies email exists, checks `active` status, compares password hash |
| `signup({name, email, password, role, ...})` | `users` insert trigger `trg_users_before_insert` | Validates organizer requires organization field; sets `organizerApproved: !isOrg` |
| `updateProfile(userId, updates)` | `users` table `organization` constraint `chk_users_org_organizer` | Only organizers must have non-empty organization |
| `getUserById(userId)` | `users` SELECT primary key | Returns cloned user object |

---

## 2. Venue & Category Management

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `getVenues({activeOnly})` | `venues` table + `status` filter | `ACTIVE` venues only via `WHERE v.active` |
| `getCategories({activeOnly})` | `categories` table + `status` filter | `ACTIVE` categories only |
| `validateEventPayload` seat check | `venues.capacity` constraint `chk_venues_capacity_positive` | Seat limit cannot exceed venue capacity |
| Event creation | `events` table + `fk_events_venue` foreign key | FK reference to venues.id with ON DELETE RESTRICT |

---

## 3. Event Management

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `detectVenueClash(params)` | `sp_check_venue_clash` stored procedure | Returns conflicting PUBLISHED events |
| `trg_events_before_insert` trigger | Enforced at DB level | - Venue must be ACTIVE<br>- Seat limit ≤ venue capacity<br>- Clash check for PUBLISHED events<br>- Deadline must be before event start<br>- New events start as DRAFT |
| `trg_events_before_update` trigger | Enforced at DB level | - COMPLETED/CANCELLED events are final<br>- Seat limit ≥ PENDING + APPROVED registrations<br>- Clash check on status change |
| `getPlatformStats()` computed fields | Aggregation queries against DB | - `eventsHosted`: COUNT PUBLISHED + COMPLETED<br>- `registrationsCount`: COUNT APPROVED + PENDING<br>- `activeSocieties`: SET of approved organizer organizations<br>- `venuesCount`: COUNT ACTIVE venues<br>- `categoryCounts`: per-category event counts |

---

## 4. Registration Workflow

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `sp_register_for_event` procedure | `registrations` table + trigger `trg_registrations_before_insert` | - Event must be PUBLISHED<br>- Attendee must be ACTIVE<br>- No prior REJECTED registration (blocks re-register)<br>- Seat availability check (v_seats_used >= v_seat_limit)<br>- Auto-generates `reference` (R-0001 format)<br>- Creates notification (REGISTRATION_SUBMITTED / REGISTRATION_APPROVED)<br>- If approval_required: status = PENDING, else APPROVED |
| `reviewRegistration(organizerUser, regId)` | `registrations` trigger `trg_registrations_before_update` | - Only PENDING can be approved/rejected<br>- REJECTED is terminal (cannot change)<br>- CANCELLED is terminal (cannot reactivate)<br>- PENDING→APPROVED sets `decided_at = UTC_TIMESTAMP()`<br>- Pushes notification to attendee<br>- If rejection: triggers `notifyWaitlistIfSpotOpened` |
| `markAttendance(organizerUser, regId)` | `registrations` table `attendance` column + trigger `chk_registrations_attendance_approved` | - Only APPROVED attendees can mark attendance<br>- Only AFTER event starts (`hasEventStarted()`)<br>- Records `checkedInAt` timestamp<br>- Pushes notification, creates audit log entry |

---

## 5. Notification System

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `processDueReminders(userId)` | `reminders` table + trigger `trg_audit_log_no_update` (append-only) | - Marks reminders as `delivered: true`<br>- Sends simulated email via `pushNotification`<br>- Saves to `localStorage` (currently)<br>- Will persist to MySQL `notifications` table |
| `getNotifications(userId)` | `notifications` table `recipient_id` FK | Filters by `userId`, sorts by `created_at` DESC |
| `markNotificationRead(userId, notifId)` | `notifications` table `is_read` column | Updates single notification read status |

---

## 6. Waitlist Management

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `notifyWaitlistIfSpotOpened(ev)` | `waitlist` table + `v_active_waitlist` logic | - Calculates open seats: `seatLimit - activeSeats`<br>- Filters waiting queue by status (`Waiting` / `Notified`)<br>- Updates status to `Notified`<br>- Saves to `localStorage`<br>- Will persist to MySQL `waitlist` table |
| `joinWaitlist(user, eventId)` | `waitlist` table insert | - Event must be PUBLISHED<br>- Cannot join after event starts<br>- Registration deadline must not be passed<br>- Checks for existing registration |

---

## 7. Audit Logging

| api.js Operation | schema.sql Mapping | Business Rule |
| :--- | :--- | :--- |
| `pushAudit({actorName, actorRole, action, target, details})` | `audit_log` table + trigger `trg_audit_log_no_update` + `trg_audit_log_no_delete` | - **Append-only**: INSERT only, never UPDATE/DELETE<br>- Records admin/organizer action<br>- Links to user (`admin_id` FK) and target (event/registration/etc.)<br>- Auto-generates `created_at` timestamp<br>- Current implementation writes to in-memory store; will write to MySQL table |

---

## Migration Path Summary

| Current (In-Memory) | Target (MySQL) | Migration Effort |
| :--- | :--- | :--- |
| `store` object in api.js | `campus_event_hub` database (schema.sql) | **High** - requires trigger/procedure migration |
| `localStorage` for reminders/waitlist | MySQL `reminders` / `waitship` tables | **Medium** - move persistence layer |
| In-memory `emitChange()` → React re-render | MySQL queries → API responses → React re-render | **Medium** - data fetching changes |
| Mock API latency (300-620ms) | Real MySQL query latency (ms to seconds) | **Low** - adjust mock or add loading states |
| No foreign key enforcement | Full DB constraints (FK, CHECK, triggers) | **High** - schema already defined, just need to migrate code |

---

## Key Differences: In-Memory vs MySQL

| Feature | In-Memory (Current) | MySQL (Planned) |
| :--- | :--- | :--- |
| **Data persistence** | Browser refresh loses data | Persistent across sessions |
| **Concurrency** | Single-user (no locking) | Row-level locking (`FOR UPDATE`) in `sp_register_for_event` |
| **Constraints** | JavaScript validation only | Full DB constraints (CHECK, FK, triggers) |
| **Atomic operations** | JS transactions (simulated) | ACID-compliant stored procedures |
| **Query capability** | `.filter()` on JavaScript arrays | SQL JOINs, INDEXES, Views (`v_event_seats`) |
| **Backup/Restore** | Manual localStorage export | Database dump/restore |
| **Multi-user** | Not designed for production | Full multi-user with transactions |

---

## Visual Bridging

```
frontend (React + Vite)                       MySQL (database/schema.sql)
       │                                               │
       ├─→ api.js mock REST API ──────────────────────┤
       │   Auth endpoints  ──────┬──┬──┬──┬──► users table
       │   Venue/Cat endpoints ──┤  │  │  │  │
       │   Event endpoints ──────┤  │  │  │  │
       │   Reg endpoints ────────┤  │  │  │  │
       │   Notif endpoints ──────┤  │  │  │  │
       │   Reminder endpoints ─┤  │  │  │  │
       │                       ──┴──┴──┴──┴──► (all 9 tables)
       │
       │   (localStorage)      │
       │                       ▼
       └─────► Browser persistence  (will be replaced by MySQL)
```

---

## Migration Checklist

- [x] `database/schema.sql` — MySQL 8.0+ schema with all tables, triggers, procedures, and views ✅
- [ ] Migrate `api.js` `store` operations to use MySQL via API layer (Node/Express or direct DB calls)
- [ ] Replace `localStorage` persistence with MySQL queries (reminders, waitlist)
- [ ] Implement `sp_check_venue_clash` procedure integration
- [ ] Implement `sp_register_for_event` procedure integration
- [ ] Migrate audit logging from in-memory to MySQL `audit_log` table
- [ ] Update event status flow to match MySQL trigger constraints
- [ ] Update registration status flow (PENDING→APPROVED/REJECTED/CANCELLED)
- [ ] Test venue clash detection matches trigger logic
- [ ] Test seat capacity constraints enforced by DB vs JS validation
- [ ] Update error handling for MySQL-specific errors (ER_NO_SUCH_TABLE, etc.)