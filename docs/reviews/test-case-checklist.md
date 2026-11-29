# Test-Case Review Checklist (SQA Plan 4.4)

| # | Check | Status | Notes |
|---|-------|--------|-------|
| T1 | Each test case maps to a case ID (UT-01..21, IT-01..17, etc.) |  |  |
| T2 | Test name includes the case ID (e.g., `it('UT-12: canRegister boundary (5,4)')`) |  |  |
| T3 | Input values match the plan exactly |  |  |
| T4 | Expected output matches SRS / Deliverable 5 specification |  |  |
| T5 | Test is not weakened to make it pass |  |  |
| T6 | Flaky tests are identified and documented |  |  |
| T7 | Test data is seeded from `database/seed.sql` into `ems_test` DB |  |  |
| T8 | Integration tests use `ems_test` database, not development data |  |  |
| T9 | API tests use proper role tokens (auth tokens) |  |  |
| T10 | Selenium tests use stable `data-testid` selectors (if existing) |  |  |
| T11 | Performance tests have `.jmx` scripts saved under `tests/performance/` |  |  |
| T12 | Manual-only cases marked `Manual - pending` with checklist in `docs/uat/` |  |  |
