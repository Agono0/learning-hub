# Platform: worklog export and world routes (market, plots, settings, state)

**Status:** reachable - `apps/web/src/server/handlers/tasks-worklog/export/route.ts` exists and the import graph reaches it; `apps/web/tests/tasks-readonly-routes-safety.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{tasks-worklog/export,world/market,world/plots,world/settings,world/state}/route.ts` (read this session).

### PLAT-1530 Tasks worklog export route contract

- **What it does:** tasks-worklog/export/route.ts (49 lines) is `GET /api/tasks-worklog/export?from=&to=`: a CSV export of tracked sessions.
- **Repo placement:** `apps/web/src/server/handlers/tasks-worklog/export/route.ts`.
- **Rules:**
  - One row per session with columns `task_id,title,day,minutes,source,started_at`; RFC 4180 quoting on the title; served as a `text/csv` attachment; the export button and inline corrections consume the same log source.
  - The header references the repo's S3-18 and S3-28 ticket labels, recorded descriptively.
- **Acceptance:**
  - [ ] Titles with commas or quotes survive RFC 4180 quoting.
  - [ ] Content type is text/csv attachment.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-worklog/export/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` time-log repos.
- **Notes:** Same source as PLAT-1529.

### PLAT-1531 World market route contract

- **What it does:** world/market/route.ts (33 lines) browses marketplace items and purchases using verified study coins.
- **Repo placement:** `apps/web/src/server/handlers/world/market/route.ts`.
- **Rules:**
  - Purchases validate an itemId and go through `purchaseMarketItem` against the coin balance; only verified coins (minted in PLAT-1535 and PLAT-1536) spend here.
- **Acceptance:**
  - [ ] Purchases debit the verified coin balance.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/market/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` market and coin repos.
- **Notes:** Wallet-bearing in-world: coins are earned, not bought.

### PLAT-1532 World plots route contract

- **What it does:** world/plots/route.ts (65 lines) plants and queries trees in the 3D low-poly forest world.
- **Repo placement:** `apps/web/src/server/handlers/world/plots/route.ts`.
- **Rules:**
  - Planting takes a treeType plus optional growthStage enum (sapling, growing, mature, withered); queries read plots with a limit.
- **Acceptance:**
  - [ ] growthStage validates against the enum.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/plots/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` forest repos.
- **Notes:** Trees visualize accumulated verified work.

### PLAT-1533 World settings route contract

- **What it does:** world/settings/route.ts (32 lines) stores user preferences for the 3D world, camera mode, timer theme, and integration.
- **Repo placement:** `apps/web/src/server/handlers/world/settings/route.ts`.
- **Rules:**
  - PATCH validates enums: viewMode (diorama, third_person, hybrid), timerTheme (tree, hourglass, campfire, clockwork, crystal), integrationMode (dedicated, focus_embedded, hud_modal).
- **Acceptance:**
  - [ ] All three enums reject unknown values.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/settings/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` world settings.
- **Notes:** HUD embedding ties to DISC-886's family.

### PLAT-1534 World state route contract

- **What it does:** world/state/route.ts (20 lines) returns the 3D world state in one response: avatar, study coin balance, plots, settings.
- **Repo placement:** `apps/web/src/server/handlers/world/state/route.ts`.
- **Rules:**
  - One GET aggregates the four repos for the default user, with plots capped at 100.
- **Acceptance:**
  - [ ] One roundtrip returns all four sections.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/world/state/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` world repos.
- **Notes:** Bootstraps the world canvas in DISC-889's family.
