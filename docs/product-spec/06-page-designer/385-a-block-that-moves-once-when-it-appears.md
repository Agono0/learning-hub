# 06.385 Page designer: a block that moves once when it appears

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user gives a fixed height is DSG-38400, a page used with a keyboard only is DSG-38300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38500 A block that moves once when it appears

- **Parent / sub-features:** child of DSG-38400, children DSG-38500.1 (the motion), DSG-38500.2 (the user), DSG-38500.3 (limits)
- **What it does:** Lets the user make a block slide in once as a reader scrolls to it, and never repeats the motion on the same visit.
- **Rules and edge cases:**
  - 1. A user picks a slide-in for a block, on the rule in DSG-38400.
  - 2. The app never repeats the motion on the same visit, on the rule in DSG-38504.
  - 3. A user who picks it sees the motion named, on the rule in DSG-38500.
  - 4. The app never hides the block's words while it moves, on the rule in DSG-38500.
  - 5. A reader who scrolls to it sees it settle in under a second, on the rule in DSG-38502.
  - 6. The app never delays a reader from reading, on the rule in DSG-38504.
  - 7. A user who removes the motion finds the block still, on the rule in DSG-38501.
- **Data:** the block's own motion setting.
- **API and events:** none.
- **UI:** the block settings panel; states: slide-in chosen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Slides in once.
  - [ ] No repeat.
  - [ ] Motion named.
  - [ ] Words visible.
  - [ ] Removing works.
- **Test plan:** unit (motion path), manual script (scroll to a block twice).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block motion.
- **Arabic and RTL:** The slide starts from the reading side.

### DSG-38501 A reader who asks for less motion

- **Parent / sub-features:** child of DSG-38500, children DSG-38501.1 (the setting), DSG-38501.2 (the reader), DSG-38501.3 (limits)
- **What it does:** Shows the block still when the reader's device asks for less motion, and never plays the slide-in anyway.
- **Rules and edge cases:**
  - 1. A reader whose device asks for less motion sees the block still, on the rule in DSG-38400.
  - 2. The app never plays the slide-in anyway, on the rule in DSG-38504.
  - 3. A reader who has it set sees the block in place at once, on the rule in DSG-38501.
  - 4. The app never tells the reader a motion was skipped, on the rule in DSG-38501.
  - 5. A user previewing sees the setting honoured too, on the rule in DSG-38502.
  - 6. The app never overrides the device with a page setting, on the rule in DSG-38504.
  - 7. A reader who changes the device setting sees the page follow, on the rule in DSG-38500.
- **Data:** the device's own motion setting.
- **API and events:** none.
- **UI:** the page view; states: motion skipped.
- **Repo placement:** `apps/web/app/globals.css` for motion rules.
- **Dependencies:** DSG-38500.
- **Acceptance:**
  - [ ] Block still.
  - [ ] Never plays.
  - [ ] In place at once.
  - [ ] Preview agrees.
  - [ ] Follows the device.
- **Test plan:** unit (skip path), manual script (turn on reduced motion and open a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds page styles at commit 37105ab and no rule covers a motion skipped by the device.
- **Arabic and RTL:** Direction independent.

### DSG-38502 A block already in view when the page opens

- **Parent / sub-features:** child of DSG-38500, children DSG-38502.1 (the first screen), DSG-38502.2 (the reader), DSG-38502.3 (limits)
- **What it does:** Shows a block at the top of the page without motion, and never leaves it blank while it waits to slide.
- **Rules and edge cases:**
  - 1. A block in view at load shows in place, on the rule in DSG-38400.
  - 2. The app never leaves it blank while it waits, on the rule in DSG-38504.
  - 3. A reader who opens the page sees the words at once, on the rule in DSG-38502.
  - 4. The app never plays the motion for it later, on the rule in DSG-38502.
  - 5. A user who sets it sees the first-screen rule named, on the rule in DSG-38503.
  - 6. The app never counts a block in view as scrolled to, on the rule in DSG-38504.
  - 7. A reader who scrolls away and back sees it still, on the rule in DSG-38501.
- **Data:** the block's own place.
- **API and events:** none.
- **UI:** the page view; states: in view at load.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38500.
- **Acceptance:**
  - [ ] In place.
  - [ ] Never blank.
  - [ ] Words at once.
  - [ ] No later motion.
  - [ ] Still on return.
- **Test plan:** unit (first screen path), manual script (open a page with a motion block at the top).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block in view at load.
- **Arabic and RTL:** Direction independent.

### DSG-38503 A page where every block moves

- **Parent / sub-features:** child of DSG-38500, children DSG-38503.1 (the count), DSG-38503.2 (the user), DSG-38503.3 (limits)
- **What it does:** Warns the user when most blocks on a page move, and never blocks the choice.
- **Rules and edge cases:**
  - 1. A user who sets motion on most blocks sees a warning, on the rule in DSG-38400.
  - 2. The app never blocks the choice, on the rule in DSG-38504.
  - 3. A user who sees it reads that a busy page tires readers, on the rule in DSG-38503.
  - 4. The app never removes a motion on its own, on the rule in DSG-38503.
  - 5. A user who keeps them sees the warning once, on the rule in DSG-38502.
  - 6. The app never shows the warning to readers, on the rule in DSG-38504.
  - 7. A user who removes some sees the warning go, on the rule in DSG-38501.
- **Data:** the page's own motion count.
- **API and events:** none.
- **UI:** the page designer; states: warning shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38500.
- **Acceptance:**
  - [ ] Warning shown.
  - [ ] Choice free.
  - [ ] Reason named.
  - [ ] Nothing removed.
  - [ ] Warning goes.
- **Test plan:** unit (count path), manual script (set motion on every block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a warning for many moving blocks.
- **Arabic and RTL:** Direction independent.

### DSG-38504 Limits of a block that moves once

- **Parent / sub-features:** child of DSG-38500, children DSG-38504.1 (the limits), DSG-38504.2 (the user), DSG-38504.3 (checks)
- **What it does:** Holds the limits for block motion, and never lets one case widen what the app plays.
- **Rules and edge cases:**
  - 1. A block that moves follows the limits here, on the rule in DSG-38400.
  - 2. The app never plays a motion longer than one second, on the rule in DSG-38504.
  - 3. A user who reads the limits finds them in plain words, on the rule in DSG-38504.
  - 4. The app never changes a limit for one page, on the rule in DSG-38500.
  - 5. A user who hits a limit sees which one, on the rule in DSG-38501.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-38503.
  - 7. A user who reports a limit finds it logged, on the rule in DSG-38502.
- **Data:** the page's own limits.
- **API and events:** none.
- **UI:** the block settings panel; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38500.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] One second at most.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (set a motion longer than the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers motion limits.
- **Arabic and RTL:** Direction independent.
