# SUKKUR IBA UNIVERSITY

## Test Plan and Test Cases
### Event Management System (EMS)
**Software Quality Engineering Project**
**Deliverable 5: Test Plan and Test Cases**

| Sr. No. | Name | Registration No. | Role |
|---|---|---|---|
| 1 | Abdul Hameed | 053-24-0039 | Team Lead |
| 2 | Fakhar Abass | 053-24-0014 | Team Member |
| 3 | Zuhaib Ahmed | 053-24-0012 | Team Member |

| Item | Detail |
|---|---|
| Course / Semester / Section | Software Quality Engineering / 5 / A |
| Submission Type | Deliverable 5 – Test Plan and Test Cases |
| Submitted To | Dr. Khursheed Ali |
| Submission Date | November 2026 |

---

## 1. Introduction

### 1.1 Purpose
This document defines the Test Plan and the Test Cases used to verify the Event Management System (EMS). It shows what will be tested, how, by whom and when, and it provides detailed test cases (preconditions, inputs, expected results and a column for actual results) together with a requirements-to-test traceability matrix. It implements the testing strategy of the SQA Plan (Deliverable 4).

### 1.2 Scope
All in-scope EMS modules: users and authentication, role-based access, event management with venue/time clash checking, search and filtering, registration with seat limits and approval, attendance, notifications and reports. Payment gateways, native mobile apps and large-scale production load are out of scope, as stated in the project proposal.

### 1.3 References
- EMS Project Proposal (Deliverable 1) and SQA Plan (Deliverable 4)
- IEEE 829 / ISO/IEC/IEEE 29119 (test documentation); ISO/IEC 25010 (quality model)

### 1.4 Requirement IDs and Assumed Business Rules
Requirement IDs (FR-xx, NFR-xx) in Section 3 are derived from the proposal's scope and key features and should be aligned with the final SRS numbering if it differs.

Business-rule values used in test data are assumptions to be confirmed in the SRS: password 8-64 characters with at least one letter and one digit; event title 3-100 characters; capacity 1-500; account lock after 5 failed logins for 15 minutes; registration closes when the event starts; reminders are sent 24 hours before the event.

### 1.5 Conventions

| Code | Meaning |
|---|---|
| P | Positive test (valid input / expected normal behaviour) |
| N | Negative test (invalid input or forbidden action must be handled safely) |
| B | Boundary-value test (values at and just beside a limit) |
| EP | Equivalence-partitioning test (one representative value per valid/invalid class) |
| Status | Not Run / Pass / Fail / Blocked. The Actual Result column is completed during execution; it is empty until the test is run. |

---

## 2. Test Plan

### 2.1 Test Objectives
- Verify that every requirement in Section 3 is implemented correctly and is covered by at least one test case (100% requirement coverage).
- Find defects early using unit and integration tests, and confirm the whole system and real users' needs with system and acceptance tests.
- Meet the quality targets of the SQA Plan: at least 90% of test cases passed, no open Critical or High defects, 70% unit coverage on business logic, performance under 3 seconds for 50 users.

### 2.2 Items to Be Tested and Not Tested

| To be tested | Not tested (out of scope) |
|---|---|
| Auth, RBAC, organizer approval, user management; event create/edit/cancel and clash detection; search and filter; registration, duplicate prevention, approval and cancellation; attendance and export; notifications; reports; basic performance, security, usability, compatibility and responsiveness | Real payment gateway; native mobile apps; large-scale production load; email delivery to real external mail servers (a mock mail service is used); penetration testing beyond basic SQL-injection/XSS/access-control checks |

### 2.3 Test Approach and Levels

| Level | Purpose | Technique / Tool | Responsible | Case IDs |
|---|---|---|---|---|
| Unit | Verify functions and business rules in isolation | White-box + EP/BVA; Jest | Module developer | UT-01 to UT-21 |
| Integration | Verify API, database and module interaction | Postman, Jest + supertest | Fakhar Abass, Abdul Hameed | IT-01 to IT-17 |
| Functional (module) | Verify each feature against requirements | Black-box: EP, BVA, negative testing; manual + Selenium for critical flows | Zuhaib Ahmed with all | AUTH, EVT, SRCH, REG, ATT, NOT, REP |
| System | Verify the complete system incl. non-functional qualities | End-to-end scenarios, JMeter, browser matrix | All members (tester differs from developer) | ST-01 to ST-12 |
| User acceptance | Confirm the system meets users' needs | Scenario walkthrough by representative users | Course peers / society members; instructor sign-off | UAT-01 to UAT-07 |
| Regression | Confirm fixes did not break existing behaviour | Re-run Jest suite, Selenium suite and high-priority manual cases | Zuhaib Ahmed | All automated + P1 cases |

### 2.4 Test Design Techniques
- **Equivalence partitioning:** inputs are split into valid and invalid classes and one value is tested per class (Section 4).
- **Boundary-value analysis:** values at, just below and just above each limit (password length, title length, capacity, time overlap, seat count).
- **Positive and negative testing:** normal usage plus invalid input, forbidden actions and failure conditions.
- **Decision-table reasoning:** for registration rules (logged in, event open, seats left, not already registered).
- **Risk-based priority:** High-priority requirements (registration, clash detection, security) are tested first and most thoroughly.

### 2.5 Test Environment and Tools

| Item | Specification |
|---|---|
| Application | Node.js + Express backend, MySQL database, HTML/CSS/JavaScript frontend on a local test server |
| Browsers | Chrome, Firefox, Edge (latest); device emulation for 768 px and 375 px widths |
| Tools | Jest, Postman, Selenium WebDriver, Apache JMeter, ESLint, SonarQube Community Edition, GitHub Issues/Trello for defects |
| Mail | Mock mail service (no real emails sent) |
| Test data | Seed script creating: 1 admin, 2 approved organizers, 1 pending organizer, 10 attendees; venues Hall A, Hall B, Lab 1; events with capacity 1, 5, 100 and 500; past, today and future dates; registrations in each status |

### 2.6 Entry, Exit and Suspension Criteria

| Criteria | Definition |
|---|---|
| Entry | Requirements reviewed; test cases reviewed; module built and lint-clean; test environment and seed data ready |
| Exit | All planned cases executed; at least 90% passed; all high-priority cases passed; 0 open Critical/High defects; RTM complete; regression run on final build |
| Suspension | Build does not start or a blocking defect stops more than 30% of cases; testing resumes with a fixed build |
| Pass / Fail | A case passes only if actual result equals expected result. Any deviation is Fail and is logged as a defect with severity (Critical, High, Medium, Low) as defined in the SQA Plan. |

### 2.7 Responsibilities

| Member | Test responsibilities |
|---|---|
| Abdul Hameed (Team Lead) | Test plan ownership, authentication/security tests, API testing of auth and integration, review approval, final quality report |
| Fakhar Abass | Event, venue-clash and registration tests, API/integration tests (Postman), JMeter performance tests, test data and database seed scripts |
| Zuhaib Ahmed | Test case design and RTM, search/attendance/notification/report tests, Selenium automation, defect tracking, metrics and regression |
| All members | Cross-testing: each module is tested by someone other than its developer; UAT facilitation |

### 2.8 Test Schedule

| Week | Activity | Output |
|---|---|---|
| 3 | Write test plan and design test cases; review test cases; prepare test data | This deliverable (draft), RTM |
| 4 | Finalise test data, seed scripts and environment | Ready test environment |
| 5 | Unit tests written and run together with code; API tests as endpoints appear | Unit test results, coverage report |
| 6 | Integration, functional, system, security, compatibility, Selenium and JMeter tests; log defects | Execution log, defect log |
| 7 | Fix, retest, regression; user acceptance testing | Regression results, UAT sign-off |
| 8 | Final metrics and quality report | Test summary report |

### 2.9 Test Deliverables
- Test Plan and Test Cases (this document) with filled Actual Result and Status columns after execution
- Test execution log, defect log, automated test scripts (Jest, Selenium, JMeter, Postman collections)
- Test summary report with metrics (pass rate, coverage, defect density, severity distribution)

### 2.10 Testing Risks and Contingency

| Risk | Contingency |
|---|---|
| Not enough time for all tests | Run High-priority requirements first (risk-based); automate regression; reduce Low-priority cases |
| Environment or data problems | Rebuild from seed script; same Node.js/MySQL versions for everyone |
| Flaky Selenium scripts | Automate only stable critical flows; execute others manually |
| Requirements change | Update RTM and affected cases; re-run impacted tests |

---

## 3. Requirements Baseline

| Req. ID | Requirement | Priority |
|---|---|---|
| FR-01 | User registration with validated name, email and password | High |
| FR-02 | Login with credentials; account locked after 5 consecutive failed attempts (15 min) | High |
| FR-03 | Role-based access control (Admin, Organizer, Attendee) | High |
| FR-04 | Admin approves organizer accounts; unapproved organizers cannot create events | High |
| FR-05 | Admin manages users (view, deactivate) | Medium |
| FR-06 | Organizer creates events with validated fields | High |
| FR-07 | Organizer edits own events; capacity cannot go below registered count | High |
| FR-08 | Organizer cancels own events; registrants are updated | High |
| FR-09 | Venue/time clash detection when creating or editing events | High |
| FR-10 | Browse, search and filter events by keyword, date, category and venue | High |
| FR-11 | Online registration for an event within its seat limit | High |
| FR-12 | Duplicate registration prevention | High |
| FR-13 | Organizer approves or rejects registrations | Medium |
| FR-14 | Attendee cancels own registration (seat is released) | Medium |
| FR-15 | Organizer marks attendance of approved attendees | High |
| FR-16 | Participant list export (CSV) | Medium |
| FR-17 | Confirmation, status-change, cancellation notifications and reminders | Medium |
| FR-18 | Organizer report: registrations per event by status | Medium |
| FR-19 | Attendance summary and admin system-wide reports | Medium |
| NFR-01 | Performance: main pages respond in under 3 s with 50 concurrent users, errors under 1% | Medium |
| NFR-02 | Security: hashed passwords, protection against SQL injection/XSS, session invalidation on logout | High |
| NFR-03 | Usability: a new user completes core tasks without training | Medium |
| NFR-04 | Compatibility: Chrome, Firefox and Edge (latest versions) | Medium |
| NFR-05 | Responsive layout for desktop, tablet and mobile screen sizes | Medium |
| NFR-06 | Reliability and data integrity: no lost or duplicated records, data persists after restart | High |

---

## 4. Equivalence Partitions and Boundary Values

These tables show how the main input rules were analysed. Test values are used in the unit, functional and system test cases.

### 4.1 Equivalence Partitions

| Input | Valid class | Invalid classes | Representative test values |
|---|---|---|---|
| Email | Contains one @ and a domain with a dot, e.g. name@domain.com | No @; no domain/dot; empty | ali@test.com (valid); ali.test.com; ali@test; empty (invalid) |
| Password | 8-64 chars with at least one letter and one digit | Shorter than 8; longer than 64; no digit; no letter; empty | Pass1234; Pass123; 65 chars; Password; 12345678; empty |
| Event title | 3-100 characters | Fewer than 3; more than 100; empty | AI Workshop; AI; 101 chars; empty |
| Capacity | Whole number 1-500 | Less than 1; more than 500; negative; non-numeric; decimal | 100; 0; 501; -5; abc; 10.5 |
| Event date | Today or later | Earlier than today | Next week; yesterday |
| Event time | End time after start time | End before start; end equal to start | 10:00-12:00; 14:00-12:00; 10:00-10:00 |
| Role | Admin, Organizer, Attendee | Unknown role; not logged in | Each role; guest |
| Registration status | Pending, Approved, Rejected, Cancelled | Any other value | Each valid status; 'Deleted' |

### 4.2 Boundary Values

| Input / rule | Boundaries | Test values (expected) |
|---|---|---|
| Password length | 8 and 64 | 7 (reject), 8 (accept), 9 (accept), 63 (accept), 64 (accept), 65 (reject) |
| Title length | 3 and 100 | 2 (reject), 3 (accept), 4 (accept), 99 (accept), 100 (accept), 101 (reject) |
| Capacity | 1 and 500 | 0 (reject), 1 (accept), 2 (accept), 499 (accept), 500 (accept), 501 (reject) |
| Seats vs registrations (capacity 5) | 4 and 5 registered | 4 registered: next accepted; 5 registered: next rejected |
| Failed login attempts | 4 and 5 | 4 wrong then correct: success; 5 wrong: locked |
| Venue time overlap (existing 10:00-12:00) | Start = existing end; end = existing start | 12:00-14:00 accept; 09:00-10:00 accept; 09:00-10:01 reject; 11:59-13:00 reject |
| Reducing capacity (40 registered) | 39 and 40 | 39 reject; 40 accept |
| Registration / cancellation vs event start | Just before / at start | 1 min before start: allowed; at start: rejected |
| Attendance rate | 0 approved; all present | (0 of 0) = 0%; (40 of 40) = 100% |

---

## 5. Unit Tests

Unit tests are written in Jest by the developer of each module and run on every commit. Each row is one test group containing the listed input values.

| ID | Req. | Type | Function under test | Input values | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| UT-01 | FR-01 | EP | validatePassword(pw) | 'Pass123' (7); 'Pass1234' (8); 64-char valid; 65-char | false; true; true; false | — | Not Run |
| UT-02 | FR-01 | EP | validatePassword(pw) | 'Password'; '12345678' | false; false (needs letter and digit) | — | Not Run |
| UT-03 | FR-01 | EP | isValidEmail(email) | 'a@b.com'; 'a.b.com'; 'a@b'; '' | true; false; false; false | — | Not Run |
| UT-04 | FR-06 | B | validateTitle(t) | length 2; 3; 100; 101 | false; true; true; false | — | Not Run |
| UT-05 | FR-06 | B | validateCapacity(n) | 0; 1; 500; 501; 'abc'; 10.5 | false; true; true; false; false; false | — | Not Run |
| UT-06 | FR-06 | N | validateEventDates(start, end) | end before start; end equals start; start in past | false; false; false | — | Not Run |
| UT-07 | FR-06 | P | validateEventDates(start, end) | future start, end after start | true | — | Not Run |
| UT-08 | FR-09 | N | hasVenueClash(newEvt, existing) | Existing Hall A 10:00-12:00; new Hall A 11:00-13:00 | true | — | Not Run |
| UT-09 | FR-09 | B | hasVenueClash(newEvt, existing) | New Hall A 12:00-14:00; new Hall A 09:00-10:00 | false; false | — | Not Run |
| UT-10 | FR-09 | B | hasVenueClash(newEvt, existing) | New Hall A 09:00-10:01; identical 10:00-12:00; contained 10:30-11:30 | true; true; true | — | Not Run |
| UT-11 | FR-09 | P | hasVenueClash(newEvt, existing) | New Hall B 11:00-13:00 (different venue) | false | — | Not Run |
| UT-12 | FR-11 | B | canRegister(capacity, active) | (5,4); (5,5); (1,0); (500,499) | true; false; true; true | — | Not Run |
| UT-13 | FR-11 | N | canRegister(capacity, active) | (0,0); (-1,0) | throws validation error | — | Not Run |
| UT-14 | FR-11 | P | seatsRemaining(cap, regs) | (100, 40 active, 5 cancelled) | 60 (cancelled not counted) | — | Not Run |
| UT-15 | FR-12 | N | isDuplicateRegistration(user, event, regs) | User has an active registration for the event | true | — | Not Run |
| UT-16 | FR-12 | P | isDuplicateRegistration(user, event, regs) | User's earlier registration is Cancelled | false | — | Not Run |
| UT-17 | FR-14 | B | canCancelRegistration(reg, now) | now one minute before start; now equals start | true; false | — | Not Run |
| UT-18 | FR-19 | B | attendanceRate(present, approved) | (30,40); (0,0); (40,40); (0,40) | 75; 0; 100; 0 (no division by zero) | — | Not Run |
| UT-19 | FR-03 | N | hasPermission(role, action) | ('attendee','createEvent'); ('organizer','approveOrganizer') | false; false | — | Not Run |
| UT-20 | FR-03 | P | hasPermission(role, action) | ('admin','approveOrganizer'); ('organizer','createEvent') | true; true | — | Not Run |
| UT-21 | NFR-02 | P | hashPassword / comparePassword | hash 'Pass1234'; compare with same and different text | hash differs from plain text; true; false | — | Not Run |

---

## 6. Functional Test Cases

Black-box test cases per module. Type: P = positive, N = negative, B = boundary value, EP = equivalence partitioning.

### 6.1 Users, Authentication and Access Control

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| AUTH-01 | FR-01 | P | Registration page open; email ali@test.com not registered | Name: Ali Raza; Email: ali@test.com; Password: Pass1234; Role: Attendee; click Register | Account created, success message shown; user can log in; password stored hashed | — | Not Run |
| AUTH-02 | FR-01 | N | ali@test.com already registered | Register again with the same email | Rejected with 'Email already registered'; no new record created | — | Not Run |
| AUTH-03 | FR-01 | EP | Registration page open | Email: ali.test.com (no @ sign); valid other fields | Validation error on email; form not submitted | — | Not Run |
| AUTH-04 | FR-01 | B | Registration page open | Password: Pass123 (7 chars) | Rejected: 'Password must be 8-64 characters' | — | Not Run |
| AUTH-05 | FR-01 | B | Registration page open | Password: Pass1234 (8 chars) | Accepted | — | Not Run |
| AUTH-06 | FR-01 | B | Registration page open | Password of 64 chars containing letters and digits | Accepted | — | Not Run |
| AUTH-07 | FR-01 | B | Registration page open | Password of 65 chars | Rejected: length exceeds maximum | — | Not Run |
| AUTH-08 | FR-01 | EP | Registration page open | Password: Password (no digit); then 12345678 (no letter) | Both rejected: 'Must contain letters and digits' | — | Not Run |
| AUTH-09 | FR-01 | N | Registration page open | Leave all fields empty; click Register | Required-field messages shown for every field; nothing saved | — | Not Run |
| AUTH-10 | FR-02 | P | Active user exists: ali@test.com / Pass1234 | Enter valid credentials; click Login | Login succeeds; user lands on dashboard matching their role | — | Not Run |
| AUTH-11 | FR-02 | N | Active user exists | Valid email, wrong password | 'Invalid credentials' shown; no session created | — | Not Run |
| AUTH-12 | FR-02 | N | Email nobody@test.com not registered | Login with nobody@test.com / Pass1234 | Same generic 'Invalid credentials' message (does not reveal that the email is unknown) | — | Not Run |
| AUTH-13 | FR-02 | B | Active user exists; 0 failed attempts | 4 wrong passwords, then the correct one | Login succeeds; failed-attempt counter reset | — | Not Run |
| AUTH-14 | FR-02 | B | Active user exists; 0 failed attempts | 5 wrong passwords, then the correct one | Account locked for 15 min; correct password also rejected with lock message | — | Not Run |
| AUTH-15 | FR-03 | N | Logged in as Attendee | Open the admin dashboard URL directly | Access denied (403 or redirect); no admin data shown | — | Not Run |
| AUTH-16 | FR-03 | N | Logged in as Organizer | Call admin API endpoint (GET /api/admin/users) with organizer token | 403 Forbidden; no data returned | — | Not Run |
| AUTH-17 | FR-03 | N | Not logged in | Open the create-event page URL directly | Redirected to login page | — | Not Run |
| AUTH-18 | FR-04 | P | Organizer account pending; admin logged in | Admin opens pending organizers; clicks Approve | Organizer status becomes Active; organizer can now create events | — | Not Run |
| AUTH-19 | FR-04 | N | Organizer account still pending | Pending organizer logs in and tries to create an event | Denied with message 'Account awaiting admin approval' | — | Not Run |
| AUTH-20 | FR-04 | N | Logged in as Organizer | Send approve-organizer request for another account | 403 Forbidden; status unchanged | — | Not Run |
| AUTH-21 | FR-05 | P | Admin logged in; active attendee exists | Admin deactivates the attendee account | Attendee can no longer log in; message 'Account deactivated' | — | Not Run |
| AUTH-22 | NFR-02 | N | Login page open | Email: `' OR '1'='1` ; any password | Login rejected; no database error or data exposed | — | Not Run |
| AUTH-23 | NFR-02 | P | User logged in | Click Logout; then press Back or reuse old session token | Session invalid; login required for protected pages | — | Not Run |

### 6.2 Event Management

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| EVT-01 | FR-06 | P | Approved organizer logged in; Hall A free | Title: AI Workshop; date: future; 10:00-12:00; venue: Hall A; capacity: 100; category: Workshop; click Create | Event saved with status Published; appears in event list | — | Not Run |
| EVT-02 | FR-06 | N | Organizer on create form | Title left empty | Error 'Title is required'; event not created | — | Not Run |
| EVT-03 | FR-06 | B | Organizer on create form | Title: AI (2 chars) | Rejected: title must be 3-100 characters | — | Not Run |
| EVT-04 | FR-06 | B | Organizer on create form | Title: AIW (3 chars) | Accepted | — | Not Run |
| EVT-05 | FR-06 | B | Organizer on create form | Title of exactly 100 characters | Accepted | — | Not Run |
| EVT-06 | FR-06 | B | Organizer on create form | Title of 101 characters | Rejected: exceeds maximum length | — | Not Run |
| EVT-07 | FR-06 | B | Organizer on create form | Capacity: 0 | Rejected: capacity must be 1-500 | — | Not Run |
| EVT-08 | FR-06 | B | Organizer on create form | Capacity: 1 | Accepted | — | Not Run |
| EVT-09 | FR-06 | B | Organizer on create form | Capacity: 500 | Accepted | — | Not Run |
| EVT-10 | FR-06 | B | Organizer on create form | Capacity: 501 | Rejected: capacity must be 1-500 | — | Not Run |
| EVT-11 | FR-06 | EP | Organizer on create form | Capacity: -5; then abc; then 10.5 | All rejected: 'Enter a whole number' | — | Not Run |
| EVT-12 | FR-06 | N | Organizer on create form | Event date set to yesterday | Rejected: date cannot be in the past | — | Not Run |
| EVT-13 | FR-06 | N | Organizer on create form | Start 14:00, end 12:00 | Rejected: end time must be after start time | — | Not Run |
| EVT-14 | FR-06 | B | Organizer on create form | Event date = today, start time later than current time | Accepted (today is the boundary of the date rule) | — | Not Run |
| EVT-15 | FR-09 | N | Hall A booked 10:00-12:00 on date D | Create event: Hall A, date D, 11:00-13:00 | Rejected: 'Venue already booked for this time' | — | Not Run |
| EVT-16 | FR-09 | B | Hall A booked 10:00-12:00 on date D | Create event: Hall A, date D, 12:00-14:00 | Accepted (starts exactly when the other ends) | — | Not Run |
| EVT-17 | FR-09 | B | Hall A booked 10:00-12:00 on date D | Create event: Hall A, date D, 09:00-10:00 | Accepted (ends exactly when the other starts) | — | Not Run |
| EVT-18 | FR-09 | B | Hall A booked 10:00-12:00 on date D | Create event: Hall A, date D, 09:00-10:01 | Rejected (1-minute overlap) | — | Not Run |
| EVT-19 | FR-09 | P | Hall A booked 10:00-12:00 on date D | Create event: Hall B, date D, 10:00-12:00 | Accepted (different venue) | — | Not Run |
| EVT-20 | FR-09 | N | Two events exist in Hall A at different times | Edit event 2 to overlap with event 1 | Rejected with clash message; original time kept | — | Not Run |
| EVT-21 | FR-07 | P | Organizer owns event with 10 registrations | Edit description and start time; Save | Changes saved; registered attendees notified of the change | — | Not Run |
| EVT-22 | FR-07 | N | Event owned by Organizer A; Organizer B logged in | Organizer B edits event (UI or API) | 403 Forbidden; event unchanged | — | Not Run |
| EVT-23 | FR-07 | B | Event has capacity 100 and 40 registrations | Edit capacity to 39 | Rejected: capacity cannot be below registered count (40) | — | Not Run |
| EVT-24 | FR-07 | B | Event has capacity 100 and 40 registrations | Edit capacity to 40 | Accepted; seats remaining = 0 | — | Not Run |
| EVT-25 | FR-08 | P | Event has 5 registrations | Organizer clicks Cancel Event and confirms | Status Cancelled; registrations marked cancelled; notifications sent; event hidden from public list | — | Not Run |
| EVT-26 | FR-08 | N | Event already cancelled | Cancel the event again | Blocked with message; no duplicate notifications | — | Not Run |
| EVT-27 | FR-08 | N | Attendee logged in | Send cancel-event request for any event | 403 Forbidden; event unchanged | — | Not Run |

### 6.3 Event Search, Browse and Filter

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| SRCH-01 | FR-10 | P | Published events exist: 'AI Workshop', 'Sports Day' | Search keyword: AI | Only 'AI Workshop' listed | — | Not Run |
| SRCH-02 | FR-10 | P | Several published upcoming events | Open event list with empty search box | All published upcoming events shown | — | Not Run |
| SRCH-03 | FR-10 | N | Events exist | Search keyword: zzzz | 'No events found' message; no error | — | Not Run |
| SRCH-04 | FR-10 | P | Events of categories Workshop and Sports | Filter: category = Sports | Only Sports events shown | — | Not Run |
| SRCH-05 | FR-10 | P | Events on different dates | Filter by date range | Only events inside the range shown | — | Not Run |
| SRCH-06 | FR-10 | P | Events at Hall A and Hall B | Filter: venue = Hall A | Only Hall A events shown | — | Not Run |
| SRCH-07 | FR-10 | P | Mixed events | Apply category + venue + date filters together | Results satisfy all filters (AND) | — | Not Run |
| SRCH-08 | FR-10 | N | Event list open | Search: `<script>alert(1)</script>` | Treated as plain text; no script executes; 'No events found' | — | Not Run |
| SRCH-09 | FR-10 | P | Cancelled and past events exist | Open default event list | Cancelled and past events not shown | — | Not Run |
| SRCH-10 | FR-10 | B | Event exists on date D | Date range start = end = D | Event on D is shown (inclusive range) | — | Not Run |

### 6.4 Event Registration and Approval

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| REG-01 | FR-11 | P | Attendee logged in; event capacity 100, 0 registered | Open event; click Register | Registration created (Pending); on-screen confirmation; seats remaining 99 | — | Not Run |
| REG-02 | FR-12 | N | Attendee already registered for the event | Click Register again for the same event | Rejected: 'You are already registered'; still one record | — | Not Run |
| REG-03 | FR-11 | B | Capacity 5, 4 registered | 5th attendee registers | Accepted; seats remaining 0 | — | Not Run |
| REG-04 | FR-11 | B | Capacity 5, 5 registered | 6th attendee registers | Rejected: 'Event is full'; no record created | — | Not Run |
| REG-05 | FR-11 | N | Not logged in | Click Register on an event | Redirected to login; after login returned to the event | — | Not Run |
| REG-06 | FR-11 | N | Event status Cancelled | Attempt to register (UI or API) | Rejected: event cancelled | — | Not Run |
| REG-07 | FR-11 | N | Event already started | Attempt to register | Rejected: registration closed | — | Not Run |
| REG-08 | FR-12 | N | Attendee logged in; event has seats | Double-click Register rapidly | Exactly one registration created | — | Not Run |
| REG-09 | FR-13 | P | Pending registration exists; organizer owns event | Organizer clicks Approve | Status Approved; attendee notified | — | Not Run |
| REG-10 | FR-13 | P | Pending registration exists | Organizer clicks Reject and enters a reason | Status Rejected; seat released; attendee notified with reason | — | Not Run |
| REG-11 | FR-13 | N | Attendee has a pending registration | Attendee sends approve request for own registration | 403 Forbidden; status unchanged | — | Not Run |
| REG-12 | FR-14 | P | Attendee has an Approved registration | Click Cancel Registration | Status Cancelled; seat released; attendee can register again | — | Not Run |
| REG-13 | FR-14 | B | Event has already started | Attempt to cancel registration | Rejected: event already started | — | Not Run |

### 6.5 Attendance and Participant List

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| ATT-01 | FR-15 | P | Event day; attendee registration Approved | Organizer marks attendee Present | Status Present with timestamp | — | Not Run |
| ATT-02 | FR-15 | N | Registration Rejected or Cancelled | Organizer tries to mark attendance | Not allowed; message shown | — | Not Run |
| ATT-03 | FR-15 | N | Attendee logged in | Attendee sends mark-attendance request for self | 403 Forbidden | — | Not Run |
| ATT-04 | FR-15 | N | Event date is in the future | Organizer tries to mark attendance | Blocked: event has not started | — | Not Run |
| ATT-05 | FR-15 | P | Attendee marked Present by mistake | Organizer changes status to Absent | Status updated; change recorded in audit log | — | Not Run |
| ATT-06 | FR-16 | P | Event with 20 approved participants | Click Export Participant List | CSV downloads with name, email, status for all 20; row count matches screen | — | Not Run |
| ATT-07 | FR-16 | B | Event with 0 registrations | Click Export | File with header row only, or message 'No participants'; no error | — | Not Run |
| ATT-08 | FR-16 | N | Another organizer logged in | Request export of someone else's event | 403 Forbidden | — | Not Run |

### 6.6 Notifications

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| NOT-01 | FR-17 | P | Attendee registers | Complete registration | Confirmation shown on screen and email queued/sent | — | Not Run |
| NOT-02 | FR-17 | P | Pending registration | Organizer approves | Attendee receives 'Approved' notification | — | Not Run |
| NOT-03 | FR-17 | P | Pending registration | Organizer rejects with reason | Attendee receives 'Rejected' notification including the reason | — | Not Run |
| NOT-04 | FR-17 | P | Event with 5 registrants | Organizer cancels the event | All 5 registrants notified once each | — | Not Run |
| NOT-05 | FR-17 | P | Approved attendee; event in 24 hours | Reminder job runs | Reminder sent to approved attendee | — | Not Run |
| NOT-06 | FR-17 | N | Cancelled registration or cancelled event | Reminder job runs | No reminder sent | — | Not Run |
| NOT-07 | FR-17 | N | Email service unavailable | Attendee registers | Registration still succeeds; on-screen notification shown; failure logged | — | Not Run |

### 6.7 Reports

| ID | Req. | Type | Precondition | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| REP-01 | FR-18 | P | Event with Pending 3, Approved 10, Rejected 2, Cancelled 1 | Organizer opens registrations report | Counts shown exactly: 3 / 10 / 2 / 1; total 16 | — | Not Run |
| REP-02 | FR-18 | B | Event with 0 registrations | Open report | All counts 0; no error | — | Not Run |
| REP-03 | FR-19 | P | 40 approved, 30 present | Open attendance summary | Present 30, Absent 10, attendance 75% | — | Not Run |
| REP-04 | FR-19 | B | 0 approved registrations | Open attendance summary | Attendance 0%; no divide-by-zero error | — | Not Run |
| REP-05 | FR-19 | P | Admin logged in; several events | Open system-wide report | Totals for events, registrations and attendance equal sum of all events | — | Not Run |
| REP-06 | FR-18 | N | Organizer B logged in | Request report of Organizer A's event | 403 Forbidden | — | Not Run |
| REP-07 | FR-03 | N | Attendee logged in | Open any report URL | Access denied; no report data | — | Not Run |

---

## 7. Integration Tests

Integration tests verify that modules, the API layer and the MySQL database work together correctly.

| ID | Req. | Type | Modules / Interface | Input / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| IT-01 | FR-01 | P | POST /api/register -> users table | Valid new user JSON | 201; one row in users; password column holds a bcrypt hash, never plain text | — | Not Run |
| IT-02 | NFR-02 | N | POST /api/login -> auth middleware | Request protected route without / with expired token | 401 Unauthorized in both cases | — | Not Run |
| IT-03 | FR-03 | N | Auth middleware + RBAC across all routes | Call each protected route with every role | Allowed roles get 2xx; others get 403; matches permission matrix | — | Not Run |
| IT-04 | FR-06 | P | POST /api/events -> events table | Valid event JSON by approved organizer | 201; row stored with organizer_id and status Published | — | Not Run |
| IT-05 | FR-09 | N | POST /api/events -> clash check -> DB | Overlapping event at same venue | 409 Conflict; no row inserted | — | Not Run |
| IT-06 | FR-11 | P | POST /api/events/:id/register -> registrations + seat count | Attendee registers | 201; registration row; seatsRemaining reduces by 1 | — | Not Run |
| IT-07 | FR-12 | N | Registrations table UNIQUE (event_id, user_id) | Insert same pair directly into DB, bypassing API | DB rejects with unique-constraint error | — | Not Run |
| IT-08 | NFR-06 | N | Concurrent registration for last seat | Two attendees register at the same moment when 1 seat remains | Exactly one succeeds; the other gets 'Event full'; count never exceeds capacity | — | Not Run |
| IT-09 | FR-13 | P | PATCH registration status -> notification service | Organizer approves | Row status Approved; notification record created for the attendee | — | Not Run |
| IT-10 | FR-08 | P | DELETE/cancel event -> registrations -> notifications | Cancel event with 5 registrations | Event Cancelled; all 5 registrations Cancelled; 5 notifications created | — | Not Run |
| IT-11 | FR-14 | P | Cancel registration -> seat count -> list API | Attendee cancels, then fetch event details | Seats remaining increases by 1 | — | Not Run |
| IT-12 | FR-15 | P | PATCH attendance -> attendance table -> report API | Mark 3 attendees present; fetch attendance summary | Summary shows 3 present; rate computed from approved count | — | Not Run |
| IT-13 | FR-16 | P | GET /api/events/:id/participants/export | Event with 20 approved participants | CSV content type; 20 data rows; matches DB | — | Not Run |
| IT-14 | FR-17 | N | Notification service with mail failure | Mock mail server returns error | API still returns success; failure logged; on-screen notification stored | — | Not Run |
| IT-15 | FR-18 | P | Reports API aggregates registrations | Seeded data with known counts | Report numbers equal direct SQL counts | — | Not Run |
| IT-16 | FR-19 | P | Admin report API across modules | Seeded multi-event data | System totals equal sum of per-event reports | — | Not Run |
| IT-17 | FR-10 | N | GET /api/events?search= with SQL/script text | search=`' OR 1=1 --` | Parameterised query; normal empty result; no error leak | — | Not Run |

---

## 8. System Testing

### 8.1 System Test Cases

| ID | Req. | Type | Precondition | Scenario / Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|---|
| ST-01 | FR-01, FR-02, FR-04, FR-06, FR-11, FR-13, FR-15, FR-18 | P | Clean system with seeded admin; Chrome | End-to-end lifecycle: (1) organizer registers; (2) admin approves; (3) organizer creates event; (4) attendee registers; (5) organizer approves; (6) organizer marks attendance on event day; (7) organizer views report | Every step succeeds; data consistent at each step; report totals match the actions performed | — | Not Run |
| ST-02 | FR-11, FR-13, FR-14 | P | Event capacity 3; four attendees | Attendees A-C register and are approved; D registers; A cancels registration; D registers again | D rejected while full; after A cancels, D accepted; seat count always correct | — | Not Run |
| ST-03 | FR-08, FR-17 | P | Event with approved and pending registrants | Organizer cancels event; check attendee dashboards and notifications | All registrants see Cancelled status and a notification; event removed from public list | — | Not Run |
| ST-04 | FR-03, FR-05 | N | One user per role | Each role attempts every feature of the other roles through menus and by typing URLs | Only permitted functions are reachable; others denied | — | Not Run |
| ST-05 | NFR-01 | P | JMeter script; test server | 50 concurrent users: login, search, view event, register (ramp-up 30 s, 5 min) | Average response under 3 s; 90th percentile under 3 s; error rate under 1% | — | Not Run |
| ST-06 | NFR-01 | B | JMeter script | Ramp to 100 users (stress boundary) | Record where response time or errors exceed targets; system recovers after load | — | Not Run |
| ST-07 | NFR-04 | P | Chrome, Firefox, Edge (latest) | Run the core flows (login, search, register, create event) in each browser | Same functionality and layout; no console errors | — | Not Run |
| ST-08 | NFR-05 | P | Browser device emulation: 1366 px, 768 px, 375 px | Open key pages at each width | No horizontal scrolling; menus and forms usable; text readable | — | Not Run |
| ST-09 | NFR-03 | P | 3 first-time users; no training | Each completes tasks: find event, register, cancel registration | Tasks completed without help; error messages clear; average SUS-style rating of 4/5 or better | — | Not Run |
| ST-10 | NFR-02 | N | Test server | Try XSS in event title/description; try modifying IDs in URLs to access other users' data | Script is escaped and not executed; other users' data not accessible | — | Not Run |
| ST-11 | NFR-06 | P | System with data entered | Restart application and database servers; log in again | All users, events, registrations and attendance still present and unchanged | — | Not Run |
| ST-12 | NFR-06, FR-12 | N | Seeded database | Run a data-integrity check after all tests: duplicate registrations, double-booked venues, orphan rows | 0 duplicates, 0 clashes, 0 orphan records | — | Not Run |

---

## 9. User Acceptance Testing (UAT)

UAT is performed in Week 7 on the stabilised build by representative users (students/society members as Attendees and Organizers, and a team member acting as Admin) who did not develop the system. Acceptance criteria are judged from the user's point of view. The system is accepted when all High-priority UAT scenarios are accepted and no Critical or High defects remain open.

| ID | User role | Req. | Scenario | Acceptance Criteria | Actual Result | Accepted (Y/N) |
|---|---|---|---|---|---|---|
| UAT-01 | Attendee | FR-10, FR-11, FR-17, NFR-03 | Attendee finds an event by keyword and registers | Registration completed in under 3 minutes without help; confirmation is clear | — | |
| UAT-02 | Attendee | FR-14, FR-17 | Attendee cancels a registration | Cancellation is easy to find; confirmation shown; seat released | — | |
| UAT-03 | Organizer | FR-06, FR-09, NFR-03 | Organizer creates an event and tries to book an already-used venue/time | Event created easily; clash message is understandable and tells how to fix it | — | |
| UAT-04 | Organizer | FR-13, FR-15, FR-16 | Organizer approves registrations, marks attendance, exports the participant list | All three tasks completed; exported file opens in Excel with correct data | — | |
| UAT-05 | Organizer | FR-18, FR-19 | Organizer reviews registration and attendance reports | Reports are accurate and useful for event follow-up | — | |
| UAT-06 | Admin | FR-04, FR-05, FR-19 | Admin approves an organizer, deactivates a user, reads system-wide report | Tasks completed; results visible immediately; report matches real data | — | |
| UAT-07 | Any user | NFR-05, NFR-04 | User works on phone and on laptop browser | Pages are usable on both with no layout problems | — | |

### 9.1 UAT Sign-off

| Name | Role | Decision (Accepted / Accepted with conditions / Rejected) | Signature | Date |
|---|---|---|---|---|
| Attendee representative | | | | |
| Organizer representative | | | | |
| Dr. Khursheed Ali | Course Instructor | | | |

---

## 10. Requirements-to-Test Traceability Matrix

The matrix is generated from the Req. column of the test cases above, so every case is linked to its requirements. Unit = UT, Integration = IT, Functional = module cases (AUTH, EVT, SRCH, REG, ATT, NOT, REP), System = ST, Acceptance = UAT.

| Req. ID | Requirement | Unit | Integration | Functional | System | UAT | Total |
|---|---|---|---|---|---|---|---|
| FR-01 | User registration with validated name, email and password | UT-01, UT-02, UT-03 | IT-01 | AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09 | ST-01 | — | 14 |
| FR-02 | Login with credentials; account locked after 5 consecutive failed attempts (15 min) | — | — | AUTH-10, AUTH-11, AUTH-12, AUTH-13, AUTH-14 | ST-01 | — | 6 |
| FR-03 | Role-based access control (Admin, Organizer, Attendee) | UT-19, UT-20 | IT-03 | AUTH-15, AUTH-16, AUTH-17, REP-07 | ST-04 | — | 8 |
| FR-04 | Admin approves organizer accounts; unapproved organizers cannot create events | — | — | AUTH-18, AUTH-19, AUTH-20 | ST-01 | UAT-06 | 5 |
| FR-05 | Admin manages users (view, deactivate) | — | — | AUTH-21 | ST-04 | UAT-06 | 3 |
| FR-06 | Organizer creates events with validated fields | UT-04, UT-05, UT-06, UT-07 | IT-04 | EVT-01, EVT-02, EVT-03, EVT-04, EVT-05, EVT-06, EVT-07, EVT-08, EVT-09, EVT-10, EVT-11, EVT-12, EVT-13, EVT-14 | ST-01 | UAT-03 | 21 |
| FR-07 | Organizer edits own events; capacity cannot go below registered count | — | — | EVT-21, EVT-22, EVT-23, EVT-24 | — | — | 4 |
| FR-08 | Organizer cancels own events; registrants are updated | — | IT-10 | EVT-25, EVT-26, EVT-27 | ST-03 | — | 5 |
| FR-09 | Venue/time clash detection when creating or editing events | UT-08, UT-09, UT-10, UT-11 | IT-05 | EVT-15, EVT-16, EVT-17, EVT-18, EVT-19, EVT-20 | — | UAT-03 | 12 |
| FR-10 | Browse, search and filter events by keyword, date, category and venue | — | IT-17 | SRCH-01, SRCH-02, SRCH-03, SRCH-04, SRCH-05, SRCH-06, SRCH-07, SRCH-08, SRCH-09, SRCH-10 | — | UAT-01 | 12 |
| FR-11 | Online registration for an event within its seat limit | UT-12, UT-13, UT-14 | IT-06 | REG-01, REG-03, REG-04, REG-05, REG-06, REG-07 | ST-01, ST-02 | UAT-01 | 13 |
| FR-12 | Duplicate registration prevention | UT-15, UT-16 | IT-07 | REG-02, REG-08 | ST-12 | — | 6 |
| FR-13 | Organizer approves or rejects registrations | — | IT-09 | REG-09, REG-10, REG-11 | ST-01, ST-02 | UAT-04 | 7 |
| FR-14 | Attendee cancels own registration (seat is released) | UT-17 | IT-11 | REG-12, REG-13 | ST-02 | UAT-02 | 6 |
| FR-15 | Organizer marks attendance of approved attendees | — | IT-12 | ATT-01, ATT-02, ATT-03, ATT-04, ATT-05 | ST-01 | UAT-04 | 8 |
| FR-16 | Participant list export (CSV) | — | IT-13 | ATT-06, ATT-07, ATT-08 | — | UAT-04 | 5 |
| FR-17 | Confirmation, status-change, cancellation notifications and reminders | — | IT-14 | NOT-01, NOT-02, NOT-03, NOT-04, NOT-05, NOT-06, NOT-07 | ST-03 | UAT-01, UAT-02 | 11 |
| FR-18 | Organizer report: registrations per event by status | — | IT-15 | REP-01, REP-02, REP-06 | ST-01 | UAT-05 | 6 |
| FR-19 | Attendance summary and admin system-wide reports | UT-18 | IT-16 | REP-03, REP-04, REP-05 | — | UAT-05, UAT-06 | 7 |
| NFR-01 | Performance: main pages respond in under 3 s with 50 concurrent users, errors under 1% | — | — | — | ST-05, ST-06 | — | 2 |
| NFR-02 | Security: hashed passwords, protection against SQL injection/XSS, session invalidation on logout | UT-21 | IT-02 | AUTH-22, AUTH-23 | ST-10 | — | 5 |
| NFR-03 | Usability: a new user completes core tasks without training | — | — | — | ST-09 | UAT-01, UAT-03 | 3 |
| NFR-04 | Compatibility: Chrome, Firefox and Edge (latest versions) | — | — | — | ST-07 | UAT-07 | 2 |
| NFR-05 | Responsive layout for desktop, tablet and mobile screen sizes | — | — | — | ST-08 | UAT-07 | 2 |
| NFR-06 | Reliability and data integrity: no lost or duplicated records, data persists after restart | — | IT-08 | — | ST-11, ST-12 | — | 3 |

---

## 11. Test Case Summary and Execution Record

All 25 requirements are covered by at least one test case (100% requirement coverage). The execution columns are filled in during Weeks 6 and 7.

| Level | Planned | Executed | Passed | Failed | Blocked | Pass rate |
|---|---|---|---|---|---|---|
| Unit | 21 | | | | | |
| Integration | 17 | | | | | |
| Functional | 95 | | | | | |
| System | 12 | | | | | |
| User acceptance | 7 | | | | | |
| **Total** | **152** | | | | | |

---

## 12. Approval

| Name | Role | Signature | Date |
|---|---|---|---|
| Abdul Hameed | Team Lead | | |
| Fakhar Abass | Team Member | | |
| Zuhaib Ahmed | Team Member | | |
| Dr. Khursheed Ali | Course Instructor | | |
