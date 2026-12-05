# Device sync: API handlers O (quotes, readiness, reading by id, reciprocal teaching, reminders click)

**Status:** reachable - `apps/web/src/server/handlers/quotes/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{quotes/route.ts,readiness/route.ts,reading/[id]/route.ts,reciprocal-teaching/route.ts,reminders/click/route.ts}` (read this session).

### DISC-986 Quotes route contract

- **What it does:** quotes/route.ts (64 lines) manages the quote collection behind the daily quote.
- **Repo placement:** `apps/web/src/server/handlers/quotes/route.ts`.
- **Rules:**
  - Creation validates text (trimmed, minimum 3 chars) and author (trimmed, minimum 2) with an optional context; reads go through `getDailyQuote`, `getRandomQuote`, and `listQuotes`, and edits through `updateQuote`, all in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Missing text or author fails validation with the shared message.
  - [ ] The daily quote is deterministic per day.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/quotes/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` quotes repo.
- **Notes:** The daily quote surfaces in the dashboard payload (PLAT-1472).

### DISC-987 Readiness route contract

- **What it does:** readiness/route.ts (62 lines) is `/api/readiness`: how much of the learner's card memory the FSRS model expects to be recalled on exam day, with and without a hypothetical review plan, plus which cards a review budget helps most.
- **Repo placement:** `apps/web/src/server/handlers/readiness/route.ts`.
- **Rules:**
  - Read-only; every response carries the report's assumptions: the figures are model estimates, not validated exam scores, and the review scenario is not a promise those reviews happen, per the header.
  - Query shapes: no params returns the exam anchors; examId returns a report; date plus title returns an ad-hoc report; optional plan (none, on-schedule, capacity), perDay (15), target (0.85), deckIds, budget (20).
- **Acceptance:**
  - [ ] Every response includes the assumptions.
  - [ ] No card rows change from this route.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/readiness/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` readiness runner; FSRS model.
- **Notes:** Client side is DISC-915; sibling of the exam-prep route (DISC-963).

### DISC-988 Reading source route contract

- **What it does:** reading/[id]/route.ts (44 lines) reads one source with its highlights, patches reading position, priority, or status, or deletes.
- **Repo placement:** `apps/web/src/server/handlers/reading/[id]/route.ts`.
- **Rules:**
  - PATCH validates position and priority as numbers from 0 to 100 and status as a string; mutations go through `getSourceDetail`, `updateSource`, `deleteSource` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] Position outside 0-100 is rejected.
  - [ ] Reads include highlights.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` reading repo.
- **Notes:** Progress is a percentage pair, position and priority.

### DISC-989 Reciprocal teaching route contract

- **What it does:** reciprocal-teaching/route.ts (85 lines) is the runtime-neutral handler for the reciprocal teaching studio: GET retrieves canonical multidisciplinary text passages and stems; POST evaluates dialogue sessions (ICAP, RSBS, EDI, MRR, RDMS indices), generates Socratic peer responses, classifies engagement, and exports calibrated FSRS-6 review decks.
- **Repo placement:** `apps/web/src/server/handlers/reciprocal-teaching/route.ts`.
- **Rules:**
  - Zod at the boundary; compute in core.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Dialogue submissions evaluate into the listed indices.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reciprocal-teaching/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` reciprocal teaching engine.
- **Notes:** Server side of the studio in PLAT-1446.

### DISC-990 Reminders click route contract

- **What it does:** reminders/click/route.ts (23 lines) is `POST /api/reminders/click`: an append-only record of user interactions with reminders.
- **Repo placement:** `apps/web/src/server/handlers/reminders/click/route.ts`.
- **Rules:**
  - Bodies validate with zod: optional reminderLogId (positive int), kind (max 80 chars), and actionUrl (max 500 chars); rows record through `recordReminderClick` in `@learning-hub/db`.
  - Append-only: there is no update or delete path, matching the notification ledger rule (PLAT-1493).
- **Acceptance:**
  - [ ] Over-length kind or actionUrl is rejected.
  - [ ] Clicks only ever insert.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reminders/click/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` reminder log.
- **Notes:** Interaction telemetry for the reminder engine.
