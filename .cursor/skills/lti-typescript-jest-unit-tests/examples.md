# Examples

### Example 1: Success — backend application service

**User:** "Add unit tests for candidate creation service in backend."

**Actions:**

1. Detect backend TypeScript + Jest setup.
2. Inspect service dependencies.
3. Mock Prisma/repository methods so no DB writes happen.
4. Add `*.tests.ts` using strict AAA.
5. Run focused backend test command.

**Output:**

```text
STATUS: SUCCESS
TARGET:
- backend
- CandidateCreationService

CHANGES:
- created backend/src/tests/application/candidate-creation-service.tests.ts
- mocked repository and Prisma-facing dependency

VALIDATION:
- command run: npm test -- candidate-creation-service
- result: passing

NOTES:
- no production code changed
- no real DB access performed
```

### Example 2: Success — frontend React component

**User:** "Create tests for the candidate form component in the frontend."

**Actions:**

1. Detect React / Create React App setup.
2. Inspect component props and side effects.
3. Mock API module and callback handlers.
4. Add `*.tests.tsx` covering render, submit, and validation error states.
5. Run focused frontend tests.

**Output:**

```text
STATUS: SUCCESS
TARGET:
- frontend
- CandidateForm

CHANGES:
- created frontend/src/components/CandidateForm.tests.tsx
- mocked API client and submit handler

VALIDATION:
- command run: npm test -- CandidateForm
- result: passing

NOTES:
- avoided network calls
- assertions focus on user-visible behavior
```

### Example 3: Blocked — missing Jest integration

**User:** "Write unit tests for a backend controller and execute them."

**Actions:**

1. Detect backend package scripts and test config.
2. Find TypeScript source but no working Jest setup for backend.
3. Stop before changing config because confirmation is required.

**Output:**

```text
STATUS: BLOCKED
TARGET:
- backend
- controller tests requested

CHANGES:
- none

VALIDATION:
- command checked: npm test
- result: missing or incompatible Jest/ts-jest setup

NOTES:
- recommended minimal change: add or fix ts-jest and Jest config
- confirmation required before modifying configuration
```

### Example 4: Partial — fragile existing tests

**User:** "Improve coverage for candidate controller tests."

**Actions:**

1. Inspect current tests.
2. Keep passing stable tests.
3. Replace DB-touching parts with mocks.
4. Add missing error-path coverage.
5. Leave overly coupled assertions flagged for later cleanup.

**Output:**

```text
STATUS: PARTIAL
TARGET:
- backend
- candidate controller

CHANGES:
- updated backend/src/tests/presentation/candidate-controller.tests.ts
- introduced repository/response mocks

VALIDATION:
- command run: npm test -- candidate-controller
- result: passing

NOTES:
- some legacy assertions remain tightly coupled
- no production code changed
```
