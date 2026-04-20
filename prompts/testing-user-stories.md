# Testing user stories — candidate insertion

This document feeds **tdd-orchestrator**, **tdd-implementer**, or any agent running a strict TDD loop. Treat everything below as **unit-level** expectations: stub or mock Prisma, the network, and the filesystem—**no** live PostgreSQL.

**Wording:** stories speak of an **applicant**; the codebase uses **candidate** (`Candidate`, Prisma models, `POST /candidates`). The two mean the same thing here.

---

## Family 1 — Ingesting and vetting application data

Everything that happens **before** a durable row is considered successful: HTTP shape, JSON body, and validation rules.

### US-01 — JSON submission on the collection route

**Who cares:** an API client integrating with the hiring backend.  
**Outcome they need:** posting a JSON document to the applicant collection returns an honest HTTP result that matches what the server actually did.

**Acceptance criteria**

1. **Happy path** — Payload validates, persistence succeeds → `POST` with JSON to the collection route returns **201**, body equals the record produced by the add pipeline (what the route sends back today).
2. **Controlled failure** — Add pipeline throws a normal JavaScript **`Error`** → same `POST` returns **400**, body carries a **`message`** echoing that error text.
3. **Unexpected throw** — Something that is **not** an `Error` bubbles out → same `POST` returns **500**, body signals an **unexpected** failure (per route behaviour).

---

### US-02 — Identity and contact fields

**Who cares:** the platform’s integrity gatekeepers (validators + services).  
**Outcome they need:** impossible personal data never reaches storage for a **brand-new** application (no existing id).

**Acceptance criteria**

- **Name** — Missing given or family name, length outside allowed bounds, or characters outside the permitted letters/spaces set → validation rejects with an **invalid-name** signal.
- **Email** — Missing, or failing the agreed address pattern → **invalid-email**.
- **Phone** — Optional field present but failing the agreed mobile pattern → **invalid-phone**.
- **Address** — Optional field longer than the cap → **invalid-address**.

---

### US-03 — Education blocks

**Who cares:** anyone extending the form with academic history.  
**Outcome they need:** each supplied school block is internally consistent **before** any insert.

**Acceptance criteria**

- Institution missing or over length → **invalid-institution**.
- Qualification title missing or over length → **invalid-title**.
- Start date missing/malformed, or end date present but malformed → **invalid-date** (same family of failure for date rules).

---

### US-04 — Employment blocks

**Who cares:** recruiters relying on structured work history.  
**Outcome they need:** each job entry is checked the same way—shape and length first, dates second.

**Acceptance criteria**

- Employer missing or over length → **invalid-company**.
- Role title missing or over length → **invalid-position**.
- Optional description over the character budget → **invalid-description**.
- Start date missing/malformed, or end date present but malformed → **invalid-date**.

---

### US-05 — Résumé / attachment metadata

**Who cares:** upload flows that only send file metadata first.  
**Outcome they need:** a non-empty attachment object is either well formed or rejected outright.

**Acceptance criteria**

- Attachment object present and not `{}`, but not a plain object, or missing string **file path** / **file kind** → **invalid-attachment**.

---

## Family 2 — Persisting the application (mocked persistence)

Stories **US-06** through **US-11** assume Prisma (or equivalent) is **mocked**; they describe behaviour, not a running database.

### US-06 — First durable row for a new applicant

**Intent:** once validation passes, the system must materialise the primary row and hand back an id for follow-up writes.

**Acceptance criteria**

- Valid payload, **no** pre-existing id → add flow creates **one** new applicant/candidate row and returns it so later steps can read the generated identifier.

---

### US-07 — Schooling rows after the parent exists

**Intent:** academic history is never orphaned.

**Acceptance criteria**

- Valid payload with **≥1** education item → after the parent row exists, **exactly one** persisted education row per supplied item, each keyed to that parent.

---

### US-08 — Employment rows after the parent exists

**Intent:** same guarantee for career entries.

**Acceptance criteria**

- Valid payload with **≥1** work item → after the parent row exists, **exactly one** persisted employment row per supplied item, each keyed to that parent.

---

### US-09 — Résumé row after the parent exists

**Intent:** optional CV metadata attaches cleanly when provided.

**Acceptance criteria**

- Valid payload with non-empty attachment metadata → after the parent row exists, **one** résumé row with the supplied path and type, linked to that parent.

---

### US-10 — Duplicate contact email

**Intent:** uniqueness is enforced loudly, not swallowed.

**Acceptance criteria**

- Storage would reject the email under the uniqueness rule → add flow surfaces a **clear, user-oriented** message that the contact email **already exists** (no silent merge).

---

### US-11 — Database unreachable

**Intent:** operators and applicants can tell “infrastructure down” apart from “bad form”.

**Acceptance criteria**

- Persistence cannot initialise a connection during the **main** save → the raised/forwarded message states, in substance, that the **database could not be reached** (exact wording follows whatever the domain save path emits today).

---

## Engineering notes (not part of the stories)

| Concern | Where to look |
|---------|----------------|
| **Backend unit tests** | **`backend/src/tests/tests-iniciales.tests.ts`** (single suite file for this repo) |
| HTTP surface | `backend/src/index.ts` → `POST /candidates` via `backend/src/routes/candidateRoutes.ts` |
| Orchestration | `backend/src/application/services/candidateService.ts` (`addCandidate`) |
| Rules engine | `backend/src/application/validator.ts` (`validateCandidateData`) |
| Writes | `backend/src/domain/models/Candidate.ts`, `Education.ts`, `WorkExperience.ts`, `Resume.ts` |

**Mocking cheat-sheet**

- **US-01:** replace `addCandidate` in the route import graph so Express tests never touch Prisma.
- **US-02–US-05:** drive `validateCandidateData` (or a thin façade) and assert on the **real** error strings from `validator.ts`—those strings *are* the contract under test.
- **US-06–US-11:** stub Prisma client methods and/or `save` on models; include **`P2002`** for duplicates and the **initialisation / connection** branch for US-11, matching `candidateService.ts` and `Candidate.save`.

### Definition of done

- **Baseline:** ≥1 automated unit test clearly in **Family 1** and ≥1 in **Family 2**, runnable with `npm test` under `backend/` without Docker/Postgres.
- **Stretch:** each US (01–11) owns at least one focused example, unless two criteria are deliberately collapsed into one test with an explicit comment explaining why.
