# 07.398 Design marketplace: the world page load, the ticker and a heartbeat count frozen at start

**Status:** reachable - `apps/web/app/world/page.tsx` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page is `apps/web/app/world/page.tsx`: the load effect, the ticker effect and `handleSessionComplete`. The state route is `apps/web/src/server/handlers/world/state/route.ts` (20 lines) with `getUserAvatar`, `getWorldSettings`, `getForestPlots` and `getCoinBalance` in `packages/db/src/repos/world.ts`. The focus check is `verifyFocusSessionForCoins` in `packages/core/src/world/verification.ts`. The claim body, the species and the fifty tree view are in `394-the-forest-timer-that-plants-a-tree-when-it-ends.md` (MKT-39400 to MKT-39404) and are not repeated here. The route contract line is in the 25 lane (`224-world-routes.md`). Every claim below is a reading of the code and was not run.

### MKT-39800 A heartbeat count that the ticker reads at the moment the timer starts

- **Parent / sub-features:** child of MKT-39401, children MKT-39800.1 (the closure), MKT-39800.2 (the check), MKT-39800.3 (the result)
- **What it does:** Records that the page may send the heartbeat count as it was when the timer started, and sets that the count sent is the count at the end.
- **Rules and edge cases:**
  - 1. The ticker effect depends on `[timerRunning]` only. Its interval callback calls `handleSessionComplete`, the function of the render in which the effect ran. That function reads the `heartbeats` state of that render.
  - 2. At the first start after a reset or a new duration, `heartbeats` is 0 (both handlers set it to 0). The minute ticks raise the state, but the callback keeps the old function. So the body sent at the end holds `Math.max(1, 0)`, which is 1.
  - 3. The check needs one heartbeat per 75 seconds of `actualSeconds` once that is 120 or more. A 25 minute block needs 20, and 1 is below it, so the answer is invalid with the reason "Insufficient active focus heartbeats (1 < 20)" and 0 coins.
  - 4. If this reading holds, a full uninterrupted block of 3 minutes or more is never paid. The coins in the shop could then be earned only through reviews (the review claim). This was not run, and a test is the way to settle it.
  - 5. A pause and resume changes the count the callback sees (the value at the resume), so a session with a pause is the one case that sends more than 1.
  - 6. The end handler reads the latest count from a ref that the minute tick updates, so the value sent is the real count.
  - 7. A test runs a 3 minute block with fake timers and reads the posted body.
- **Data:** `heartbeatsCount` in the claim body.
- **API and events:** `POST /api/world/verify/focus`.
- **UI:** the timer on the world page.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39401, MKT-39400.
- **Acceptance:**
  - [ ] The count sent equals the count at the end.
  - [ ] A full 25 minute block is valid when nothing was skipped.
  - [ ] A block with a long pause is still refused.
  - [ ] The floor of 1 is stated.
  - [ ] A fake timer test posts the real count.
- **Test plan:** component test (fake timers, 25 minutes, read the body), unit (the verifier with 20 and 1 heartbeats).
- **Sources:** `apps/web/app/world/page.tsx`, `packages/core/src/world/verification.ts`, `apps/web/src/server/handlers/world/verify/focus/route.ts`.
- **Baseline:** `[x]` the effect's dependency list, the zero reset, the `Math.max(1, heartbeats)` and the verifier's 75 second rule as read; `[ ]` a ref for the count, and any run showing what the page really posts.
- **Arabic and RTL:** None. The toast text is translated.

### MKT-39801 A completion that runs inside a state updater

- **Parent / sub-features:** child of MKT-39800, children MKT-39801.1 (the updater), MKT-39801.2 (the double run), MKT-39801.3 (the guard)
- **What it does:** Sets where the end of a block is handled, since the page calls it from inside the function passed to `setSecondsLeft`.
- **Rules and edge cases:**
  - 1. When the counter reaches its last second, the updater clears the interval, stops the timer, calls `handleSessionComplete()` and returns 0. The call is a network write made inside an updater.
  - 2. React expects an updater to be pure. In a development build with strict mode on, updaters may run twice, which could post two claims and plant two trees. Whether strict mode is on in this app was not read, and the production build runs once.
  - 3. The interval is cleared inside the updater and again by the effect cleanup when the timer stops. A tick that was already queued before the clear could still reach the updater, which was not shown to happen.
  - 4. The end is handled in an effect that watches the counter at 0 while the timer was running, with a ref that marks the block as sent.
  - 5. A second call within a block is ignored by the ref, and the ref is cleared on reset and on a new duration.
  - 6. The route has no key to tell two claims of one block apart. It stamps `focus_` and the time as the reference, so two posts are two payments (MKT-39400 covers the missing link to a session).
  - 7. A test renders the page in strict mode and counts posts at the end of a block.
- **Data:** a sent flag in a ref.
- **API and events:** `POST /api/world/verify/focus`, `POST /api/world/plots`.
- **UI:** the timer.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39800.
- **Acceptance:**
  - [ ] The end runs once per block.
  - [ ] No network call is made inside an updater.
  - [ ] A late tick does not post again.
  - [ ] The flag clears on reset.
  - [ ] A strict mode test counts one post.
- **Test plan:** component test (strict mode wrapper, fake timers), integration (post twice and read the ledger).
- **Sources:** `apps/web/app/world/page.tsx`, `apps/web/src/server/handlers/world/verify/focus/route.ts`.
- **Baseline:** `[x]` the call inside the updater, the missing guard and the time stamped reference as read; `[ ]` an effect with a ref, and a check of strict mode in the Next config (not read).
- **Arabic and RTL:** None.

### MKT-39802 A load that drops the forest when the shop fails

- **Parent / sub-features:** child of MKT-39800, children MKT-39802.1 (the order), MKT-39802.2 (the message), MKT-39802.3 (the tabs)
- **What it does:** Sets how the page loads its state, since the two reads share one try block and run in order.
- **Rules and edge cases:**
  - 1. The load reads `/api/world/state`, waits, then reads `/api/world/market`, and only then stores the state. A failure in the second read throws before the state is stored, so a good state is lost.
  - 2. The catch sets `loadError`, and the red box says "The forest state and marketplace could not be loaded", which is right when either fails and wrong about the one that worked.
  - 3. The box says the controls below still work and sync once the backend is back. No code found queues anything to sync, and the timer's end would post to a down backend and only log the failure.
  - 4. After a failure `worldState` stays null. The plots tab checks `worldState?.plots.length === 0`, which is false for null, and so draws an empty grid with no empty state and no error line.
  - 5. The two reads run together, and each result is stored on its own, so a shop failure leaves the forest and the balance visible.
  - 6. The box names the part that failed and offers a retry. Its "sync" sentence is removed or built.
  - 7. A test fails the market read and finds the forest tab still filled.
- **Data:** `worldState`, `catalog`, `loadError`.
- **API and events:** `GET /api/world/state`, `GET /api/world/market`.
- **UI:** the red box and the three tabs; states: loading, loaded, one failed, both failed.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39800.
- **Acceptance:**
  - [ ] The reads run together and are stored apart.
  - [ ] The message names the failed part.
  - [ ] A retry exists.
  - [ ] The plots tab shows a state for null.
  - [ ] No promise of a sync that does not exist.
- **Test plan:** component test (reject each read in turn), manual script (block the market route in the browser).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the sequence, the single try block, the callout text and the null check on the plots tab as read; `[ ]` parallel reads, a named failure, a retry and a null state for the tab.
- **Arabic and RTL:** The tab labels and the box text are translated.

### MKT-39803 A read of the world that writes three rows

- **Parent / sub-features:** child of MKT-39802, children MKT-39803.1 (the creation), MKT-39803.2 (the balance), MKT-39803.3 (the user)
- **What it does:** Sets what the state route may create and how it gets the balance.
- **Rules and edge cases:**
  - 1. A GET creates a default avatar (character `char_apprentice`, the oak and pine trees unlocked, a default skin) and default settings (hybrid view, tree timer, dedicated mode, no sound, high quality) when none exist. A read is a write on first use.
  - 2. The route has no user. It passes the literal `default` to all four reads, so the world is one per install, as the other world routes are.
  - 3. The balance is the `balance_after` of the newest ledger row by id, or 0 when there is none. It is not a sum. Two writes at once could each read the same last row, and which commits last decides the balance (unverified, the ledger writer was not read here).
  - 4. The plots come newest first with a limit of 100, passed through `rowLimit`, which keeps the number finite.
  - 5. The route answers `ok: true` with the four parts and no version or time stamp, so a page cannot tell a stale answer from a new one.
  - 6. The first write is stated in the spec, with the default values listed, and a test checks them.
  - 7. The reply carries `balance` as an integer and the page's purchase check (`balance >= price`) reads it, so the page and the server can disagree for a moment after a purchase on another tab.
- **Data:** the default avatar and settings rows.
- **API and events:** `GET /api/world/state`.
- **UI:** the page header coins, the tabs and the scene.
- **Repo placement:** `apps/web/src/server/handlers/world/state/route.ts`, `packages/db/src/repos/world.ts`.
- **Dependencies:** MKT-39802.
- **Acceptance:**
  - [ ] The defaults are listed and tested.
  - [ ] A first GET creates both rows once.
  - [ ] The balance rule is written down.
  - [ ] The plot limit is stated.
  - [ ] Two tabs agree after a purchase.
- **Test plan:** integration (an empty database, two GETs), unit (the balance with no rows and with two rows).
- **Sources:** `apps/web/src/server/handlers/world/state/route.ts`, `packages/db/src/repos/world.ts`.
- **Baseline:** `[x]` the lazy creation, the default values, the newest row balance and the limit of 100 as read; `[ ]` a version field and a check of concurrent writes.
- **Arabic and RTL:** The balance uses locale digits.

### MKT-39804 Limits of the world page load and ticker

- **Parent / sub-features:** child of MKT-39803, children MKT-39804.1 (the clock), MKT-39804.2 (reload), MKT-39804.3 (scope)
- **What it does:** Holds the limits of the page timer and its load.
- **Rules and edge cases:**
  - 1. The countdown is one second `setInterval` ticks, not a clock difference. A background tab may run the interval slowly, so a block can last longer than its plan on the wall clock. The claim still says the full plan was done (MKT-39401).
  - 2. A reload or a closed tab loses the block. The timer state is not stored, and no open session row exists (the focus page restores one, this page does not).
  - 3. The page does not use the focus session store or the Max Focus lock, so a block here is outside the friction rules (AMB-900 family).
  - 4. The page sets its theme, view and sound from the settings once on load, and the later changes are written by the settings route.
  - 5. The claim and the planting are two requests. A failure between them leaves coins without a tree or the reverse (MKT-39400).
  - 6. The page's console error on a failed completion shows no message to the person, so a failed block ends with no toast.
  - 7. No claim is made about the numbers in a real run, as nothing was run.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the timer and toasts.
- **Repo placement:** `apps/web/app/world/page.tsx`.
- **Dependencies:** MKT-39803.
- **Acceptance:**
  - [ ] A clock difference drives the count.
  - [ ] A reload keeps an open block, or the spec says it does not.
  - [ ] A failed end shows a message.
  - [ ] The outside of the lock is stated.
  - [ ] No claim without a run.
- **Test plan:** component test (a failed post, a reload in the middle), manual script (leave the tab hidden for ten minutes).
- **Sources:** `apps/web/app/world/page.tsx`.
- **Baseline:** `[x]` the one second interval, the missing storage of the timer and the console only error as read; `[ ]` a clock based count, a restore and a visible failure.
- **Arabic and RTL:** None.
