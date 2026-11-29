# Metrics Report (inputs from real data only)

## Test Pass Rate
- **Pass rate** (executed tests, including Blocked): 100.00%
- **Pass rate** (including all planned tests): 84.42%
- Executed: 65 tests
- Passed: 65
- Failed: 0
- Blocked: 0
- Not executed: 12

## Requirements Coverage
- **Requirements with at least one test case**: 16
- **Requirements verified** (all associated cases passed): 14
- **Coverage**: 87.50%

## Defects
- **Defect density**: not available (lines of code from `cloc` not run)
- Defects by severity: Critical: 0, High: 0, Medium: 0, Low: 0
- Defects by module: not available (cloc not run)

## Unit Statement Coverage
- **Jest statement coverage**: not available (from `npm run test:coverage`)

## JMeter Performance
- **Average response time**: not available
- **90th percentile**: not available
- **Error rate**: not available

## Execution Progress
| Status | Count |
|--------|-------|
| Planned | 77 |
| Executed | 65 |
| Passed | 65 |
| Failed | 0 |
| Blocked | 0 |
| Manual - pending | 8 |
| Not Run | 4 |

## Inputs and Sources
- **execution-log.csv**: `docs/execution/execution-log.csv` (all 77 test cases)
- **Jest coverage**: `docs/evidence/unit/coverage-report.txt`
- **JMeter**: not available (no verified JMeter results)
- **cloc**: not run
- **SonarQube**: not reachable (marked `Blocked` in setup)

## Formulas
- Pass rate = passed / executed x 100
- Overall pass rate = passed / total planned tests x 100
- Requirements coverage = verified requirements / requirements with test cases x 100
- Defect density = not available (cloc not run)
- Unit coverage = Jest statement coverage percentage
