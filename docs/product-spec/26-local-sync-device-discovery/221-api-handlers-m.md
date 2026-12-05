# Device sync: API handlers M (online buddies, palace by id, peer instruction, physio, plugin contributions)

Grounded in `apps/web/src/server/handlers/{online/buddies/route.ts,palace/[id]/route.ts,peer-instruction/route.ts,physio/route.ts,plugins/contributions/route.ts}` (read this session).

### DISC-976 Online buddies route contract

- **What it does:** online/buddies/route.ts (48 lines) is `/api/online/buddies`: accountability buddies and inbox notifications.
- **Repo placement:** `apps/web/src/server/handlers/online/buddies/route.ts`.
- **Rules:**
  - Actions are a zod enum: nudge, invite, mark_read, with an optional numeric id and targetAlias (1-40 chars).
  - Storage goes through `addInboxMessage`, `getOnlineIdentity`, `listInboxMessages`, `markInboxRead` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] An alias over 40 chars is rejected.
  - [ ] Inbox messages list and mark read.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/online/buddies/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` online repos.
- **Notes:** Buddy identity is local-first, like the leagues scoping in DISC-929.

### DISC-977 Palace by id route contract

- **What it does:** palace/[id]/route.ts (54 lines) edits a memory palace and its loci, returns walk order, or deletes.
- **Repo placement:** `apps/web/src/server/handlers/palace/[id]/route.ts`.
- **Rules:**
  - PATCH replaces the full loci set when `items` is provided, because palace loci are edited as a whole list in the builder; responses return items in walk order (`palaceWalkOrder`, ascending lociIndex), per the header.
  - Deletes go through `deletePalace` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] A patch with items replaces the whole loci set atomically.
  - [ ] Reads return loci in ascending walk order.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/palace/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` palace repo.
- **Notes:** Whole-list replacement avoids partial-order bugs.

### DISC-978 Peer instruction route contract

- **What it does:** peer-instruction/route.ts (96 lines) is the runtime-neutral handler for the peer instruction and ConcepTest studio: GET retrieves canonical ConcepTest suites; POST evaluates individual and revote trajectories, calculates Hake normalized gain and Mazur polarization, and exports calibrated FSRS-6 flashcards.
- **Repo placement:** `apps/web/src/server/handlers/peer-instruction/route.ts`.
- **Rules:**
  - Zod at the boundary; compute in core.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Revote trajectories produce normalized gain.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/peer-instruction/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` peer instruction engine.
- **Notes:** Hake gain and Mazur polarization names come from the header.

### DISC-979 Physio route contract

- **What it does:** physio/route.ts (31 lines) is `/api/physio`: history plus correlation insights from real data.
- **Repo placement:** `apps/web/src/server/handlers/physio/route.ts`.
- **Rules:**
  - GET takes an optional bedtime hour (default 23) and returns `getPhysioInsights`; POST validates a zod body (optional calendarDay date, nullable sleepHours, and the remaining physio fields) and upserts through `upsertPhysioLog`.
- **Acceptance:**
  - [ ] Insights compute from logged rows only.
  - [ ] A day upserts rather than duplicating.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/physio/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` physio repo.
- **Notes:** Feeds the insights route (PLAT-1485).

### DISC-980 Plugin contributions route contract

- **What it does:** plugins/contributions/route.ts (21 lines) is `GET /api/plugins/contributions`: declarative plugin contributions for the web layer (command-palette actions plus dashboard widgets).
- **Repo placement:** `apps/web/src/server/handlers/plugins/contributions/route.ts`.
- **Rules:**
  - Boots the plugin loader (`ensurePluginsLoaded`) and the in-app engines (`ensureEnginesLoaded`) on first call, then returns `getPluginContributions` from core.
- **Acceptance:**
  - [ ] The first call boots plugins and engines before reading contributions.
  - [ ] The response carries paletteActions and dashboardWidgets.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/plugins/contributions/route.ts` shipped.
- **Dependencies:** `@/lib/plugins`; `@/server/engine`; core plugin registry.
- **Notes:** Consumed by the command palette (PLAT-1401) and dashboard.
