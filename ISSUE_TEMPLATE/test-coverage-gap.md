# Test Coverage Gap Analysis

## Summary
The test plan (Deliverable 5) specifies comprehensive test coverage across multiple levels, but several requirements have limited or no test coverage in the current codebase.

### High-Priority Gaps

| Req ID | Requirement | Current Coverage | Gap Description |
|--------|-------------|------------------|-----------------|
| FR-02 | Login with account lock after 5 failed attempts | UT: 2 cases | No integration test for lockout behavior after 5 failures |
| FR-09 | Venue/time clash detection | UT: 4 cases, IT: 1 case | No system test for clash detection in end-to-end flow |
| FR-12 | Duplicate registration prevention | UT: 2 cases, IT: 1 case | No test for concurrent duplicate registration attempts |
| NFR-02 | Security: SQL injection/XSS protection | UT: 1 case, IT: 1 case | No test for XSS in event titles/descriptions across all fields |
| ST-05 | Performance: 50 concurrent users under 3s | Not run | JMeter load test not yet executed in CI |

### Medium-Priority Gaps

| Req ID | Requirement | Current Coverage | Gap Description |
|--------|-------------|------------------|-----------------|
| FR-17 | Notifications (confirmation, status change, cancellation, reminders) | Functional: 7 cases | No system test verifying actual notification delivery |
| FR-16 | Participant list export (CSV) | Functional: 3 cases | No integration test for CSV export endpoint |
| FR-18 | Organizer report: registrations per event by status | Functional: 3 cases | No system test for report accuracy |
| NFR-05 | Responsive layout (desktop, tablet, mobile) | Not run | No visual regression test across screen sizes |
| UAT-01 to UAT-07 | User acceptance testing | Not run | UAT not yet performed on stabilized build |

### Recommended Actions

1. **Add integration tests** for FR-02 account lockout behavior (5 failed logins → 15-min lock)
2. **Add system test** for ST-05 performance benchmark with JMeter
3. **Add XSS test** for event title/description fields across all inputs
4. **Implement CSV export endpoint test** for FR-16
5. **Schedule UAT** in Week 7 with representative users
6. **Add boundary-value tests** for all equivalence partitions in UT suite

### Impact
- Low test coverage for security-critical paths (FR-02, FR-09, NFR-02)
- Performance claims (NFR-01) unverified without load testing
- User experience guarantees (NFR-05, UAT) unvalidated
- Duplicate registration edge cases insufficiently tested

### Next Steps
- [ ] Prioritize gaps by risk and effort
- [ ] Create implementation tasks for each gap
- [ ] Integrate new tests into CI pipeline
- [ ] Document test results and coverage metrics