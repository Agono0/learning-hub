# Device sync: curriculum course routes (overview, certificate, exam, export, countdown)

Grounded in `apps/web/src/server/handlers/curriculum/{courses/[id],courses/[id]/certificate,courses/[id]/exam,courses/[id]/export,exam}/route.ts` (read this session).

### DISC-1036 Course by id route contract

- **What it does:** curriculum/courses/[id]/route.ts (20 lines) reads or deletes one course.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/route.ts`.
- **Rules:**
  - GET returns the course overview: syllabus with statuses and soft locks, projects, exam, certificate status; DELETE removes the course and its exercise deck while review history is kept.
- **Acceptance:**
  - [ ] Delete preserves review history.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/courses/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` course repos.
- **Notes:** History survives content deletion, the ledger rule again.

### DISC-1037 Course certificate route contract

- **What it does:** curriculum/courses/[id]/certificate/route.ts (29 lines) checks eligibility and issues the course certificate.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/certificate/route.ts`.
- **Rules:**
  - GET returns issued, eligible, and missing; POST issues when the course rules are met, idempotently (re-posting returns the same certificate); not yet eligible is a 409 with what is missing.
- **Acceptance:**
  - [ ] Issuing is idempotent.
  - [ ] Ineligible posts are 409 with the gaps.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/courses/[id]/certificate/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` certificate repos.
- **Notes:** 409-with-missing is the client-facing contract.

### DISC-1038 Course exam route contract

- **What it does:** curriculum/courses/[id]/exam/route.ts (67 lines) is the course's final exam.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/exam/route.ts`.
- **Rules:**
  - GET returns exercises, passScore, minutes, bestScore, attempts; POST takes one answer per exercise in order and returns a graded attempt with per-question feedback, overall score, passed, and what the certificate still needs; grading happens here, never in the client.
  - Exam answers are intentionally not scheduled as cards: a final exam measures, while lesson exercises (already cards) do the spacing.
- **Acceptance:**
  - [ ] Grading is server-side only.
  - [ ] Exam answers never become cards.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/courses/[id]/exam/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` exam repos.
- **Notes:** The measure-versus-space split is a recorded design decision.

### DISC-1039 Course export route contract

- **What it does:** curriculum/courses/[id]/export/route.ts (25 lines) downloads the course as LHCF in JSON or YAML.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/[id]/export/route.ts`.
- **Rules:**
  - Used to back up, share, or hand a course to an AI to improve; re-importing keeps progress because slugs are stable; slugs generate through core `slugify`.
- **Acceptance:**
  - [ ] Re-import by slug preserves progress.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/courses/[id]/export/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/curriculum`; `@learning-hub/db`.
- **Notes:** Round-trips through DISC-1044's import.

### DISC-1040 Curriculum exam route contract

- **What it does:** curriculum/exam/route.ts (154 lines) manages exam dates, countdown plans, and mock exams.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/exam/route.ts`.
- **Rules:**
  - Actions: `set` (title, date, optional courseId), `plan` (weakest-first countdown plan with a cram warning), `mock` (exam paper from cards, optional minutes and formatMatch), `submit` (results recorded as mastery BKT plus elo events).
- **Acceptance:**
  - [ ] The plan orders weakest-first.
  - [ ] Submit records BKT and elo events.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/exam/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` exam and mastery repos.
- **Notes:** Distinct from the course final exam in DISC-1038.
