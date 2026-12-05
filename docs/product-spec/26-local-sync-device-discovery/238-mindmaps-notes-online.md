# Device sync: mindmaps, notes, notification prefs, online identity

**Status:** reachable - `apps/web/src/server/handlers/mindmaps/[id]/cards/route.ts` exists and the import graph reaches it; `apps/web/tests/malformed-input-routes.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{mindmaps,mindmaps/[id]/cards,notes,notifications/prefs,online/identity}/route.ts` (read this session).

### DISC-1061 Mindmaps route contract

- **What it does:** mindmaps/route.ts (28 lines) lists and creates mind-map diagrams.
- **Repo placement:** `apps/web/src/server/handlers/mindmaps/route.ts`.
- **Rules:**
  - Create validates title (1-200 chars) and a nodesJson payload.
- **Acceptance:**
  - [ ] Titles cap at 200 chars.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/mindmaps/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` mindmap repos.
- **Notes:** Mindmap [id] detail is DISC-960's cohort.

### DISC-1062 Mindmap cards route contract

- **What it does:** mindmaps/[id]/cards/route.ts (43 lines) converts a mindmap into flashcards in the target deck.
- **Repo placement:** `apps/web/src/server/handlers/mindmaps/[id]/cards/route.ts`.
- **Rules:**
  - Re-importing is safe: cards already generated into that deck are skipped; import errors surface as `MindmapImportError`; completion emits on the eventBus.
- **Acceptance:**
  - [ ] Re-import never duplicates cards.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/mindmaps/[id]/cards/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` mindmap import; `@learning-hub/core` eventBus.
- **Notes:** Idempotent import, the same rule as DISC-1045.

### DISC-1063 Notes route contract

- **What it does:** notes/route.ts (41 lines) lists and creates notes; on create, [[wikilinks]] to existing notes become note_links and markdown bullets become note_bullets rows.
- **Repo placement:** `apps/web/src/server/handlers/notes/route.ts`.
- **Rules:**
  - Title is required (trimmed); wikilink and bullet extraction happen at create time.
- **Acceptance:**
  - [ ] Wikilinks materialize as note_links rows.
  - [ ] Bullets materialize as note_bullets rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/notes/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` note repos.
- **Notes:** Bullet rows feed the bullet-card flow in PLAT-1519.

### DISC-1064 Notification prefs route contract

- **What it does:** notifications/prefs/route.ts (44 lines) is the user-managed delivery policy.
- **Repo placement:** `apps/web/src/server/handlers/notifications/prefs/route.ts`.
- **Rules:**
  - GET returns the effective policy merged with catalog defaults plus the channel catalog, so the UI never hard-codes channel copy; PUT replaces the policy wholesale, and the core parser re-validates and drops unknown channel ids so stale clients can never corrupt the stored policy.
- **Acceptance:**
  - [ ] Unknown channel ids are dropped, not stored.
  - [ ] The catalog ships with the policy.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/notifications/prefs/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` notification prefs parser.
- **Notes:** The notification log route is DISC-960's cohort.

### DISC-1065 Online identity route contract

- **What it does:** online/identity/route.ts (132 lines) manages the local online identity, preferences, and server endpoint.
- **Repo placement:** `apps/web/src/server/handlers/online/identity/route.ts`.
- **Rules:**
  - Reads and writes go through getOnlineIdentity, updateOnlineIdentity, getOnlinePrefs, getDefaultOnlineServer, and setOnlineServer in the db layer.
- **Acceptance:**
  - [ ] The server endpoint is configurable per user.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/online/identity/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` online repos.
- **Notes:** Local-first identity; remote sync opts in here.
