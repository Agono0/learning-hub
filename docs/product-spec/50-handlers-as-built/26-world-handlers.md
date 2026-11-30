# 50.26 World handlers (AS-BUILT)

FINAL: Batch 1 final. As-built docs with code-read grounding; unverified notes remain as stated.

Header: read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/world/**`. These routes back the 3D low-poly forest world and its study-coin economy; they all act on the single local user `'default'`. No inventory entries in `26-local-sync-device-discovery/` (checked 215 to 232). Nothing here was run; every rule was read in code.

### WRL-101 World state in one read

- **Parent / sub-features:** WRL (world handlers). Children: WRL-102..107.
- **What it does:** `GET /api/world/state` returns the avatar, the study coin balance, the forest plots (up to 100) and the world settings in one response.
- **Rules and edge cases:**
  1. Read-only, no params; the world page's bootstrap call.
  2. The plot cap here is 100, while WRL-104's own list endpoint defaults to the same and allows 200 (flagged inconsistency, harmless: the page re-queries).
- **Data:** reads avatar, coins, plots, settings.
- **API and events:** `GET /api/world/state`. No events.
- **UI:** the world page.
- **Repo placement:** `apps/web/src/server/handlers/world/state/route.ts`; `getUserAvatar`, `getCoinBalance`, `getForestPlots`, `getWorldSettings` in `packages/db`.
- **Dependencies:** WRL-102..105.
- **Acceptance:**
  - [ ] The response needs no second call to render the world.
- **Test plan:** handler test for the response shape.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the plot-cap difference is flagged.
- **Arabic and RTL:** no direction-specific behavior; the world is visual.

### WRL-102 Equipping the avatar

- **Parent / sub-features:** WRL. Parent WRL-101.
- **What it does:** `GET /api/world/avatar` returns the avatar; `POST` equips a character, head, hand, companion or skin.
- **Rules and edge cases:**
  1. Every equip validates against the UNLOCKED lists first: an unknown character, accessory or companion answers 400 naming the item.
  2. `equippedSkin` is the exception: it is applied WITHOUT an unlock check (flagged for the owner; every other slot validates).
  3. Slots take null (unequip) via explicit nulls; `characterId` and `equippedSkin` ignore empty values rather than clearing.
  4. Everything is stored under the single user `'default'`.
- **Data:** reads and writes the avatar row.
- **API and events:** `GET` and `POST /api/world/avatar`. No events.
- **UI:** the avatar customization screen.
- **Repo placement:** `apps/web/src/server/handlers/world/avatar/route.ts`; `getUserAvatar`, `updateUserAvatar` in `packages/db`.
- **Dependencies:** WRL-103 (the market unlocks items).
- **Acceptance:**
  - [ ] Equipping a locked accessory is 400.
  - [ ] `equippedHead: null` unequips.
- **Test plan:** handler tests per slot.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the skin gap is flagged.
- **Arabic and RTL:** item names pass through unchanged.

### WRL-103 The market: browse and buy with study coins

- **Parent / sub-features:** WRL. Parent WRL-101.
- **What it does:** `GET /api/world/market` returns the catalog and the coin balance; `POST` purchases one item.
- **Rules and edge cases:**
  1. Coins are study-earned only (WRL-106, WRL-107): no real money touches this route.
  2. The purchase body is `{ itemId }`; the repo decides price, affordability and duplicates, and the response returns the updated avatar, the transaction and the fresh balance.
  3. The balance is re-read after the purchase rather than derived from the transaction, so a concurrent earn shows correctly.
- **Data:** reads the catalog and balance; writes the transaction and the avatar unlocks.
- **API and events:** `GET` and `POST /api/world/market`. No events.
- **UI:** the market screen.
- **Repo placement:** `apps/web/src/server/handlers/world/market/route.ts`; `getMarketCatalog`, `getCoinBalance`, `purchaseMarketItem` in `packages/db`.
- **Dependencies:** WRL-102 (unlocks land here).
- **Acceptance:**
  - [ ] An unaffordable item leaves the balance untouched (repo refusal).
- **Test plan:** handler test for the purchase response shape.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** item names pass through unchanged.

### WRL-104 Planting trees

- **Parent / sub-features:** WRL. Parent WRL-101.
- **What it does:** `GET /api/world/plots` lists planted trees; `POST` plants one.
- **Rules and edge cases:**
  1. The species must be unlocked first: a locked `treeType` answers 400.
  2. Coordinates are optional: without them the tree lands procedurally around the diorama circle using the golden angle (index times 137.5 degrees, radius growing with the square root of the index), so the forest fills in evenly with no overlaps.
  3. `growthStage` defaults to `mature` (the world grows trees on focus completion, so a manual plant is a finished tree); `durationMinutes` defaults to 25.
  4. The list takes `limit` (default 100, max 200) through the shared `queryLimit` helper.
  5. A plot can link back to its `focusSessionId` (nullable string).
- **Data:** reads and writes forest plots.
- **API and events:** `GET` and `POST /api/world/plots?limit=`. No events.
- **UI:** the forest view.
- **Repo placement:** `apps/web/src/server/handlers/world/plots/route.ts`; `getForestPlots`, `addForestPlot`, `getUserAvatar` in `packages/db`; `queryLimit` in `apps/web/src/lib/query-params.ts`.
- **Dependencies:** FOC (focus sessions plant trees through the world flow).
- **Acceptance:**
  - [ ] Two trees planted without coordinates never share a spot.
- **Test plan:** handler tests for the unlock check and the placement math.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WRL-105 World settings

- **Parent / sub-features:** WRL. Parent WRL-101.
- **What it does:** `GET /api/world/settings` returns the world preferences; `POST` patches them.
- **Rules and edge cases:**
  1. Five enum fields, all optional: `viewMode` (diorama, third_person, hybrid), `timerTheme` (tree, hourglass, campfire, clockwork, crystal), `integrationMode` (dedicated, focus_embedded, hud_modal), `soundscape` (none, birds, rain, fire, wind), `lowPolyQuality` (high, medium, low).
  2. Strict enums: an unknown value is a 400, not a silent default.
  3. The response returns the full updated settings.
- **Data:** reads and writes the settings row.
- **API and events:** `GET` and `POST /api/world/settings`. No events.
- **UI:** the world settings sheet.
- **Repo placement:** `apps/web/src/server/handlers/world/settings/route.ts`; `getWorldSettings`, `updateWorldSettings` in `packages/db`.
- **Dependencies:** WRL-101.
- **Acceptance:**
  - [ ] `soundscape: 'lofi'` is 400.
- **Test plan:** handler test per enum.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.

### WRL-106 Verifying a focus block and minting coins

- **Parent / sub-features:** WRL (anti-cheat coin minting).
- **What it does:** `POST /api/world/verify/focus` validates a completed focus block's telemetry and mints study coins when it passes.
- **Rules and edge cases:**
  1. The body is self-reported telemetry: `plannedMinutes`, `actualSeconds`, `heartbeatsCount`, `completedWithoutExit`. Core `verifyFocusSessionForCoins` decides validity and the award.
  2. Only a valid check with a positive award writes a transaction (reason `verified_focus_block`, reference `focus_<timestamp>`); the response always carries `valid`, `coinsAwarded`, the current balance and the reason string.
  3. The reference id is a timestamp, not a session id: the same session submitted twice mints twice unless core's checks catch it (flagged for the owner).
- **Data:** writes coin transactions.
- **API and events:** `POST /api/world/verify/focus`. No events.
- **UI:** the focus completion flow.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/focus/route.ts`; `verifyFocusSessionForCoins` in `packages/core/world`; `recordCoinTransaction`, `getCoinBalance` in `packages/db`.
- **Dependencies:** WRL-103, FOC-102.
- **Acceptance:**
  - [ ] `completedWithoutExit: false` mints nothing.
- **Test plan:** handler tests over the core verdicts.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described; the replay window is flagged.
- **Arabic and RTL:** no direction-specific behavior.

### WRL-107 Verifying a review and minting coins

- **Parent / sub-features:** WRL. Sibling WRL-106.
- **What it does:** `POST /api/world/verify/review` validates one card review's telemetry and mints study coins when it passes.
- **Rules and edge cases:**
  1. The body is `{ cardId, elapsedMs, rating }` (rating 1 to 4); the handler feeds the repo's last-5-minutes review coin earnings into core `verifyReviewForCoins`, so the rate cap is enforced inside the verdict.
  2. A valid positive award writes a transaction (reason `verified_review`, reference the card id); the response mirrors WRL-106's shape.
  3. The same card id can legitimately earn again on later reviews; the 5-minute earnings window is the throttle.
- **Data:** reads recent earnings; writes coin transactions.
- **API and events:** `POST /api/world/verify/review`. No events.
- **UI:** the review flow.
- **Repo placement:** `apps/web/src/server/handlers/world/verify/review/route.ts`; `verifyReviewForCoins` in `packages/core/world`; `getRecentCoinEarnings5m`, `recordCoinTransaction`, `getCoinBalance` in `packages/db`.
- **Dependencies:** WRL-103, RVQ (the review pipeline).
- **Acceptance:**
  - [ ] Earnings over the 5-minute cap mint nothing but still answer 200.
- **Test plan:** handler tests for the cap and the verdict passthrough.
- **Sources:** the route file (read).
- **Baseline:** [x] works as described.
- **Arabic and RTL:** no direction-specific behavior.
