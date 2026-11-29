// Metrics script: reads execution-log.csv and coverage/JMeter outputs
// Inputs: execution-log.csv, coverage/lcov.info, JMeter .jtl (if available)
// Output: docs/execution/metrics-report.md

import fs from 'node:fs';
import path from 'node:path';

const csvPath = path.join('docs', 'execution', 'execution-log.csv');
const reportPath = path.join('docs', 'execution', 'metrics-report.md');

if (!fs.existsSync(csvPath)) {
  console.error('ERROR: execution-log.csv not found at', csvPath);
  process.exit(1);
}

const csvContent = fs.readFileSync(csvPath, 'utf-8');
const lines = csvContent.trim().split('\n');

// Skip header row
const dataRows = lines.slice(1);

const total = dataRows.length;
let passed = 0;
let failed = 0;
let blocked = 0;
let manualPending = 0;
let notRun = 0;

const requirementMap = {};
const severityMap = { Critical: 0, High: 0, Medium: 0, Low: 0 };
const moduleMap = {};
const phaseMap = {
  Unit: 0,
  Integration: 0,
  Functional: 0,
  System: 0,
  Performance: 0,
  Compatibility: 0,
  Usability: 0,
  UAT: 0
};

const jmeterAvg = 'not available';
const jmeterP90 = 'not available';
const jmeterErrorRate = 'not available';

// Parse CSV and count statuses
for (const row of dataRows) {
  const columns = row.split(',');
  const id = columns[0] || '';
  const status = columns.find(value =>
  ['Pass', 'Fail', 'Blocked', 'Manual - pending', 'Not Run'].includes(value.trim())
)?.trim() || '';
  const requirementId = columns[1] || '';
  const level = columns[2] || '';

  if (status === 'Pass') passed++;
  else if (status === 'Fail') failed++;
  else if (status === 'Blocked') blocked++;
  else if (status === 'Manual - pending') manualPending++;
  else if (status === 'Not Run') notRun++;

  // Track requirements
  if (requirementId) {
    if (!requirementMap[requirementId]) {
      requirementMap[requirementId] = {
        total: 0,
        passed: 0
      };
    }

    requirementMap[requirementId].total++;

    if (status === 'Pass') {
      requirementMap[requirementId].passed++;
    }
  }

  // Track testing phases
  if (phaseMap[level] !== undefined) {
    phaseMap[level]++;
  }

  // Track modules from test ID prefix
  const modulePrefix = id.match(/^([A-Z]+)-\d+/);

  if (modulePrefix) {
    const mod = modulePrefix[1];
    moduleMap[mod] = (moduleMap[mod] || 0) + 1;
  }
}

// Read Jest coverage if available
let coveragePct = 'not available';

const coveragePath = path.join(
  'docs',
  'evidence',
  'unit',
  'coverage-report.txt'
);

if (fs.existsSync(coveragePath)) {
  const coverageContent = fs.readFileSync(coveragePath, 'utf-8');

  const match = coverageContent.match(
    /All files\s*\|\s*[\d.]+\s*\|\s*[\d.]+\s*\|\s*[\d.]+\s*\|\s*([\d.]+)/
  );

  if (match) {
    coveragePct = parseFloat(match[1]);
  }
}

// JMeter results are unavailable unless actual results are provided.

// Calculate pass rates
const executed = passed + failed + blocked;

const passRate = executed > 0
  ? ((passed / executed) * 100).toFixed(2)
  : 'N/A';

const passRateInclBlocked = total > 0
  ? ((passed / total) * 100).toFixed(2)
  : 'N/A';

// Calculate requirements coverage
let requirementsWithTests = 0;
let requirementsVerified = 0;

for (const stats of Object.values(requirementMap)) {
  if (stats.total > 0) {
    requirementsWithTests++;
  }

  if (stats.total > 0 && stats.passed === stats.total) {
    requirementsVerified++;
  }
}

const requirementsCoverage = requirementsWithTests > 0
  ? (
      (requirementsVerified / requirementsWithTests) * 100
    ).toFixed(2) + '%'
  : '0%';

const defectDensity = 'not available';

// Generate Markdown report
const markdown = `# Metrics Report (inputs from real data only)

## Test Pass Rate
- **Pass rate** (executed tests, including Blocked): ${passRate}%
- **Pass rate** (including all planned tests): ${passRateInclBlocked}%
- Executed: ${executed} tests
- Passed: ${passed}
- Failed: ${failed}
- Blocked: ${blocked}
- Not executed: ${notRun + manualPending}

## Requirements Coverage
- **Requirements with at least one test case**: ${requirementsWithTests}
- **Requirements verified** (all associated cases passed): ${requirementsVerified}
- **Coverage**: ${requirementsCoverage}

## Defects
- **Defect density**: ${defectDensity} (lines of code from \`cloc\` not run)
- Defects by severity: ${Object.entries(severityMap).map(([k, v]) => `${k}: ${v}`).join(', ')}
- Defects by module: not available (cloc not run)

## Unit Statement Coverage
- **Jest statement coverage**: ${coveragePct}${coveragePct === 'not available' ? '' : '%'} (from \`npm run test:coverage\`)

## JMeter Performance
- **Average response time**: ${jmeterAvg}
- **90th percentile**: ${jmeterP90}
- **Error rate**: ${jmeterErrorRate}

## Execution Progress
| Status | Count |
|--------|-------|
| Planned | ${total} |
| Executed | ${executed} |
| Passed | ${passed} |
| Failed | ${failed} |
| Blocked | ${blocked} |
| Manual - pending | ${manualPending} |
| Not Run | ${notRun} |

## Inputs and Sources
- **execution-log.csv**: \`docs/execution/execution-log.csv\` (all ${total} test cases)
- **Jest coverage**: \`docs/evidence/unit/coverage-report.txt\`
- **JMeter**: not available (no verified JMeter results)
- **cloc**: not run
- **SonarQube**: not reachable (marked \`Blocked\` in setup)

## Formulas
- Pass rate = passed / executed x 100
- Overall pass rate = passed / total planned tests x 100
- Requirements coverage = verified requirements / requirements with test cases x 100
- Defect density = not available (cloc not run)
- Unit coverage = Jest statement coverage percentage
`;

fs.writeFileSync(reportPath, markdown, 'utf-8');

console.log('Metrics report generated at', reportPath);
