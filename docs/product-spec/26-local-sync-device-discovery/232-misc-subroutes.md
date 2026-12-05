# Device sync: TMR cues, backup, calendar import, canvas, card by id

**Status:** reachable - `apps/web/src/server/handlers/audio/tmr/cues/route.ts` exists and the import graph reaches it; `apps/web/tests/audio-routes-principal.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{audio/tmr/cues,backup,calendar/import,canvas/[id],cards/[id]}/route.ts` (read this session).

### DISC-1031 TMR cues route contract

- **What it does:** audio/tmr/cues/route.ts (61 lines) manages Targeted Memory Reactivation sleep consolidation cues.
- **Repo placement:** `apps/web/src/server/handlers/audio/tmr/cues/route.ts`.
- **Rules:**
  - GET returns cues queued for tonight's replay; POST supports three actions: `mint_cue` (one card), `mint_recent` (every card reviewed in the last sinceHours, default 24, per the header's note that TMR only helps same-day learning, citing Rasch and Born 2007 as the repo's framework note, recorded descriptively), and `record_sleep_playback` (cards replayed during sleep); earcons generate through core.
- **Acceptance:**
  - [ ] mint_recent defaults to 24 hours.
  - [ ] Playback is recorded, not assumed.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/audio/tmr/cues/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` TMR earcons; `@learning-hub/db`.
- **Notes:** Commute grading in DISC-1029 mints these cues.

### DISC-1032 Backup route contract

- **What it does:** backup/route.ts (81 lines) is `/api/backup`: whole-database backup, destructive restore, and non-destructive Smart Merge.
- **Repo placement:** `apps/web/src/server/handlers/backup/route.ts`.
- **Rules:**
  - GET returns the sanitized `backupAll()` envelope as a JSON download with secrets stripped; POST mode merge runs non-destructive `mergeBackup()` (unioning append-only logs plus FSRS history replay), while default mode replace runs `restoreAll()`; accepts plain BackupFile JSON and EncryptedSyncEnvelope payloads with a supplied or stored passphrase.
- **Acceptance:**
  - [ ] Exports strip secrets.
  - [ ] Merge never overwrites; replace is explicit.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/backup/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` envelope crypto; `@learning-hub/db` backup repos.
- **Notes:** The bounded-json sibling was specced earlier (PLAT-1455).

### DISC-1033 Calendar import route contract

- **What it does:** calendar/import/route.ts (71 lines) is `POST /api/calendar/import`: imports iCal and CalDAV feeds.
- **Repo placement:** `apps/web/src/server/handlers/calendar/import/route.ts`.
- **Rules:**
  - Feed bodies are text, capped at 10 MB through the bounded fetch; responses parse through core `parseCalendarResponseBody`.
  - The header references the repo's S3-27 ticket label, recorded descriptively.
- **Acceptance:**
  - [ ] Feeds over 10 MB are rejected.
  - [ ] Parsing goes through the core ICS parser.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/calendar/import/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/ics`; `@/server/bounded-fetch`.
- **Notes:** Untrusted remote content, bounded and parsed server-side.

### DISC-1034 Canvas by id route contract

- **What it does:** canvas/[id]/route.ts (58 lines) reads, saves items plus edges, or deletes one canvas board.
- **Repo placement:** `apps/web/src/server/handlers/canvas/[id]/route.ts`.
- **Rules:**
  - Items validate as draggable board elements with kinds note, card, or excerpt; saves go through `updateCanvas`.
- **Acceptance:**
  - [ ] Item kinds validate against the enum.
  - [ ] Delete removes the board.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/canvas/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` canvas repos.
- **Notes:** The canvas UI family is DISC-888's cohort.

### DISC-1035 Card by id route contract

- **What it does:** cards/[id]/route.ts (119 lines) edits or deletes a single card; content edits re-run the Wozniak linter and return its results.
- **Repo placement:** `apps/web/src/server/handlers/cards/[id]/route.ts`.
- **Rules:**
  - Formats validate against the card-format list; content passes `validateCardContent` and `lintCard`, whose results ride back in the response.
- **Acceptance:**
  - [ ] Every content edit returns fresh lint results.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/cards/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` card validation; `@learning-hub/db`.
- **Notes:** Same linter as the bullet-card path in PLAT-1519.
