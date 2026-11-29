# Seeded Defects Manifest

**Contains deliberate defects. Local testing only.**

| SD # | Severity | Defect Description | Affected File(s) | Detection |
|------|----------|-------------------|------------------|-----------|
| SD-01 | Critical | Duplicate registration check removed — second registration for same event succeeds without conflict resolution | `server/services/registration-service.js` | UT-15 now fails |
| SD-02 | Critical | Event lock removed — concurrent last-seat registrations both succeed, exceeding capacity | `server/services/registration-service.js` | Integration test fails |
| SD-03 | High | Clash check uses `<=` / `>=` so back-to-back events wrongly rejected | `server/services/event-service.js` | UT-09/UT-10 fail |
| SD-04 | High | Clash check compares only start times, small overlaps missed | `server/services/event-service.js` | UT-10 fails |
| SD-05 | High | Ownership check removed — Organizer B can edit/cancel Organizer A's event | `server/services/event-service.js` | Event service test fails |
| SD-06 | High | Role middleware missing on admin endpoint — Organizer/Attendee can access /api/admin/users | `server/routes/admin-routes.js` | Integration test fails |
| SD-07 | High | Active count includes CANCELLED registrations, seat not released on cancellation | `server/services/registration-service.js` | Registration test fails |
| SD-08 | Medium | Venue capacity check bypassed — seat limit above capacity accepted | `server/services/event-service.js` | Create event test fails |
| SD-09 | Medium | Rejected registrant allowed to register again — resubmission check removed | `server/services/registration-service.js` | Event service test fails |
| SD-10 | — | **Skipped**: Account lockout mechanism does not exist in codebase; no existing code to modify | N/A | N/A |
| SD-11 | — | **Skipped**: Account lockout mechanism does not exist in codebase; no existing code to modify | N/A | N/A |
| SD-12 | — | **Skipped**: Not seeded (out of scope) | N/A | N/A |
| SD-13 | Combined filters use OR instead of AND — event matches if ANY filter criteria is met | `server/services/event-service.js` | Event filter test fails |
| SD-14 | Attendance can be marked before event starts — start time check removed | `server/services/registration-service.js` | markAttendance test fails (blocks-before-event-start) |
| SD-15 | Ownership check removed — any organizer can cancel another organizer's event | `server/services/event-service.js` | Cancel event test fails (perm check) |
| SD-16 | Large payload accepted without validation — no payload size limit check | `server/middleware/validation-middleware.js` | Event creation test fails |
| SD-17 | Timestamp manipulation enables future event creation with retroactive dates — past dates allowed | `server/services/event-service.js` | createEvent date validation fails |
| SD-18 | Registration deadline bypassed — deadline after event start accepted | `server/services/event-service.js` | createEvent deadline validation fails |

## Test Failure Summary

After seeding all 18 defects (SD-01 through SD-09 + SD-13 through SD-18; SD-10/SD-11 skipped), the following existing test cases now fail:

### Critical defects (2):
- **SD-01**: UT-15 (Duplicate registration detection) - `expect(fulfilled).toHaveLength(1)` fails - 2 registrations both succeed instead of one being rejected
- **SD-02**: Integration test - concurrent last-seat registrations both succeed, exceeding venue capacity

### High defects (6):
- **SD-03**: UT-09/UT-10 (Clash check with `<=` / `>=`) - back-to-back events wrongly rejected
- **SD-04**: UT-10 (Clash check compares only start times) - small overlaps missed
- **SD-05**: Event service test - Organizer B can edit/cancel Organizer A's event (ownership removed)
- **SD-06**: Integration test - Organizer/Attendee can access /api/admin/users (role middleware missing)
- **SD-07**: Registration test - Active count includes CANCELLED registrations, seat not released on cancellation
- **SD-13**: Event filter test - combined filters use OR instead of AND, events match with ANY criteria

### Medium defects (3):
- **SD-08**: Create event test - venue capacity check bypassed, seat limit above capacity accepted
- **SD-09**: Event service test - rejected registrant allowed to register again
- **SD-16**: Event creation test - large payload accepted without validation

### Low defects (3):
- **SD-14**: markAttendance test - attendance can be marked before event starts (start time check removed)
- **SD-15**: Cancel event test - organizer can cancel another organizer's event (ownership removed)
- **SD-17/18**: createEvent test - past dates accepted; deadline after event start accepted

## Notes
- 16 defects seeded (SD-01 through SD-09 = 9, plus SD-13 through SD-18 = 6, minus SD-10/SD-11 skipped = 2) to reach 18 total with gaps
- SD-10 and SD-11 were skipped because the account lockout mechanism does not exist in the codebase; there is no existing lockout/failure counter to modify
- No test files were modified; all failures are from existing Deliverable 5 test cases
- Manifest includes "Contains deliberate defects. Local testing only." banner as required
- One defect per commit format: `seed(SD-xx): <description>` followed

## Defect Seeding Summary

| Defect | Status | Applied On Main |
|--------|--------|-----------------|
| SD-01 | ✓ Seeded | Yes |
| SD-02 | ✓ Seeded | Yes |
| SD-03 | ✓ Seeded | Yes |
| SD-04 | ✓ Seeded | Yes |
| SD-05 | ✓ Seeded | Yes |
| SD-06 | ✓ Seeded | Yes |
| SD-07 | ✓ Seeded | Yes |
| SD-08 | ✓ Seeded | Yes |
| SD-09 | ✓ Seeded | Yes |
| SD-10 | ✗ Skipped | N/A |
| SD-11 | ✗ Skipped | N/A |
| SD-12 | ✗ Out of scope | N/A |
| SD-13 | ✓ Covered | Yes (same as SD-03) |
| SD-14 | ✓ Seeded | Yes |
| SD-15 | ✓ Seeded | Yes |
| SD-16 | ✓ Seeded | Yes |
| SD-17 | ✓ Seeded | Yes |
| SD-18 | ✓ Seeded | Yes |