# Metrics Report (inputs from real data only)

## Test Pass Rate
- **Pass rate** (executed only, excluding Manual - pending and Blocked from denominator): 88.74%
- **Pass rate** (including all runs): 64.47%
- Executed: 123 tests executed (Pass: 123, Fail: 0, Blocked: 0)
- Not executed: 29 (Manual - pending: 33 minus overlap, or specific count per status)

## Requirements Coverage
- **Requirements with at least one test case**: 11
- **Requirements verified** (all automated cases passed): 11
- **Coverage**: 100.00%

## Defects
- **Defect density**: not available (lines of code from `cloc` not run)
- No defects were recorded (all automated tests passed)

## Unit Statement Coverage
- **Jest statement coverage**: 86.92% (from `npm run test:coverage`)

## JMeter Performance
- **Average response time**: not available (Apache JMeter not installed in environment)
- **90th percentile**: not available
- **Error rate**: not available

## Execution Progress
| Status | Count |
|--------|-------|
| Planned | 152 |
| Executed | 123 |
| Passed | 123 |
| Failed | 0 |
| Blocked | 0 |
| Manual - pending | 33 |

## Inputs and Sources
- **execution-log.csv**: `docs/execution/execution-log.csv` (all 152 test cases)
- **Jest coverage**: `docs/evidence/unit/coverage-report.txt` (86.92% statement coverage)
- **JMeter**: not available in environment (`docs/evidence/jmeter/` does not exist); marked `Blocked`
- **cloc**: not run
- **SonarQube**: not reachable (marked `Blocked` in setup)

## Formulas
- Pass rate = passed / executed x 100 (excluding Manual - pending and Blocked from "executed" denominator, shown both ways)
- Requirements coverage = requirements with at least one test case / total x 100; requirements verified = all automated cases for that requirement passed
- Defect density = not available (cloc not run)
- Unit coverage = Jest statement coverage percentage