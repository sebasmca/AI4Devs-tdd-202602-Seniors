# Playbook

## Quick reference

### Project profile

- Full-stack **LTI Talent Tracking System**
- Frontend: React (Create React App style)
- Backend: Express + TypeScript
- Data: Prisma + PostgreSQL
- **Unit tests only** in this skill
- **Never** hit real DB data from unit tests

### Likely locations

- Backend source: `backend/src/`
- Frontend source: `frontend/src/`
- **Backend unit tests (this repo):** consolidated in **`backend/src/tests/tests-iniciales.tests.ts`** — extend that file unless the project owner opts out.
- Frontend tests: beside components or `__tests__`—**verify in tree**

### Files to inspect first

1. `backend/package.json`
2. `frontend/package.json`
3. `backend/tsconfig.json`
4. `frontend/tsconfig.json`
5. `backend/jest.config.*` or Jest config at repo root if used
6. `frontend/jest.config.js` (or CRA defaults)
7. `frontend/src/setupTests.*`
8. Any existing `*.tests.ts`, `*.test.ts`, `*.tests.tsx`, `*.test.tsx`

### Default commands (this repo)

```bash
cd backend && npm test
cd frontend && npm test
```

With a path or name filter (Jest):

```bash
cd backend && npm test -- candidate
cd frontend && npm test -- CandidateForm
```

### Testing style rules

- One `describe` per unit (nested cases allowed)
- Prefer `*.tests.ts` / `*.tests.tsx` for **new** files if the repo has no conflicting standard
- Strict AAA
- Assert behavior, not internals
- Mock DB / Prisma / HTTP / time / randomness when relevant
- No production edits without confirmation
- No dependency or config changes without confirmation

### Mocking guidance

- `jest.spyOn` for interaction checks
- Plain object mocks for direct dependencies
- `jest.mock()` for Prisma clients, repositories, API clients, external modules
- Factories only when repetition hurts readability
- Reset mocks between tests (`afterEach` / Jest config)

## Troubleshooting

| Issue | Symptom | Fix |
|-------|---------|-----|
| Missing Jest types | TS errors on `describe` / `expect` | Check `@types/jest` and `tsconfig` types; suggest install **with confirmation**. |
| Missing ts-jest | Jest cannot parse `.ts` | Inspect Jest config; propose minimal `ts-jest` **with confirmation**. |
| Wrong script | test command fails | Read `package.json` scripts; this repo uses `npm test`, not `npm run tests`. |
| Alias failure | imports fail in tests only | Align `tsconfig` paths with Jest `moduleNameMapper`; minimal change **with confirmation**. |
| Prisma in unit test | real queries | Mock repository layer or Prisma module. |
| Controller too coupled | asserts internals | Mock `req`/`res`/services; assert status, body, calls. |
| Brittle React tests | DOM structure coupling | Roles, labels, text, callbacks, visible state. |
| Async flakes | random failures | `async/await`, `waitFor`, stable mocks, no real timers. |
| Over-mocking | tests prove nothing | Focus on domain branches and outputs. |
| Coverage rush | meaningless expects | Domain, services, controllers, hooks, utilities with branching. |
| Existing `*.test.ts` | mixed naming | **Match the repo** for edits; use skill default only for new files if consistent. |
| API calls in FE tests | network errors | Mock API module / fetch wrapper. |
| Date/random | nondeterminism | Mock `Date`, IDs, or inject clock. |
| File upload | disk IO | Mock `File` / storage adapter; assert behavior. |

### Backend unit priorities

1. `domain/` rules and validators
2. `application/` services and use cases
3. `presentation/` controllers with mocked services
4. `routes/` only if logic warrants it
5. `infrastructure/` at seams, heavily mocked

### Frontend unit priorities

1. Pure utilities / formatters
2. Form validation logic
3. Custom hooks
4. Components with meaningful branches
5. Callback / state behavior
6. API wrappers as isolated units with mocks

### What to test first in a large repo

1. Recent bugs / churn
2. High branching / business impact
3. Pure functions and services before UI minutiae
4. Error paths and validation before only happy path
5. Skip low-value pass-through unless asked

### Backend patterns

```ts
const repository = { create: jest.fn(), findByEmail: jest.fn() };
const sut = new CandidateCreationService(repository as any);
```

```ts
const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
```

```ts
jest.mock('../../infrastructure/prisma/client', () => ({
  prisma: { candidate: { create: jest.fn(), findMany: jest.fn() } },
}));
```

### Frontend patterns

```ts
jest.mock('../api/candidatesApi', () => ({
  saveCandidate: jest.fn(),
}));
```

```tsx
render(<CandidateForm onSaved={onSavedMock} />);
```

### Conservative workflow

1. Inspect config and patterns.
2. Identify unit and dependencies.
3. Sketch cases in AAA form.
4. Edit **tests only**.
5. Run focused `npm test`.
6. Report gaps needing config or prod changes.

### Do not

- Call PostgreSQL, run migrations, or Docker from **unit** tests
- Change production code for testability without confirmation
- Inflate coverage with trivial assertions
- Add snapshots by default
- Install packages without confirmation
