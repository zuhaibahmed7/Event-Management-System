# Missing Feature Test Coverage

## Overview
Several features described in the project proposal and test plan lack corresponding test cases. These gaps should be addressed to achieve 100% requirement coverage as specified in the SQA Plan.

### Authentication & Authorization

| Feature | Test Plan Reference | Status |
|---------|--------------------|--------|
| Account lockout after 5 failed login attempts with 15-min cooldown | FR-02, AUTH-14, AUTH-15 | ❌ No test for lockout reset after 15 min |
| Admin approval flow for organizers | FR-04, AUTH-18, AUTH-19 | ❌ No test for organizer creating event immediately after approval |
| Session invalidation on logout | NFR-02, AUTH-23 | ❌ No test for reused token after logout |

### Event Management

| Feature | Test Plan Reference | Status |
|---------|--------------------|--------|
| Event cancellation registrant update | FR-08, EVT-25, EVT-26 | ❌ No test for registrant state after event cancellation |
| Venue clash with back-to-back slots | FR-09, UT-09, UT-10 | ❌ Test exists but no integration test |
| Capacity boundary: cannot reduce below registered count | FR-07, EVT-23, EVT-24 | ❌ No test for edge case at exact capacity |

### Registration & Approval

| Feature | Test Plan Reference | Status |
|---------|--------------------|--------|
| Duplicate prevention for Cancelled registrations | FR-12, UT-16, REG-08 | ❌ No test for re-registering after cancellation |
| Registration deadline enforcement | FR-11, REG-05, REG-07 | ❌ No test for expired deadline after event starts |
| Attendance marking before event starts | FR-15, ATT-04 | ❌ No test for blocking attendance before event |

### Reports & Exports

| Feature | Test Plan Reference | Status |
|---------|--------------------|--------|
| System-wide admin attendance summary | FR-19, REP-05 | ❌ No integration test for cross-event aggregation |
| Participant list CSV format validation | FR-16, ATT-06 | ❌ No test for CSV column order and headers |
| Report data integrity after data changes | FR-18, REP-01 | ❌ No test for report accuracy after registrations modified |

### Performance & Usability

| Feature | Test Plan Reference | Status |
|---------|--------------------|--------|
| 50-user performance under 3 seconds | NFR-01, ST-05 | ❌ JMeter test not in repository |
| Responsive layout breakpoints | NFR-05, ST-08 | ❌ No visual regression tests |
| Cross-browser compatibility | NFR-04, ST-07 | ❌ Manual testing only, no automated matrix |

### Recommended Test Additions

1. **Authentication tests**:
   - `UT-22`: Test password hash never stored in plaintext
   - `IT-18`: Test session invalidation after logout
   - `IT-19`: Test account lockout reset after 15 minutes

2. **Event management tests**:
   - `IT-20`: Test event cancellation cascades to all registrants
   - `IT-21`: Test venue clash detection with back-to-back slots
   - `UT-23`: Test capacity reduction at exact registered count boundary

3. **Registration tests**:
   - `IT-22`: Test duplicate registration prevention edge cases
   - `IT-23`: Test registration deadline enforcement
   - `UT-24`: Test attendance marking before event start rejection

4. **Report/export tests**:
   - `IT-24`: Test CSV export column headers and data format
   - `IT-25`: Test admin report aggregation accuracy
   - `UT-25`: Test report data changes after registration modifications

5. **Performance/usability tests** (marked for future addition):
   - JMeter load test script
   - Visual regression test suite
   - Cross-browser automated matrix

### Implementation Priority

**High**: Authentication security tests, account lockout, session invalidation
**Medium**: Event cancellation, venue clash, capacity boundary, registration edge cases
**Low**: Report exports, performance benchmarks, UAT scenarios

### Integration with CI/CD

All new tests should be:
- Added to `tests/unit/` or `tests/integration/` directories
- Include appropriate `beforeEach`/`beforeAll` hooks for state reset
- Follow existing test patterns (describe/test/expect)
- Run as part of `npm test` or `npm run test:unit`/`npm run test:integration`
- Include clear failure messages for CI reporting