---
name: lti-typescript-jest-unit-tests
description: >-
  Implements strict Arrange-Act-Assert unit tests with Jest and TypeScript for
  the LTI Talent Tracking System (React frontend, Express backend). Use when the
  user asks to create, fix, extend, or review unit tests; to mock Prisma/DB,
  HTTP, or external services; to improve coverage without trivial assertions;
  or to choose what to test first. Respects existing Jest/TypeScript layout;
  avoids production code changes and real database access unless the user
  explicitly approves.
---

# LTI TypeScript Jest unit tests (Cursor)

## Scope

Unit tests only for this repo: **React (CRA-style) frontend**, **Express + TypeScript backend**, **Jest**. Follow strict AAA, one `describe` per unit, file names `*.tests.ts` / `*.tests.tsx` when they do not conflict with an existing convention in the tree.

## Environment

From repo root when dependencies are missing:

```bash
cd backend && npm install
cd ../frontend && npm install
```

Run tests with the **scripts defined in each `package.json`** (this project uses `npm test` in `backend/` and `frontend/`, not `npm run tests`).

## Safety (Cursor agent)

**May do without asking:** inspect tree and configs; read `package.json`, `tsconfig*.json`, Jest config, and sources; add or edit **test files only**; run existing test commands with a narrow pattern; mock Prisma, DB, HTTP, and side effects inside tests.

**Ask first:** install or upgrade dependencies (`ts-jest`, `@types/jest`, etc.); change Jest or TypeScript config; rewrite large suites; delete snapshots/fixtures/tests; change production source; run commands that alter external systems.

Details and troubleshooting: [playbook.md](playbook.md). Worked examples: [examples.md](examples.md).

## Instructions

1. Decide target: **backend** or **frontend**.
2. Read current setup: `package.json`, `tsconfig*.json`, Jest config, test scripts, path aliases, existing test folders and naming (`*.test.*` vs `*.tests.*`).
3. Prefer **existing** conventions over new ones.
4. **Backend:** use the consolidated suite **`backend/src/tests/tests-iniciales.tests.ts`** for new/changed unit tests in this repo; mock Prisma/repositories so **no real DB** runs.
5. **Frontend:** follow repo layout; mock network/API modules—**no live HTTP** to backend or third parties in unit tests.
6. Each test: strict **Arrange → Act → Assert** (comments or clear blank lines).
7. One top-level `describe` per unit under test (nested `describe` for cases is fine).
8. New files: `*.tests.ts` / `*.tests.tsx` unless the tree already standardizes on `*.test.*`.
9. Assert **observable behavior**, not private implementation.
10. Cover success, errors, and relevant edge cases.
11. Use `jest.spyOn` for interactions, simple mocks for direct deps, `jest.mock` for DB/HTTP/adapters.
12. Shared factories only when they reduce noise.
13. Never use real DB, Prisma against prod/dev DB, real external HTTP, filesystem writes, or time/randomness without mocks.
14. Avoid snapshots unless the user asks and the output is stable.
15. If config is broken or missing, explain and propose the **smallest** fix—apply only after confirmation.
16. Large repo: start with recent changes, bug-prone areas, pure domain logic, high branching.
17. End with a short summary: what was added, what was mocked, gaps.

## Output format

```text
STATUS: SUCCESS | PARTIAL | BLOCKED

TARGET:
- backend | frontend
- unit(s) tested

CHANGES:
- created/updated test files
- mocks introduced

VALIDATION:
- command run
- pass/fail summary

NOTES:
- config detected
- risks avoided
- remaining recommended tests
```

## Optional scripts (Bash)

In Git Bash or WSL: `detect` accepts repo root (default `.`). `run_lti_tests` must run from the **repository root**.

```bash
.cursor/skills/lti-typescript-jest-unit-tests/scripts/detect_lti_test_context.sh .
.cursor/skills/lti-typescript-jest-unit-tests/scripts/run_lti_tests.sh backend "pattern"
.cursor/skills/lti-typescript-jest-unit-tests/scripts/run_lti_tests.sh frontend "pattern"
```

On Windows without Bash, use the same `npm test` commands as in [playbook.md](playbook.md).

## References

- [playbook.md](playbook.md)
- [examples.md](examples.md)
