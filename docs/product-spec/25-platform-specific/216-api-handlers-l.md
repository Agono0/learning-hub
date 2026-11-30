# Platform: API handlers L (mindmaps by id, model inquiry, notes by id, notifications log, onboarding detox)

Grounded in `apps/web/src/server/handlers/{mindmaps/[id]/route.ts,model-inquiry/route.ts,notes/[id]/route.ts,notifications/log/route.ts,onboarding/detox/route.ts}` (read this session).

### PLAT-1490 Mindmap by id route contract

- **What it does:** mindmaps/[id]/route.ts (46 lines) fetches, updates, or deletes one mindmap diagram.
- **Repo placement:** `apps/web/src/server/handlers/mindmaps/[id]/route.ts`.
- **Rules:**
  - Updates validate with zod: title (1-200 chars), nodesJson (minimum 2 chars), and edgesJson; mutations go through `getMindmap`, `updateMindmap`, `deleteMindmap` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] An over-length title is rejected.
  - [ ] Node and edge payloads store as JSON strings.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/mindmaps/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` mindmaps repo.
- **Notes:** Client side is the interactive mindmap studio (PLAT-1396).

### PLAT-1491 Model inquiry route contract

- **What it does:** model-inquiry/route.ts (94 lines) is the runtime-neutral handler for the model-based inquiry and gedankenexperiment studio.
- **Repo placement:** `apps/web/src/server/handlers/model-inquiry/route.ts`.
- **Rules:**
  - Compute delegates to core: `getGedankenScenario`, `listGedankenScenarios`, `perturbExtremeCase`, `simulateMentalAnimation`, `evaluateInquirySession`, with zod at the boundary.
  - The header cites Clement 2008, Nersessian 2002, and Johnson-Laird 1983 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Scenario operations and session evaluation run through core.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/model-inquiry/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/model-inquiry`.
- **Notes:** Server side of the studio in PLAT-1404.

### PLAT-1492 Note by id route contract

- **What it does:** notes/[id]/route.ts (49 lines) reads (with backlinks and bullets), updates (re-syncing wikilinks plus the bullet sync plan), or deletes one note.
- **Repo placement:** `apps/web/src/server/handlers/notes/[id]/route.ts`.
- **Rules:**
  - PATCH validates with zod: title, content, a supertag enum (BIBLIDEF, DEFINITION, THEOREM, PERSON, BOOK, CORNELL, nullable), and a fields record; mutations go through `getNoteDetail`, `updateNote`, `deleteNote` in `@learning-hub/db`.
  - Updates re-sync wikilink edges, which feed the knowledge graph (DISC-972).
- **Acceptance:**
  - [ ] A supertag outside the enum is rejected.
  - [ ] Content edits re-sync the note's wikilinks.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/notes/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` notes repo.
- **Notes:** Backlinks come with the detail read.

### PLAT-1493 Notifications log route contract

- **What it does:** notifications/log/route.ts (25 lines) is `/api/notifications/log`: the append-only delivery ledger.
- **Repo placement:** `apps/web/src/server/handlers/notifications/log/route.ts`.
- **Rules:**
  - GET returns the history feed for the Notification Center (delivered and suppressed, newest first) with a limit (default 50, max 200).
  - POST records one delivery decision validated against `notificationLogEntrySchema`; the pure policy in core decided, and the client reports the outcome.
  - The ledger is append-only: there is no update or delete path, per the header.
- **Acceptance:**
  - [ ] Entries validate against the core schema.
  - [ ] No route mutates an existing entry.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/notifications/log/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` notification log; core notification-center schema.
- **Notes:** Client side is the notification center (DISC-922).

### PLAT-1494 Onboarding detox route contract

- **What it does:** onboarding/detox/route.ts (96 lines) serves and records the 10 one-time dopamine-detox onboarding steps, stored in `user_settings.detoxWizard`.
- **Repo placement:** `apps/web/src/server/handlers/onboarding/detox/route.ts`.
- **Rules:**
  - The step catalog is a fixed exported constant (`DETOX_STEPS`): id, label, detail, starting with "Write your why" (one sentence on what the reclaimed hours are for) and "Face your baseline".
  - Progress persists into the userSettings row through drizzle.
- **Acceptance:**
  - [ ] The catalog returns all 10 steps in order.
  - [ ] Recorded progress round-trips through user settings.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/onboarding/detox/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` userSettings.
- **Notes:** One-time flow; completion lives on the settings row.
