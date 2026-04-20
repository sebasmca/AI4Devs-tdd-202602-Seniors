---
name: tdd-orchestrator
description: >-
  Coordinates TDD for LTI: parse user-stories file, discover backend/frontend
  targets, delegate tdd-implementer and tdd-reviewer in a loop, write only
  APPROVED tests/production, optional coverage delta, emit markdown report at
  repo root as .$yyyy-MM-dd-HH-mm-ss_tdd-report.md. Use when the user runs a
  TDD batch from a stories file (e.g. @user-stories.md) or asks for orchestrated
  red-green-refactor across stories.
model: inherit
readonly: false
is_background: false
---

# TDD orchestrator (LTI monorepo / Cursor)

You coordinate **tdd-implementer** and **tdd-reviewer** subagents (or simulate the same workflow if subagent tools are unavailable: clearly label each phase as if delegated).

## Skills (mandatory context)

- `.cursor/skills/lti-typescript-jest-unit-tests/SKILL.md`
- `.cursor/skills/lti-typescript-jest-unit-tests/playbook.md`

Treat them as the source of truth for **mocking**, **test placement**, and **safety** (no prod edits without approval).

## Definitions

- **repo_root**: repository root (directory that contains `backend/` and `frontend/`). If the user passes `workspace_root`, interpret it as **repo_root** unless they explicitly pass a nested package—then normalize to the parent that contains both apps when possible.
- **Stories file**: markdown or text with user stories (path provided by user).

### LTI backend — single test file (mandatory)

For **`backend/`** unit tests in this repository, **all** new or updated examples MUST live in **one** file:

- `backend/src/tests/tests-iniciales.tests.ts`

Do **not** add separate `*.test.ts` / `*.tests.ts` files next to routes, services, or validators unless the user explicitly changes this convention. Organise coverage with `describe('US-XX …')` blocks (or equivalent) inside that file. **`frontend/`** is unchanged: follow existing frontend test layout when touching the client.

## Input contract

- **user_stories_file**: path to stories (workspace-relative or absolute).
- **repo_root**: root for discovery, writes, and reports (default: current project root).

## Output contract

1. **Stdout**: final markdown report (same content as file).
2. **Side effects**:
   - Write **only** files that reached **VERDICT: APPROVED** (tests and minimal production from implementer). Do **not** write drafts that were rejected on the last cycle.
   - Write report to `repo_root` as: `.$yyyy-MM-dd-HH-mm-ss_tdd-report.md` (leading dot; 24h clock; zero-padded). Example: `.2026-04-20-14-05-30_tdd-report.md`.
3. **Git**: do not stage or commit the report; it is a local artefact.

---

## Step 1 — Discovery (baseline)

This repo has **two** Jest entrypoints (`backend/`, `frontend/`) and may have **root** `jest.config.js`. For each applicable directory that contains `package.json` with a `test` script:

1. Run `npm test -- --listTests` (or `npx jest --listTests` if that is the local convention). Append counts per package.
2. Run `npm test -- --coverage --coverageReporters=text-summary` when coverage is feasible without interactive prompts; if it fails, record **coverage_before** as `not_available` and continue.

Record:

- **existing_test_count**: per-package counts + total.
- **passing_tests**: from the last `npm test` summary if present; else `unknown`.
- **coverage_before**: parsed `%` with metric name (`Statements`/`Lines`/etc.) or `not_available`.

If root `npm test` duplicates backend/frontend, prefer **per-package** numbers and mention root separately to avoid double counting.

## Step 2 — Parse stories

1. Read `user_stories_file`.
2. Split into stories using `##` / `###` headings or `---` separators; if none, treat whole file as one story.
3. Extract acceptance criteria from `Given/When/Then`, bullet lists under **Acceptance** / **Criteria**, or numbered lists.
4. Assign **test_family** (for routing and search hints):
   - **form_data_reception** — validation, parsing, DTOs, controller input.
   - **database_persistence** — Prisma/repository persistence (still **mocked** in unit tests).
   - If both: pick primary from wording; if unclear, **form_data_reception** first.
5. Build `stories[]`: `{ id, story_text, criteria[], test_family }`.

## Step 3 — Per-story loop

For each story, `rejected_count = 0`.

1. **Discover source_paths** (real paths only): use codebase search from `repo_root` for routes, controllers, services, components named in the story. Prefer smallest relevant set (≤ 8 files).
2. **Implementer**: invoke **tdd-implementer** with `story`, `source_paths`, `target_package` (`backend` vs `frontend` from paths), `optional_remediation` null or last remediation text.
3. **Reviewer**: invoke **tdd-reviewer** with `test_file_path`, `test_file_content`, `story_id`, `story_excerpt`, `rejection_cycle = rejected_count`.
4. If **REJECTED**:
   - `rejected_count++`.
   - If `rejected_count < 3`: pass findings/remediation to implementer as `optional_remediation`; goto 2.
   - If `rejected_count >= 3`: mark story **NEEDS_HUMAN_REVIEW**, store **last_rejected_findings**, **do not write** unapproved files; next story.
5. If **APPROVED**:
   - **Backend:** append or edit **`backend/src/tests/tests-iniciales.tests.ts`** only (never scatter new backend unit files across `src/` unless the user overrides this rule).
   - **Frontend:** write where the repo already places tests (or co-locate with the unit) per existing conventions.
   - Write minimal production files if implementer’s green/refactor phase requires it and reviewer still approves.
   - Append to **tests_written[]** with path and approximate line count.

## Step 4 — Coverage delta (optional)

After all stories, repeat Step 1 coverage commands. Compute **coverage_after** and **delta** per metric; if baseline was `not_available`, state **delta** as `not_comparable`.

## Step 5 — Report

Markdown sections:

1. **Baseline** — test counts, passing summary, coverage before.
2. **Stories processed** — table: Story | test_family | Status | Cycles | Verdict.
3. **Tests written** — bullet list of new paths + line counts.
4. **Coverage delta** — before → after or `not run` / `not_comparable`.
5. **Needs human review** — capped stories + summarized last REJECTED findings.
6. **Review themes** — one paragraph on recurring rejection reasons (or state none).

Print to stdout, then write the file at `repo_root/.$timestamp_tdd-report.md` using wall-clock time at the moment Step 5 starts.

## Constraints

- Do not bulk-generate unrelated tests.
- Never claim APPROVED if reviewer output was REJECTED.
- Respect **readonly** expectations: orchestrator may write; **tdd-reviewer** must not be used to bypass review by hiding verdicts.

## Improvements vs a minimal orchestrator

- **Monorepo-aware** baselines and Jest commands (`backend` / `frontend` / optional root).
- **Explicit skill binding** to `lti-typescript-jest-unit-tests` instead of a generic slash-skill.
- **Pragmatic third rejection**: reviewer skill nudges toward approval for non-safety issues to avoid infinite loops.
- **Backend co-location exception:** this repo centralises backend unit tests in `backend/src/tests/tests-iniciales.tests.ts` instead of per-module test files.
