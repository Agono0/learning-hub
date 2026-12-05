# 07.394 Design marketplace: the forest timer that plants a tree when it ends

**Status:** reachable - `apps/web/app/world/page.tsx` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The timer and `handleSessionComplete` are in `apps/web/app/world/page.tsx` (lines 138 to 282), the plot route is `apps/web/src/server/handlers/world/plots/route.ts`, and the store calls are `addForestPlot` and `getForestPlots` in `packages/db/src/repos/world.ts`. The coin checks the timer calls are MKT-39200, and the world settings are MKT-39300.

### MKT-39400 A tree planted whether or not the coins were paid

- **Parent / sub-features:** child of MKT-38700, children MKT-39400.1 (the order), MKT-39400.2 (the outcome), MKT-39400.3 (limits)
- **What it does:** Records the steps the timer takes at its end, and sets what each depends on.
- **Rules and edge cases:**
  - 1. At the end the page posts the focus claim, then plants a tree, then reloads the world state, then shows one toast.
  - 2. The tree is planted whether the claim was valid or not, because the page never reads `valid` from the reply.
  - 3. A refused claim shows "You earned +0 Study Coins and planted a new tree", as the toast reads `coinsAwarded` from the reply.
  - 4. The spec sets the planting as independent of coins, and the toast gives the true amount and the reason when the amount is 0.
  - 5. A failure of the claim call stops the whole chain, so no tree is planted and the person sees nothing but a console line.
  - 6. A failure shows a danger toast naming which step failed, and a planted tree is never undone.
  - 7. A test refuses the claim and finds the tree planted and a toast with the reason.
- **Data:** the coin ledger row and the forest plot row.
- **API and events:** `POST /api/world/verify/focus`, `POST /api/world/plots`, `GET /api/world/state`.
- **UI:** the world page toast; states: paid, refused, failed.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39200.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Planting independent of coins.
  - [ ] True amount and reason in the toast.
  - [ ] Failure shown by step.
  - [ ] No undo of a planted tree.
- **Test plan:** component test (refused claim, failed claim), manual script (finish a one minute block with the server down).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` `handleSessionComplete` runs the three calls in that order and toasts `coinsAwarded`; `[ ]` it does not read `res.valid`, and its catch only calls `console.error`, so a failure shows nothing, at commit 37105ab.
- **Arabic and RTL:** The toast words are translated.

### MKT-39401 A claim the page writes for itself

- **Parent / sub-features:** child of MKT-39400, children MKT-39401.1 (the numbers), MKT-39401.2 (the exit), MKT-39401.3 (limits)
- **What it does:** Records the numbers the page sends at the end, and sets what a person who stopped early gets.
- **Rules and edge cases:**
  - 1. The claim says `actualSeconds` equal to planned minutes times 60, so it never differs from the plan, as the code sets it.
  - 2. The claim says `completedWithoutExit: true` always, because the timer has no exit path that sends it.
  - 3. The heartbeats are the minute ticks counted, with a floor of 1, so a short block always has one.
  - 4. A reset or a new duration clears the heartbeats and the timer and sends nothing, so no coin and no tree come from an abandoned block.
  - 5. The claim is not checked against the clock time between start and end, which is MKT-39200's rule 2 and is not repeated here.
  - 6. Pausing the timer stops the heartbeat ticker too, so a long pause gives the block fewer heartbeats than seconds.
  - 7. A test pauses for ten minutes in a 25 minute block and finds the claim refused for low heartbeats.
- **Data:** none stored beyond the ledger row.
- **API and events:** `POST /api/world/verify/focus`.
- **UI:** the timer controls; states: running, paused, reset.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39400.
- **Acceptance:**
  - [ ] Numbers as the page sets them.
  - [ ] Exit sends nothing.
  - [ ] Pause lowers heartbeats.
  - [ ] Heartbeat floor of 1 stated.
  - [ ] Reset sends nothing.
- **Test plan:** component test (pause, reset), unit (the heartbeat arithmetic against 75 seconds).
- **Sources:** `apps/web/app/world/page.tsx`, `packages/core/src/world/verification.ts`.
- **Baseline:** `[x]` the claim body holds `plannedMinutes`, `actualSeconds: plannedMinutes * 60`, `heartbeatsCount: Math.max(1, heartbeats)` and `completedWithoutExit: true`, and the heartbeat interval is 60000 ms inside the effect that runs while `timerRunning`; `[ ]` the check wants one heartbeat per 75 seconds from 120 seconds, and a 25 minute block gives 25 ticks against 20 needed, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39402 The species is the first one unlocked

- **Parent / sub-features:** child of MKT-39400, children MKT-39402.1 (the pick), MKT-39402.2 (the route check), MKT-39402.3 (limits)
- **What it does:** Records how the tree species is chosen, and sets how a person picks it.
- **Rules and edge cases:**
  - 1. The page plants `unlockedTrees[0]` or `tree_oak` when the list is empty, as the code does.
  - 2. A person who unlocked a rarer tree still gets the first in the list each time.
  - 3. The world page lets the person pick the species for the next block, kept in the page and saved with the timer theme.
  - 4. The route refuses a species that is not unlocked, with the reply "Tree species X is not unlocked", as the route does now.
  - 5. A species that is the default `tree_oak` must be in the unlocked list, or the route refuses the fallback too.
  - 6. The duration is sent as `durationMinutes` and the route accepts whole numbers above 0 only.
  - 7. A test unlocks two species, picks the second, and finds a plot of the second.
- **Data:** the unlocked trees list and the plot's tree type.
- **API and events:** `POST /api/world/plots`.
- **UI:** the world page species picker; states: one species, many.
- **Repo placement:** `apps/web/app/world/page.tsx` and `apps/web/src/server/handlers/world/plots/route.ts`.
- **Dependencies:** MKT-39400.
- **Acceptance:**
  - [ ] Picker present.
  - [ ] Pick used.
  - [ ] Route check kept.
  - [ ] Default must be unlocked.
  - [ ] Duration whole and positive.
- **Test plan:** route test (a locked species, a good one), manual script (unlock a second tree and finish a block).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/src/server/handlers/world/plots/route.ts`.
- **Baseline:** `[x]` the route refuses a `treeType` missing from `avatar.unlockedTrees` with status 400; `[ ]` the page reads `worldState?.avatar.unlockedTrees[0] || 'tree_oak'` and has no picker, and whether `tree_oak` is in a fresh avatar's unlocked list is not read in this pass, at commit 37105ab.
- **Arabic and RTL:** The species names are translated.

### MKT-39403 Where the trees stand after fifty

- **Parent / sub-features:** child of MKT-39400, children MKT-39403.1 (the spiral), MKT-39403.2 (the cap), MKT-39403.3 (limits)
- **What it does:** Records how the route places a new tree and what happens once the forest is large.
- **Rules and edge cases:**
  - 1. A tree with no position is placed on a golden angle spiral, at angle `index * 137.5` degrees and radius `4 + sqrt(index) * 2.5`.
  - 2. The index is the number of existing plots, read with a limit of 50, so it stops at 50.
  - 3. From the 51st tree on, every new tree gets the same spot as the 50th, and they stand on each other.
  - 4. The count for the index comes from a count of all plots and not from a list capped at 50.
  - 5. The plots list for drawing returns the newest 100, up to 200, so older trees drop off the scene while they stay in the store.
  - 6. A stage given by the caller is kept, and the default stage is `mature`, so a new tree stands full grown at once.
  - 7. A test plants 60 trees and finds 60 different positions.
- **Data:** the forest plot rows.
- **API and events:** `GET` and `POST /api/world/plots`.
- **UI:** the 3D forest; states: few trees, many.
- **Repo placement:** `apps/web/src/server/handlers/world/plots/route.ts` and `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39402.
- **Acceptance:**
  - [ ] Spiral formula kept.
  - [ ] Index from the true count.
  - [ ] 60 trees, 60 spots.
  - [ ] Draw limit stated.
  - [ ] Default stage stated.
- **Test plan:** route test (60 plantings), manual script (plant 55 trees and look at the scene).
- **Sources:** `apps/web/src/server/handlers/world/plots/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the route computes angle and radius from `index = existing.length` where `existing = getForestPlots('default', 50)`, defaults the stage to `mature`, and `queryLimit(url.searchParams, 100, 200)` bounds the list; `[ ]` the index stops at 50, so later trees share a position, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-39404 Limits of the forest timer

- **Parent / sub-features:** child of MKT-39400, children MKT-39404.1 (the limits), MKT-39404.2 (the timer), MKT-39404.3 (checks)
- **What it does:** Holds the limits of the timer on the world page.
- **Rules and edge cases:**
  - 1. The timer counts seconds with an interval, so a hidden tab that the browser slows makes the block longer than its plan, and the claim does not know.
  - 2. The end handler is called from inside the state update, so a development build that runs updaters twice could plant two trees, and the spec asks for the call to move out of the updater.
  - 3. The page does not save the running timer, so a reload loses the block.
  - 4. The focus page's Max Focus is a different feature with its own record, and this timer does not count there.
  - 5. A plot carries a null `focusSessionId`, so a tree is not linked to any session in the history.
  - 6. The forest and its coins use no paid service.
  - 7. A test ends a block under a strict mode render and finds one tree.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the world page timer.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39400.
- **Acceptance:**
  - [ ] Slow tab stated.
  - [ ] One tree per block.
  - [ ] Reload loss stated.
  - [ ] Max Focus kept apart.
  - [ ] Session link stated.
- **Test plan:** component test under strict mode, manual script (reload at minute 3 of a block).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` `handleSessionComplete()` is called inside the `setSecondsLeft` updater when `prev <= 1`, and the plant call sends `durationMinutes` and no session id; the double call under strict mode is the spec's reasoning about React and was not run, at commit 37105ab.
- **Arabic and RTL:** The timer digits follow the reader's digits.
