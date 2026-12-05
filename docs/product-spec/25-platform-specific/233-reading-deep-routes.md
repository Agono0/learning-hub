# Platform: reading deep routes (exposure, highlights, ingest, SQ3R, reminder log)

**Status:** reachable - `apps/web/src/server/handlers/reading/exposure/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{reading/exposure,reading/highlights,reading/ingest,reading/sq3r,reminders/log}/route.ts` (read this session).

### PLAT-1575 Reading exposure route contract

- **What it does:** reading/exposure/route.ts (145 lines) is the ambient exposure ledger and lexical coverage surface.
- **Repo placement:** `apps/web/src/server/handlers/reading/exposure/route.ts`.
- **Rules:**
  - Ingests naturally encountered tokens from reading, notes, and lessons; computes Krashen i+1 lexical coverage (the header cites Nation 2001 as the repo's framework note, recorded descriptively) and flags words meeting the spaced encounter promotion threshold for one-click card conversion; actions: record (one encounter), record_batch (up to 500), analyze (coverage for long texts).
- **Acceptance:**
  - [ ] record_batch caps at 500 encounters.
  - [ ] Promotion flags feed card conversion.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/exposure/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` exposure math; `@learning-hub/db`.
- **Notes:** Ambient capture, no explicit studying required.

### PLAT-1576 Reading highlights route contract

- **What it does:** reading/highlights/route.ts (88 lines) extracts, triages, marks seen, and serves the daily resurface queue (the recorded Readwise-style pattern).
- **Repo placement:** `apps/web/src/server/handlers/reading/highlights/route.ts`.
- **Rules:**
  - GET is read-only: the resurface queue no longer mutates strength or lastReviewedAt, because prefetch and double-fetch used to inflate memory strength on every read; explicit resurface-seen promotion moved to POST seenIds, opt-in and user-driven; PATCH triages keep or discard.
- **Acceptance:**
  - [ ] GET never mutates strength.
  - [ ] Promotion requires an explicit POST.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/highlights/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` highlights repos.
- **Notes:** The read-only GET fix is recorded in the header as a past bug.

### PLAT-1577 Reading ingest route contract

- **What it does:** reading/ingest/route.ts (271 lines) is runtime-neutral remote and structured source ingestion.
- **Repo placement:** `apps/web/src/server/handlers/reading/ingest/route.ts`.
- **Rules:**
  - Four modes: url (bounded fetch plus clean Markdown extraction), youtube (watch page plus timedtext captions, bounded), epub (base64 archive through `extractEpubBytes`), markdown (saved with optional priority and URL).
- **Acceptance:**
  - [ ] Remote fetches are bounded.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/ingest/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` extraction; `@/server/bounded-fetch`.
- **Notes:** Multimodal ingest sibling is DISC-960's cohort.

### PLAT-1578 SQ3R route contract

- **What it does:** reading/sq3r/route.ts (79 lines) persists guided SQ3R (survey, question, read, recite, review) study sessions and converts Q&A to FSRS flashcards in one click.
- **Repo placement:** `apps/web/src/server/handlers/reading/sq3r/route.ts`.
- **Rules:**
  - Sessions get-or-create and upsert through the db; conversion delegates to `convertSq3rToCards`.
- **Acceptance:**
  - [ ] Conversion produces real FSRS cards.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reading/sq3r/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` SQ3R repos.
- **Notes:** The five phases are the recorded protocol.

### PLAT-1579 Reminder log route contract

- **What it does:** reminders/log/route.ts (37 lines) is the append-only audit trail of dispatched reminders.
- **Repo placement:** `apps/web/src/server/handlers/reminders/log/route.ts`.
- **Rules:**
  - Kinds validate against core REMINDER_KINDS; engagement records through `reminderEngagement`; listing caps through `queryLimit`.
- **Acceptance:**
  - [ ] The log is append-only.
  - [ ] Kinds validate against the core enum.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/reminders/log/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/reminders`; `@learning-hub/db`.
- **Notes:** The click route is DISC-975's cohort.
