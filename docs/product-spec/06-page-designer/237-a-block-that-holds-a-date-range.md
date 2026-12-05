# 06.237 Page designer: a block that holds a date range

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a countdown is DSG-23500, a page's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23700 A block that holds a date range

- **Parent / sub-features:** child of DSG-9200, children DSG-23700.1 (the range), DSG-23700.2 (the reader), DSG-23700.3 (limits)
- **What it does:** Lets a user put a start and an end day in a block, and never lets the app guess either one.
- **Rules and edge cases:**
  - 1. A range shows its own start and end as the user picked them and the app never fills a missing end, on the rule in DSG-9200.
  - 2. The app never changes the order of the two days the user picked.
  - 3. A reader sees the days in the page's own format and the app never rewrites them into another, on the rule in DSG-21500.
  - 4. The app never counts a range's own days in the block's own count of words, on the rule in DSG-16104.
  - 5. A range with one day only shows that day once, on the rule in DSG-23701.
  - 6. The app never works out a range from a countdown block beside it, on the rule in DSG-23500.
  - 7. A page printed with a range prints both days as the user picked them, on the rule in DSG-20104.
- **Data:** the block's own two days.
- **API and events:** none.
- **UI:** the page; states: with a range.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's days.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Both days shown.
  - [ ] Nothing filled in.
  - [ ] Order kept.
  - [ ] Not counted as words.
  - [ ] Printed as picked.
- **Test plan:** unit (range stored), manual script (add a range and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a date range.
- **Arabic and RTL:** The days follow the page's own direction.

### DSG-23701 A range whose end is before its start

- **Parent / sub-features:** child of DSG-23700, children DSG-23701.1 (the order), DSG-23701.2 (the reader), DSG-23701.3 (limits)
- **What it does:** Keeps a user from saving a range that runs backwards without saying so, and never swaps the days for them.
- **Rules and edge cases:**
  - 1. A range whose end is before its start is refused and the user sees a plain line, on the rule in DSG-23700.
  - 2. The app never swaps the two days on its own.
  - 3. A range with the same day at both ends is allowed and shows that day once, on the rule in DSG-23700.
  - 4. The app never keeps a refused range in the page's own history, on the rule in DSG-4300.
  - 5. A user who fixes the days saves the range as they set it.
  - 6. The app never reads a backwards range as a range that runs across a year's end.
  - 7. A guest never sees a range that was refused, on the rule in DSG-21503.
- **Data:** the block's own two days.
- **API and events:** none.
- **UI:** the page; states: refused, saved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's days.
- **Dependencies:** DSG-23700.
- **Acceptance:**
  - [ ] Backwards refused.
  - [ ] Plain line.
  - [ ] No swapping.
  - [ ] Same day allowed.
  - [ ] Guest sees nothing refused.
- **Test plan:** unit (range order), manual script (set an end before the start).
- **Sources:** our design.
- **Baseline:** no rule covers a range whose end is before its start at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23702 A range in another timezone

- **Parent / sub-features:** child of DSG-23700, children DSG-23702.1 (the days), DSG-23702.2 (the reader), DSG-23702.3 (limits)
- **What it does:** Keeps a range's own days as days, and never shifts them for a reader in another timezone.
- **Rules and edge cases:**
  - 1. A range's own days show the same for a reader in another timezone and the app never shifts them by hours, on the rule in DSG-23700.
  - 2. The app never shows a range's own days in the reader's own timezone.
  - 3. A user who writes a range for an event elsewhere keeps the days they picked, on the rule in DSG-21500.
  - 4. The app never adds a timezone to a range's own days.
  - 5. A range that spans a daylight change shows the days the user picked, on the rule in DSG-23700.
  - 6. The app never shows a range's own days as a count of hours.
  - 7. A reader who copies a range copies the days as shown, on the rule in DSG-21304.
- **Data:** the block's own two days.
- **API and events:** none.
- **UI:** the page; states: any timezone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's days.
- **Dependencies:** DSG-23700.
- **Acceptance:**
  - [ ] Days unchanged.
  - [ ] No shift.
  - [ ] No timezone added.
  - [ ] Daylight change free.
  - [ ] Copy as shown.
- **Test plan:** unit (days only), manual script (open a page with a range from another timezone).
- **Sources:** our design.
- **Baseline:** no rule covers a range in another timezone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23703 A range a guest reads

- **Parent / sub-features:** child of DSG-23700, children DSG-23703.1 (the guest), DSG-23703.2 (the reader), DSG-23703.3 (limits)
- **What it does:** Shows a guest the range and both days, and never lets them change it.
- **Rules and edge cases:**
  - 1. A guest sees both days, on the rule in DSG-21503.
  - 2. The app never shows a guest a control to change a day.
  - 3. A guest who copies the page copies both days as shown, on the rule in DSG-21304.
  - 4. The app never shows a guest a range from a block the owner hid, on the rule in DSG-21503.
  - 5. A guest link that expired shows no range, on the rule in DSG-18100.
  - 6. The app never shows a guest the page's own history of the range, on the rule in DSG-4300.
  - 7. A page printed by a guest prints both days, on the rule in DSG-20104.
- **Data:** the block's own two days.
- **API and events:** none.
- **UI:** the page; states: guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's days.
- **Dependencies:** DSG-23700.
- **Acceptance:**
  - [ ] Both days.
  - [ ] No control.
  - [ ] Copy clean.
  - [ ] Hidden stays hidden.
  - [ ] Print holds them.
- **Test plan:** unit (guest view), manual script (open a guest link with a range).
- **Sources:** our design.
- **Baseline:** no rule covers a range a guest reads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23704 What a date range never changes

- **Parent / sub-features:** child of DSG-23700, children DSG-23704.1 (the limits), DSG-23704.2 (the reader), DSG-23704.3 (limits)
- **What it does:** Keeps a range two days the user typed, and never a change to the page, a reminder, or another block.
- **Rules and edge cases:**
  - 1. A range never changes the block's own text or the page's other blocks, on the rule in DSG-9200.
  - 2. A range never sets a reminder or an event on the reader's own device, on the rule in DSG-19102.
  - 3. A range never changes a countdown block beside it, on the rule in DSG-23500.
  - 4. A range never changes the page's own count of words, on the rule in DSG-16104.
  - 5. A range never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 6. A range never reaches another page, on the rule in DSG-9400.
  - 7. A range never changes what a search inside the page finds, on the rule in DSG-21101.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any range.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's days.
- **Dependencies:** DSG-23700.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] No reminder set.
  - [ ] Neighbours untouched.
  - [ ] Count unchanged.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the block), manual script (add a range and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a date range never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
