# Risk Register (SQA Plan 5.2)

| ID | Risk | Description | Likelihood | Impact | Detection | Status / Last Reviewed | Mitigation |
|----|------|-------------|------------|--------|-----------|------------------------|------------|
| R1 | Password rule conflict | Plan requires 8-64 with letter/digit; SRS has no explicit check. Tests may fail or behave unexpectedly. | Medium | Medium | Unit / Integration | Open | Implement plan password validation; mark conflicting tests `Adjusted per SRS` |
| R2 | Venue capacity upper bound | Plan says 1-500; SRS only checks `capacity > 0`. Tests enforcing max 500 will fail. | Low | Low | Unit | Open | Do not enforce max 500; adjust tests per SRS |
| R3 | Event status on creation | Plan expects Published default; SRS defaults to DRAFT. Tests assuming Published will fail. | High | High | Unit / Integration | Open | Adjust tests: events start as DRAFT per SRS |
| R4 | Registration closing check | Plan says event start; SRS has both deadline AND event start checks. Tests assuming "event start only" incomplete. | Medium | Medium | Integration | Open | Tests should check both deadline AND event start |
| R5 | Duplicate registration rule | Plan says UNIQUE(event_id, user_id); SRS uses UNIQUE(event_id, attendee_id, active_key). Pure UNIQUE blocks cancel-and-re-register flow. | High | High | Integration | Open | Tests must reflect SRS: active registrations only unique; CANCELLED permits new |
| R6 | Password reset flow | SRS has `password_reset_tokens` table but no UI/endpoint defined in plan. | Low | Medium | Manual | Open | Document in UAT task sheet; do not implement without requirement |
| R7 | Performance baseline | No baseline established. JMeter runs will produce first-time numbers. | Medium | Medium | Performance | Open | Run 50-user and 100-user stress runs; record averages |
| R8 | SonarQube unavailable | No SonarQube server reachable. Quality gate cannot be verified. | High | Medium | Static analysis | Open | Document as `Blocked`; revisit when server available |
| R9 | Selenium browser compatibility | Chrome available; Firefox/Edge may not be. Responsive tests may be incomplete. | Medium | Medium | System / Compatibility | Open | Test on Chrome only; note other browsers as `Blocked` |
| R10 | Usability / UAT | ST-09, UAT-01..07 require human judgement. Cannot be automated. | High | High | Manual | Open | Generate task sheets and SUS questionnaires; schedule sessions |
