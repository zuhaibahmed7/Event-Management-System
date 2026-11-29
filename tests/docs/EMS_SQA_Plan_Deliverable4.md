# SUKKUR IBA UNIVERSITY

## Software Quality Assurance Plan
### Event Management System (EMS)
**Software Quality Engineering Project**
**Deliverable 4: Software Quality Assurance Plan**

| Sr. No. | Name | Registration No. | Role |
|---|---|---|---|
| 1 | Abdul Hameed | 053-24-0039 | Team Lead |
| 2 | Fakhar Abass | 053-24-0014 | Team Member |
| 3 | Zuhaib Ahmed | 053-24-0012 | Team Member |

| Item | Detail |
|---|---|
| Course | Software Quality Engineering |
| Semester / Section | 5 / A |
| Submission Type | Deliverable 4 – Software Quality Assurance Plan |
| Submitted To | Dr. Khursheed Ali |
| Submission Date | November 2026 |

---

## 1. Introduction

### 1.1 Purpose
This Software Quality Assurance (SQA) Plan defines how quality will be planned, built in, verified and measured for the Event Management System. It follows the structure recommended by IEEE 730 (Software Quality Assurance Processes) and is scaled to a three-member academic project.

### 1.2 Scope
The plan covers all in-scope modules of the EMS defined in the project proposal: user registration, login and role-based access (Admin, Organizer, Attendee); event creation, editing, cancellation and venue/time clash checking; search, browsing and online registration with seat limits; registration approval, attendance marking and notifications; and reports. Real payment gateways, native mobile apps and large-scale production deployment are out of scope.

### 1.3 Reference Documents
- EMS Project Proposal (Deliverable 1)
- Software Requirements Specification (SRS) and Test Plan / Test Cases (earlier deliverables)
- IEEE 730 (SQA), IEEE 829 / ISO/IEC/IEEE 29119 (test documentation), ISO/IEC/IEEE 29148 (requirements), ISO/IEC 25010 (product quality model)

### 1.4 Definitions

| Term | Meaning |
|---|---|
| SQA | Software Quality Assurance – process-focused activities that prevent defects |
| QC | Quality Control – product-focused activities that detect defects (testing) |
| RTM | Requirements Traceability Matrix |
| Defect | Any deviation of the system from its specified requirement |

---

## 2. Quality Objectives and Quality Attributes

### 2.1 Quality Objectives

| ID | Objective | Measurable Target | Verified By |
|---|---|---|---|
| QO-1 | Functional correctness | At least 90% of planned test cases pass; 100% of high-priority test cases executed | Test execution report |
| QO-2 | No critical defects at release | 0 open Critical and 0 open High defects at release | Defect log |
| QO-3 | Requirement coverage | 100% of requirements mapped to at least one test case in the RTM | Traceability matrix |
| QO-4 | Code quality | 0 ESLint errors; SonarQube quality gate passed; no open blocker/critical issues | ESLint and SonarQube reports |
| QO-5 | Unit test coverage | At least 70% statement coverage on backend business logic (registration, clash detection, seat limits) | Jest coverage report |
| QO-6 | Performance | Main pages respond in under 3 seconds with 50 concurrent users; error rate under 1% | JMeter report |
| QO-7 | Data integrity | 0 duplicate registrations and 0 double-booked venues in test data | Integration and system tests |
| QO-8 | Process compliance | All deliverables reviewed before submission; all code merged through reviewed pull requests | Review records, GitHub history |

### 2.2 Quality Attributes (ISO/IEC 25010)

| Attribute | Relevance to EMS | How It Is Assured |
|---|---|---|
| Functional suitability | Core event lifecycle must work correctly and completely | Requirement reviews, functional and system tests, RTM |
| Reliability | Registrations and attendance must never be lost or duplicated | Validation rules, database constraints, regression testing |
| Security | Role-based access, protection of participant data | Authentication tests, input validation, password hashing, SQL-injection and access-control tests |
| Usability | Students, staff and guests must use the system with little training | Usability testing with a short task checklist, consistent UI, clear error messages |
| Performance efficiency | Registration rush before popular events | JMeter load tests on search and registration |
| Maintainability | Three developers share the code; documentation must stay usable | Coding conventions, modular structure, code reviews, static analysis |
| Compatibility and portability | Used on different devices and browsers | Responsive layout; testing on Chrome, Firefox and Edge, and on mobile screen sizes |

---

## 3. Quality Standards and Coding Conventions

### 3.1 Process and Documentation Standards

| Area | Standard / Practice |
|---|---|
| SQA planning | IEEE 730 structure for this plan |
| Requirements | ISO/IEC/IEEE 29148 – each requirement uniquely numbered (FR-01, NFR-01), atomic, unambiguous and testable |
| Test documentation | IEEE 829 / ISO 29119 style – test plan, test cases, test execution log, defect report, summary report |
| Product quality | ISO/IEC 25010 quality model |
| Diagrams | UML notation using draw.io |

### 3.2 Coding Conventions (JavaScript / Node.js)
- **Style enforcement:** ESLint with a shared configuration committed to the repository (recommended rules plus a consistent style guide such as Airbnb or Standard). Code with lint errors must not be merged.
- **Naming:** camelCase for variables and functions, PascalCase for classes, UPPER_SNAKE_CASE for constants, kebab-case for file names (for example `event-controller.js`).
- **Structure:** layered backend (routes, controllers, services, data access); no business logic inside route definitions; one responsibility per function.
- **Size and complexity:** functions ideally under 40 lines; cyclomatic complexity of 10 or less; avoid deep nesting.
- **Language features:** use `const`/`let` (no `var`), strict equality (`===`), async/await with try/catch for asynchronous code.
- **Comments:** explain why, not what; every public function has a short description of purpose, parameters and return value.
- **Error handling:** centralized Express error-handling middleware; consistent JSON error format with proper HTTP status codes; no stack traces shown to users.
- **Security:** parameterized SQL queries only; passwords hashed (bcrypt); input validated on server and client; secrets stored in environment variables and never committed.

### 3.3 Database Conventions (MySQL)
- Table and column names in lower snake_case; tables in plural form (`events`, `registrations`).
- Primary keys named `id`; foreign keys named `<table>_id`.
- Constraints enforce data rules: a UNIQUE constraint on `(event_id, user_id)` to prevent duplicate registrations; NOT NULL on mandatory fields; foreign keys with defined delete behaviour.

### 3.4 Front-End Conventions (HTML/CSS/JavaScript)
- Semantic HTML5 elements; labels for all form fields; alt text for images.
- CSS class names in kebab-case; no inline styles for layout; responsive design using relative units and media queries.
- Consistent messages and layout across pages.

### 3.5 Version Control and Configuration Management
- **Branching:** `main` (stable, always demonstrable), `develop` (integration), and short-lived `feature/<module>-<description>` branches.
- **Commits:** small, frequent, with meaningful messages in the form `type: summary` (for example `feat: add venue clash check`, `fix: prevent duplicate registration`).
- **Pull requests:** every merge into `develop` needs at least one review by a member other than the author, and passing lint and unit tests.
- **Baselines:** tags created after each major phase (for example `v0.1-requirements`, `v1.0-release`).
- **Document naming:** `EMS_<DocumentName>_v<version>` with a version history table in each document.

---

## 4. Review Checklists

Reviews are the main preventive activity of this plan. Each work product is reviewed by someone other than its author, with findings logged in the defect log (type: review finding). Answer each item Yes / No / N/A; every "No" must become a logged action.

### 4.1 Requirements Review Checklist (SRS)

| No. | Check Item | Y / N / NA |
|---|---|---|
| R1 | Is every requirement uniquely identified and traceable to a project objective? | |
| R2 | Is each requirement clear, unambiguous and written in a single sentence using "shall"? | |
| R3 | Is each requirement testable, with measurable acceptance criteria (for example "within 3 seconds")? | |
| R4 | Are the requirements complete for all roles (Admin, Organizer, Attendee)? | |
| R5 | Are business rules explicit (seat limits, duplicate registration, venue/time clash, cancellation rules)? | |
| R6 | Are requirements free of conflicts and duplication? | |
| R7 | Are non-functional requirements stated (performance, security, usability, compatibility)? | |
| R8 | Are error and exception situations defined (full event, invalid input, unauthorized access)? | |
| R9 | Are in-scope and out-of-scope items consistent with the proposal? | |
| R10 | Are requirements prioritized and feasible within the schedule and technology stack? | |

### 4.2 Design Review Checklist

| No. | Check Item | Y / N / NA |
|---|---|---|
| D1 | Does the design cover every requirement in the SRS (design-to-requirement traceability)? | |
| D2 | Is the architecture layered and are module responsibilities and interfaces clear? | |
| D3 | Does the database schema have proper keys, constraints and normalization? | |
| D4 | Do constraints enforce the business rules (unique registration, valid seat counts, venue clash)? | |
| D5 | Is access control by role defined for every page and API endpoint? | |
| D6 | Are API endpoints, request/response formats and error codes documented? | |
| D7 | Are UI wireframes consistent, usable and responsive? | |
| D8 | Are security concerns addressed (authentication, session handling, input validation, data protection)? | |
| D9 | Is the design testable (modules can be tested independently, test data can be set up)? | |
| D10 | Are notifications, reports and error handling designed, not left implicit? | |

### 4.3 Code Review Checklist

| No. | Check Item | Y / N / NA |
|---|---|---|
| C1 | Does the code implement the requirement fully and correctly? | |
| C2 | Does it follow the naming, formatting and structure conventions (ESLint passes)? | |
| C3 | Is the logic simple, with no duplicated code and no unused variables or dead code? | |
| C4 | Is input validated on the server, and are SQL queries parameterized? | |
| C5 | Are errors handled and returned with proper status codes and messages? | |
| C6 | Are boundary cases handled (seat limit reached, empty search, past dates, cancelled event)? | |
| C7 | Are role and permission checks applied on every protected route? | |
| C8 | Are there no hard-coded secrets, credentials or configuration values? | |
| C9 | Are unit tests included or updated, and do they pass? | |
| C10 | Is the code commented where needed, and are commit messages meaningful? | |

### 4.4 Test Case Review Checklist

| No. | Check Item | Y / N / NA |
|---|---|---|
| T1 | Is every test case linked to at least one requirement in the RTM? | |
| T2 | Does each test case have an ID, preconditions, steps, test data and expected result? | |
| T3 | Are positive, negative and boundary scenarios included? | |
| T4 | Are test cases independent, repeatable and unambiguous? | |

### 4.5 Review Process
1. The author marks the work product ready for review (pull request or document draft).
2. One reviewer (different from the author) inspects it using the matching checklist.
3. Findings are recorded in the defect log with severity.
4. The author fixes the findings; the reviewer verifies the fixes.
5. The Team Lead approves the baseline. Review records are kept as quality evidence.

---

## 5. Risk Identification and Mitigation Plan

### 5.1 Risk Rating Method
Probability (P) and Impact (I) are each rated 1 (low) to 3 (high). Exposure = P × I. Exposure of 6 or 9 is high and monitored weekly; 3 or 4 is medium; 1 or 2 is low.

### 5.2 Risk Register

| ID | Risk | P | I | Exposure | Mitigation | Contingency | Owner |
|---|---|---|---|---|---|---|---|
| R-01 | Requirements are incomplete or change late in the project | 2 | 3 | 6 (High) | Formal SRS review, requirement sign-off, change control through the Team Lead | Re-prioritize; drop low-priority features | Abdul Hameed |
| R-02 | Schedule slips because the plan is short and members have other courses | 3 | 3 | 9 (High) | Weekly progress check, small tasks, work started early, priority-based scope (must/should/could) | Reduce scope to must-have features; extend test time on critical modules | Abdul Hameed |
| R-03 | Venue/time clash or seat-limit logic is faulty, causing double bookings | 2 | 3 | 6 (High) | Design the rules early, DB constraints, thorough unit and boundary tests | Hot-fix and regression test; add extra validation | Fakhar Abass |
| R-04 | Insufficient testing time, since testing is compressed into the final weeks | 3 | 3 | 9 (High) | Write test cases during requirements and design phases; run unit tests continuously during development | Risk-based testing: test highest-risk modules first | Zuhaib Ahmed |
| R-05 | Integration problems between modules developed by different members | 2 | 2 | 4 (Medium) | Agreed API contracts, early integration builds, shared develop branch with CI-style checks | Joint debugging sessions | Abdul Hameed |
| R-06 | Security weaknesses (broken access control, SQL injection, weak passwords) | 2 | 3 | 6 (High) | Parameterized queries, bcrypt hashing, role checks, security test cases, SonarQube analysis | Patch and re-test; restrict affected function | Abdul Hameed |
| R-07 | Flaky or hard-to-maintain Selenium automation scripts | 2 | 2 | 4 (Medium) | Stable element IDs, page-object pattern, automate only stable and critical flows | Fall back to manual execution of those cases | Zuhaib Ahmed |
| R-08 | Poor performance under many concurrent registrations | 2 | 2 | 4 (Medium) | Database indexes, efficient queries, early JMeter baseline | Query tuning; reduce page payload | Fakhar Abass |
| R-09 | Loss of code or documents, or merge conflicts | 1 | 3 | 3 (Medium) | GitHub for all work, frequent commits, feature branches, backups of documents | Restore from repository history | All members |
| R-10 | Tool learning curve (Jest, Selenium, JMeter, SonarQube) | 2 | 2 | 4 (Medium) | Allocate early learning time, share examples, pair up on first scripts | Use Postman and manual testing where a tool blocks progress | Zuhaib Ahmed |
| R-11 | Team member unavailable (illness, exams) | 1 | 3 | 3 (Medium) | Cross-training; every module reviewed by a second member so knowledge is shared | Redistribute tasks | Abdul Hameed |
| R-12 | Unrealistic or unclear test data and environment differences | 2 | 2 | 4 (Medium) | Seed scripts for test data, documented setup steps, same Node/MySQL versions for all | Rebuild database from seed script | Fakhar Abass |

### 5.3 Risk Monitoring
The Team Lead reviews the register at each weekly meeting, updates probability and impact, and records new risks. Any risk reaching exposure 9 or becoming an actual problem is raised with the instructor if it threatens a deliverable date.

---

## 6. Testing Strategy, Responsibilities and Schedule

### 6.1 Test Approach
Testing is risk-based and starts early: test cases are written from requirements before coding, developers run unit tests on their own modules, and independent testing is performed by a member who did not write the module. Both manual and automated techniques are used. Black-box techniques (equivalence partitioning, boundary value analysis, decision tables for registration rules) are used for test design, supported by white-box unit tests for core logic.

### 6.2 Test Levels and Types

| Level / Type | Scope | Technique and Tool | Done By |
|---|---|---|---|
| Static testing | SRS, design, code, test cases | Checklist reviews; ESLint; SonarQube | Reviewer other than author |
| Unit testing | Services and functions (clash detection, seat limit, duplicate check, validation) | Jest | Module developer |
| API / integration testing | Endpoints, module-to-module and database interactions | Postman collections, Jest with supertest | Fakhar Abass, Abdul Hameed |
| System / functional testing | End-to-end event lifecycle: create, publish, register, approve, attend, report | Manual test cases; Selenium WebDriver for critical flows | Zuhaib Ahmed with all members |
| Usability testing | Navigation, form clarity, error messages, responsiveness | Task-based checklist with 3 to 5 outside users, browser device emulation | All members |
| Security testing (basic) | Authentication, authorization by role, input validation, SQL injection attempts | Manual tests, Postman, SonarQube | Abdul Hameed |
| Performance testing (basic) | Search, login, registration under load | Apache JMeter (50 concurrent users) | Fakhar Abass |
| Compatibility testing | Chrome, Firefox, Edge; desktop and mobile screen sizes | Manual / Selenium | Zuhaib Ahmed |
| Regression testing | Re-run of automated and high-priority manual tests after each fix | Jest, Selenium suite | Zuhaib Ahmed |

### 6.3 Entry and Exit Criteria

| Phase | Entry Criteria | Exit Criteria |
|---|---|---|
| Unit testing | Module code complete and lint-clean | Tests pass; coverage target met for the module |
| Integration testing | Modules unit-tested and merged into develop | All integration test cases executed; no open Critical defects |
| System testing | Integrated build deployed to the test environment; test cases reviewed | At least 90% of test cases passed; all high-priority cases executed |
| Release | All planned tests executed; fixes retested | 0 open Critical and High defects; RTM complete; quality report written |

Testing is suspended if the build cannot be started or a blocking defect prevents more than 30% of test cases from running, and resumes once a fixed build is delivered.

### 6.4 Defect Management
Defects are logged in GitHub Issues (or Trello) using a standard template: ID, title, module, steps to reproduce, expected and actual result, severity, priority, reporter, assignee, status and screenshots.

| Severity | Definition | Example | Target Fix Time |
|---|---|---|---|
| Critical | System crash, data loss, security breach, or core function unusable | Login fails for all users; duplicate registrations allowed | Before next test cycle |
| High | Major function not working with no workaround | Cannot cancel event; wrong seat count | Within the current phase |
| Medium | Function works partly or with a workaround | Filter returns incomplete results | Before release |
| Low | Cosmetic or minor usability issue | Misaligned button, spelling error | If time permits |

**Defect life cycle:** New > Assigned > In Progress > Fixed > Retest > Closed (or Reopened if retest fails; Rejected or Deferred with justification).

### 6.5 Quality Metrics
The following metrics are collected and reported in the final quality report:
- Test case pass rate = passed ÷ executed × 100 (target 90% or more)
- Requirements coverage = requirements with test cases ÷ total requirements × 100 (target 100%)
- Defect density = defects found ÷ size (per module or per KLOC)
- Defects by severity, module and detection phase (review, unit, system)
- Defect removal efficiency = defects found before release ÷ (defects found before release + after release) × 100
- Unit test statement coverage (target 70% or more on business logic)
- Static analysis issues (ESLint errors, SonarQube bugs, vulnerabilities and code smells)
- Performance results: average and 90th percentile response time, error rate
- Test execution progress: planned vs. executed vs. passed vs. blocked

### 6.6 Test Environment and Data
- **Environment:** local development machines running the same versions of Node.js and MySQL; a shared test database created from a seed script; browsers Chrome, Firefox and Edge.
- **Test data:** seeded users for each role, events with different capacities (including capacity 1 to test seat limits), past, current and future dates, and venues for clash testing.
- **Tools:** Jest, Postman, Selenium WebDriver, Apache JMeter, ESLint, SonarQube Community Edition, Git/GitHub, GitHub Issues or Trello, Visual Studio Code.

### 6.7 Responsibilities
While all three members share development and testing, the SQA roles below make ownership clear. R = Responsible, A = Accountable (approves), C = Consulted, I = Informed.

| Activity | Abdul Hameed (Team Lead) | Fakhar Abass | Zuhaib Ahmed |
|---|---|---|---|
| SQA plan and quality objectives | A / R | C | C |
| SRS and requirements review | A / R | C | C |
| Test plan and test strategy | A / R | C | R |
| Test case design and RTM | C | R (registration and event cases) | A / R |
| Unit testing of own modules | R (users and authentication) | R (events, registration) | R (search, attendance, notifications, reports) |
| API testing (Postman) | C | A / R | C |
| Selenium automation | I | C | A / R |
| Performance testing (JMeter) | C | A / R | C |
| Security and static analysis (SonarQube, ESLint) | A / R | C | R |
| Code and design reviews | A (approval) | R | R |
| Defect tracking and metrics | C | C | A / R |
| Configuration management (GitHub) | A / R | R | R |
| Final quality report | A / R | C | R (metrics) |

**Independence rule:** no member is the sole tester of their own module; every module is verified by at least one other member.

### 6.8 Testing and SQA Schedule
The schedule follows the 8-week phase plan in the project proposal and may be adjusted to the instructor's deadlines.

| Week | Phase | SQA / Testing Activities | Output | Lead |
|---|---|---|---|---|
| 1 | Planning | Define quality goals; set up GitHub, issue tracker, lint configuration | Proposal; repository | Abdul Hameed |
| 2 | Requirements | Requirements review using checklist 4.1; start RTM | Reviewed SRS | Abdul Hameed |
| 3 | Test planning and design | Test plan, strategy, test cases, test case review (4.4); finalize this SQA plan | Test plan, test cases, RTM | Zuhaib Ahmed |
| 4 | System design | Design review using checklist 4.2; prepare test data and seed scripts | Reviewed design document | Fakhar Abass |
| 5 | Implementation | Code reviews (4.3); ESLint on every commit; unit tests alongside coding; API tests as endpoints appear | Working system; unit test results | All members |
| 6 | Testing | Integration, system, usability, security, compatibility, Selenium and JMeter tests; defect logging | Test execution report; defect log | Zuhaib Ahmed |
| 7 | Defect fixing and re-testing | Fix defects, retest, full regression, SonarQube quality gate, collect metrics | Stable release candidate | All members |
| 8 | Final submission | Release checklist, final quality report, presentation and demo | Final report, quality report, demo | Abdul Hameed |

### 6.9 Release Checklist
- All Critical and High defects closed; remaining Medium/Low defects documented with justification.
- Test pass rate at least 90% and all high-priority tests passed.
- RTM complete and every requirement traced to executed tests.
- ESLint reports no errors; SonarQube quality gate passed.
- Regression suite executed on the final build.
- Final SRS, design, test documents, defect log and quality report are updated and consistent.

---

## 7. SQA Records, Audits and Plan Maintenance
- **Records kept:** review records, test plan and cases, execution logs, defect log, metric reports, meeting notes and GitHub history.
- **Process audits:** the Team Lead checks at the end of Weeks 3, 5 and 7 that reviews, naming, branching and testing steps were actually followed, and records any non-conformance with a corrective action.
- **Plan changes:** this plan is a controlled document. Changes are proposed by any member, approved by the Team Lead, and recorded in the version history below.

| Version | Date | Description | Author |
|---|---|---|---|
| 1.0 | November 2026 | Initial SQA plan | Project group |

---

## 8. Approval

| Name | Role | Signature | Date |
|---|---|---|---|
| Abdul Hameed | Team Lead | | |
| Fakhar Abass | Team Member | | |
| Zuhaib Ahmed | Team Member | | |
| Dr. Khursheed Ali | Course Instructor | | |
