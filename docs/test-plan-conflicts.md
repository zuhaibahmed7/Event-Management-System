# Test Plan Conflicts Deliverable 5 vs SRS

Rule: SRS wins. Tests execute to SRS behaviour; marked `Adjusted per SRS` in log.

## 1. Password complexity rule

| Source | Requirement | Conflict |
|--------|-------------|----------|
| **Deliverable 5 Plan** (QO-2) | Password: 8-64 characters, must contain at least one letter and one digit | Plan expects strong password validation on signup |
| **SRS** (users table + auth-service) | No explicit password length/composition check in SRS. Triggers only check `CHAR_LENGTH(TRIM(name)) >= 2`. `failed_login_count` and `locked_until` exist for lockout, but password composition is not defined. | **SRS wins**: implement password check per plan, mark test cases `Adjusted per SRS` if plan tests were written assuming no check, or create new test cases per plan requirements. |

**Action**: Add password validation in `validateSignupInput()` (middleware) per plan: min 8, max 64, must contain at least one letter and one digit. Tests reflecting plan requirements should be created; any existing tests assuming weaker rules are `Adjusted per SRS`.

## 2. Venue capacity range

| Source | Requirement | Conflict |
|--------|-------------|----------|
| **Deliverable 5 Plan** (QO-3) | Venue capacity: 1-500 | Plan expects capacity validation within 1-500 range |
| **SRS** (schema + triggers) | `chk_venues_capacity_positive`: `capacity > 0` only. No upper bound of 500. `trg_events_before_insert` checks `seat_limit > v_venue_cap` but venue capacity itself has no upper limit. | **SRS wins**: venue capacity has no upper bound per SRS. If plan tests enforce max 500, those tests are `Adjusted per SRS` — actual SRS behaviour allows any positive integer. |

**Action**: Do not enforce max 500 on venue capacity. Tests checking `capacity > 500` should be marked `Blocked` or `Adjusted per SRS`.

## 3. Event status on creation

| Source | Requirement | Conflict |
|--------|-------------|----------|
| **Deliverable 5 Plan** (EVT-01) | Events created with status **Published** | Plan expects `createEvent` to set status = `PUBLISHED` by default |
| **SRS** (events table + triggers) | `status ENUM('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT'`. Trigger `trg_events_before_insert` rejects `NEW.status IN ('CANCELLED', 'COMPLETED')` but allows DRAFT or PUBLISHED. Default is **DRAFT**. | **SRS wins**: events start as DRAFT by default. Any plan test assuming Published default is `Adjusted per SRS`. |

**Action**: Tests expecting Published on creation should be adjusted — SRS says DRAFT first. Mark as `Adjusted per SRS` in execution log.

## 4. Registration closing check

| Source | Requirement | Conflict |
|--------|-------------|----------|
| **Deliverable 5 Plan** | Registration closes at **event start** | Plan expects registration unavailable after event start time |
| **SRS** (auth-service + triggers) | Registration deadline check: `v_now > v_deadline OR v_now >= v_event_start` (proc `sp_register_for_event`). Two separate checks: registration deadline AND event start. | **SRS wins**: Both deadline and event start checks exist. Plan may have simplified to "event start only". Mark plan-only tests as `Adjusted per SRS`. |

**Action**: Tests should check both registration deadline AND event start. Plan-only "event start only" tests marked `Adjusted per SRS`.

## 5. Duplicate registration rule

| Source | Requirement | Conflict |
|--------|-------------|----------|
| **Deliverable 5 Plan** (FR-01..19) | UNIQUE(`event_id`, `user_id`) — one registration per user per event | Plan expects a simple unique constraint |
| **SRS** (registrations table + triggers) | `UNIQUE KEY uq_registrations_active_per_event (event_id, attendee_id, active_key)` where `active_key` = 1 only for PENDING/APPROVED. This permits re-registration after CANCELLED (new registration with active_key=1) and after REJECTED (blocked entirely). Triggers `trg_registrations_before_insert` block re-registration after REJECTED. | **SRS wins**: UNIQUE includes `active_key` which allows cancellation-and-re-register flow. Simple `UNIQUE(event_id, user_id)` would block this. Plan tests assuming pure UNIQUE are `Adjusted per SRS`. |

**Action**: Tests should reflect SRS behaviour: active registrations only unique; CANCELLED permits new registration. Plan-only UNIQUE tests marked `Adjusted per SRS`.

## 6. Requirement ID mapping

| Source | Requirement IDs |
|--------|-----------------|
| **Deliverable 5 Plan** | FR-01 through FR-19 (19 functional requirements) |
| **SRS** | FR-UM, FR-RG, FR-EVT, FR-REG, FR-ATT, FR-NOT, FR-SRCH, plus others in schema/comments | 

**Action**: Map test cases to SRS requirement IDs where possible. Plan ID gaps are `Adjusted per SRS`; document mapping in execution log.

---

## Summary

All SRS-governed behaviour takes precedence. Any test case written against plan-only assumptions (without SRS verification) must be marked `Adjusted per SRS` in the execution log with the specific reason from this table. Original Deliverable 5 expectations remain visible in the log for document updates.
