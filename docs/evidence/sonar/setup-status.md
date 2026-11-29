# SonarQube Setup Status

**Status: BLOCKED** — No SonarQube server reachable.

## Setup Steps (for future use)

1. Ensure SonarQube server is running and accessible
2. Obtain a SonarQube token with `qualitygate` and `analysis` permissions
3. Add token to GitHub Actions secrets or `.env` file
4. Run scanner: `sonar-scanner -Dsonar.login=<token>`
5. Quality gate will block PR if thresholds not met

## Current Configuration

Existing `sonar-project.properties` is configured:
- `sonar.projectKey`: campushub-event-management-system
- `sonar.projectName`: CampusHub Event Management System
- `sonar.sources`: src, server
- `sonar.tests`: tests/unit, tests/integration
- `sonar.test.inclusions`: **/*.test.js files
- `sonar.exclusions`: node_modules, dist, coverage, database, docs, diagrams
- `sonar.javascript.lcov.reportPaths`: coverage/lcov.info
- `sonar.qualitygate.wait`: true

**Cannot execute** without a running SonarQube instance. Marked `Blocked` in execution log.
