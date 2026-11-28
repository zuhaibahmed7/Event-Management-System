## Summary
<!-- Describe the change and link the requirement ID (e.g., FR-01, NFR-02) or defect ID. -->

- Related Requirement(s):
- Related Issue / Defect ID:

## Code Review Checklist (SQA Plan Section 4.3)
- [ ] C1: Code implements the requirement fully and correctly
- [ ] C2: Naming, formatting, and layered structure conventions followed (`npm run lint` passes with 0 errors)
- [ ] C3: Logic is simple, with no duplicated code, unused variables, or dead code
- [ ] C4: Input is validated on the server and SQL queries are parameterized
- [ ] C5: Errors are handled and returned with proper HTTP status codes (no stack traces exposed)
- [ ] C6: Boundary cases handled (seat limit reached, empty search, past dates, cancelled events)
- [ ] C7: Role and permission checks applied on every protected route
- [ ] C8: No hard-coded secrets, credentials, or configuration values
- [ ] C9: Unit and/or integration tests included or updated, and all pass (`npm run test:coverage`)
- [ ] C10: Code commented where needed (explaining why, JSDoc on public functions), and commit messages follow `type: summary`
