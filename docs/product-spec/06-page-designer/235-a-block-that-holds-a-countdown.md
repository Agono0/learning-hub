# 06.235 Page designer: a block that holds a countdown

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a date is DSG-23700, a page's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23500 A block that holds a countdown

- **Parent / sub-features:** child of DSG-9200, children DSG-23500.1 (the countdown), DSG-23500.2 (the reader), DSG-23500.3 (limits)
- **What it does:** Lets a user put a block on a page that counts down to a day they pick, and never makes the count part of the page's own text.
- **Rules and edge cases:**
  - 1. A countdown shows the days left to its own day and the app never writes those days into the block's own text, on the rule in DSG-9200.
  - 2. The app never counts down to a day the user did not pick, on the rule in DSG-23700.
  - 3. A reader who opens the page sees the count worked out from their own device's clock, on the rule in DSG-23503.
  - 4. The app never counts a countdown's own days in the block's own count of words, on the rule in DSG-16104.
  - 5. A countdown that reaches its own day shows that day and stops counting, on the rule in DSG-23501.
  - 6. The app never changes the page's own history as the count changes, on the rule in DSG-4300.
  - 7. A page printed with a countdown prints the days it had when the user printed it, on the rule in DSG-20104.
- **Data:** the block's own day.
- **API and events:** none.
- **UI:** the page; states: counting, reached.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's day; `apps/web/src/components` for the count.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Days shown.
  - [ ] Nothing written into the text.
  - [ ] Own day only.
  - [ ] Not counted as words.
  - [ ] Stops on the day.
- **Test plan:** unit (days worked out), manual script (add a countdown and read the page the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a countdown.
- **Arabic and RTL:** The count follows the page's own direction.

### DSG-23501 A countdown that reaches its end

- **Parent / sub-features:** child of DSG-23500, children DSG-23501.1 (the end), DSG-23501.2 (the reader), DSG-23501.3 (limits)
- **What it does:** Keeps a countdown on its own day from counting past zero, and never shows a reader a negative number.
- **Rules and edge cases:**
  - 1. A countdown on its own day shows that day and no number below it, on the rule in DSG-23500.
  - 2. The app never shows a countdown that has passed as a count of days since.
  - 3. A reader who opens the page a week after the day sees the same day and the app never counts up, on the rule in DSG-23500.
  - 4. The app never plays a sound or shows a line when a countdown reaches its day.
  - 5. A user who changes the day finds the count working from the new one.
  - 6. The app never removes the block when its day passes, on the rule in DSG-4400.
  - 7. A countdown the user turned off shows nothing, on the rule in DSG-23504.
- **Data:** the block's own day.
- **API and events:** none.
- **UI:** the page; states: reached, passed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's day.
- **Dependencies:** DSG-23500.
- **Acceptance:**
  - [ ] No negative number.
  - [ ] No count up.
  - [ ] No sound.
  - [ ] Block stays.
  - [ ] New day works.
- **Test plan:** unit (count at the day), manual script (open a page after its countdown's day).
- **Sources:** our design.
- **Baseline:** no rule covers a countdown that reaches its end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23502 A countdown on a page a guest reads

- **Parent / sub-features:** child of DSG-23500, children DSG-23502.1 (the guest), DSG-23502.2 (the reader), DSG-23502.3 (limits)
- **What it does:** Shows a guest the countdown and its day, and never lets them change either.
- **Rules and edge cases:**
  - 1. A guest sees the countdown and its own day, on the rule in DSG-21503.
  - 2. The app never shows a guest a control to change the day.
  - 3. A guest who copies the page copies the block's own day and not the number of days, on the rule in DSG-21304.
  - 4. The app never shows a guest a count worked out from the owner's clock instead of their own, on the rule in DSG-23503.
  - 5. A guest link that expired shows no countdown at all, on the rule in DSG-18100.
  - 6. The app never shows a guest the page's own history of the countdown, on the rule in DSG-4300.
  - 7. A page whose countdown block the owner hid shows nothing to the guest, on the rule in DSG-21503.
- **Data:** the block's own day.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's day.
- **Dependencies:** DSG-23500.
- **Acceptance:**
  - [ ] Day shown.
  - [ ] No control.
  - [ ] Copy holds the day.
  - [ ] Guest's own clock.
  - [ ] Hidden means hidden.
- **Test plan:** unit (guest view), manual script (open a guest link with a countdown).
- **Sources:** our design.
- **Baseline:** no rule covers a countdown a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23503 A countdown and the reader's own clock

- **Parent / sub-features:** child of DSG-23500, children DSG-23503.1 (the clock), DSG-23503.2 (the reader), DSG-23503.3 (limits)
- **What it does:** Works the count out from the day itself, and never from a number the app stored yesterday.
- **Rules and edge cases:**
  - 1. The count is worked out when the page opens and the app never stores the number of days, on the rule in DSG-23500.
  - 2. A reader whose device's clock is wrong sees the count their own clock gives, on the rule in DSG-23503.
  - 3. The app never corrects the reader's own clock.
  - 4. A reader in another timezone sees the count for their own day, on the rule in DSG-23702.
  - 5. The app never shows a count from the owner's own timezone to a reader in another.
  - 6. A page left open overnight shows the old count until the reader reloads, on the rule in DSG-5700.
  - 7. The app never shows a count that disagrees with the day printed beside it.
- **Data:** the block's own day.
- **API and events:** none.
- **UI:** the page; states: any clock.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's day.
- **Dependencies:** DSG-23500.
- **Acceptance:**
  - [ ] Worked out on open.
  - [ ] Nothing stored.
  - [ ] No clock correction.
  - [ ] Count matches the day.
  - [ ] Old count until reload.
- **Test plan:** unit (count from a day), manual script (open the page with the device clock set forward).
- **Sources:** our design.
- **Baseline:** no rule covers a countdown against the reader's clock at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23504 What a countdown never changes

- **Parent / sub-features:** child of DSG-23500, children DSG-23504.1 (the limits), DSG-23504.2 (the reader), DSG-23504.3 (limits)
- **What it does:** Keeps a countdown a way of showing one day, and never a change to the page or to the reader's own device.
- **Rules and edge cases:**
  - 1. A countdown never changes the block's own text or the page's other blocks, on the rule in DSG-9200.
  - 2. A countdown never changes the page's own history as the days pass, on the rule in DSG-4300.
  - 3. A countdown never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A countdown never sets an alarm or a reminder on the reader's own device, on the rule in DSG-19102.
  - 5. A countdown never reaches another page, on the rule in DSG-9400.
  - 6. A countdown never changes what a search inside the page finds, on the rule in DSG-21101.
  - 7. A countdown never survives a page the user deletes, on the rule in DSG-4400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any countdown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's day.
- **Dependencies:** DSG-23500.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] History clean.
  - [ ] Count unchanged.
  - [ ] No alarm set.
  - [ ] Nothing crosses pages.
- **Test plan:** unit (no stored change), manual script (add a countdown and read the page's other blocks).
- **Sources:** our design.
- **Baseline:** no rule covers what a countdown never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
