# Baseline Summary (Pre-Seeding)

**Branch**: `main` (tagged `pre-seeding`)  
**Date**: November 2026  
**Command**: `npm run test:unit`, `npm run test:integration`, `npm run lint`

## Unit Tests

- **Test Suite**: `tests/unit`
- **Tests Run**: 20
- **Tests Passed**: 20
- **Tests Failed**: 0
- **Status**: All passing

## Integration Tests

- **Test Suite**: `tests/integration`
- **Tests Run**: 5
- **Tests Passed**: 5
- **Tests Failed**: 0
- **Status**: All passing

## Lint

- **Command**: `npm run lint`
- **Errors**: 0
- **Warnings**: 70 pre-existing (React hooks, memoization — unrelated to this project's core logic)
- **Status**: No new errors introduced

## Git Status

- **Current Commit**: `13d1b0f` Update project files and dependencies
- **Tag**: `pre-seeding` annotated on this commit
- **Modified Files**: None (clean working tree)
- **Untracked Files**: None

## Evidence Files Captured

| File | Description |
|------|-------------|
| `docs/evidence/baseline/unit-test-baseline.txt` | Full unit test output |
| `docs/evidence/baseline/integration-test-baseline.txt` | Full integration test output |
| `docs/evidence/baseline/lint-baseline.txt` | Lint output (errors/warnings) |
| `docs/evidence/baseline/baseline-summary.md` | This summary |

## Pre-Existing Defects (Already Failing)

**None**. All 25 tests (20 unit + 5 integration) pass before seeding.

## Seed Injector Notes

- Do not modify any test files under `/tests/`
- Do not modify Deliverable 5 documents
- All defects must be independent, small, and localized
- One defect per commit, message format: `seed(SD-xx): <short description>`
- Manifest to be created at `docs/seeded-defects-manifest/`
- "Contains deliberate defects. Local testing only." banner required at top of manifest and branch README