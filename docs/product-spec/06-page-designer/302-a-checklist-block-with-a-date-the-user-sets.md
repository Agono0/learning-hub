# 06.302 Page designer: a checklist block with a date the user sets

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A checklist inside a block is DSG-9700, a checklist a guest ticks is DSG-19400, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30200 A checklist block with a date the user sets

- **Parent / sub-features:** child of DSG-9700, children DSG-30200.1 (the date), DSG-30200.2 (the reader), DSG-30200.3 (limits)
- **What it does:** Puts a date beside a checklist the user wrote, and never changes a tick when the date passes.
- **Rules and edge cases:**
  - 1. A checklist shows the date the user set beside its own title, on the rule in DSG-9700.
  - 2. The app never clears a tick because the date passed, on the rule in DSG-30204.
  - 3. A reader who ticks a line sees the date stay as it was, on the rule in DSG-30200.
  - 4. The app never moves a date the user set, on the rule in DSG-30204.
  - 5. A user who sets a date sees it in their own time zone, on the rule in DSG-30200.
  - 6. The app never counts a passed date as a missed line, on the rule in DSG-30204.
  - 7. A user who changes the date sees the same ticks kept, on the rule in DSG-30201.
- **Data:** the checklist's own lines and its date.
- **API and events:** none.
- **UI:** the block; states: dated checklist.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-9700.
- **Acceptance:**
  - [ ] Date shown beside the title.
  - [ ] Ticks kept.
  - [ ] Date unchanged by a tick.
  - [ ] Local time shown.
  - [ ] Ticks kept on a date change.
- **Test plan:** unit (date path), manual script (set a date, tick a line, and wait for the date to pass).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a checklist with a date.
- **Arabic and RTL:** The date reads in the user's own direction, and the lines in theirs.

### DSG-30201 A date a reader sees in their own time zone

- **Parent / sub-features:** child of DSG-30200, children DSG-30201.1 (the zone), DSG-30201.2 (the reader), DSG-30201.3 (limits)
- **What it does:** Shows a checklist's own date in the reader's time zone, and never moves the day the user meant.
- **Rules and edge cases:**
  - 1. A date shows in the reader's own time zone, on the rule in DSG-30200.
  - 2. The app never moves a date to the day before or after through a zone, on the rule in DSG-30204.
  - 3. A reader in another zone sees the same day the user set, on the rule in DSG-30201.
  - 4. The app never shows two dates for one checklist, on the rule in DSG-30201.
  - 5. A user who sets a date near midnight sees the day they picked kept, on the rule in DSG-30200.
  - 6. The app never counts a zone change as a date change, on the rule in DSG-30204.
  - 7. A reader who reads the date sees its own month and day order, on the rule in DSG-30201.
- **Data:** the checklist's own date.
- **API and events:** none.
- **UI:** the block; states: another zone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30200.
- **Acceptance:**
  - [ ] Reader's zone used.
  - [ ] Same day kept.
  - [ ] One date shown.
  - [ ] Midnight dates kept.
  - [ ] Month and day order local.
- **Test plan:** unit (zone path), manual script (set a date near midnight and open the page in another zone).
- **Sources:** our design.
- **Baseline:** no rule covers a date a reader sees in their own time zone at commit 37105ab.
- **Arabic and RTL:** The date reads in the reader's own direction.

### DSG-30202 A checklist whose own date has passed

- **Parent / sub-features:** child of DSG-30200, children DSG-30202.1 (the passed date), DSG-30202.2 (the reader), DSG-30202.3 (limits)
- **What it does:** Shows a passed date plainly beside a checklist, and never marks the lines late or red on its own.
- **Rules and edge cases:**
  - 1. A passed date shows as a plain date with nothing added, on the rule in DSG-30200.
  - 2. The app never marks a line late or red because a date passed, on the rule in DSG-30204.
  - 3. A reader who sees a passed date can still tick lines, on the rule in DSG-30202.
  - 4. The app never hides a checklist because its date passed, on the rule in DSG-30202.
  - 5. A user who sets a new date sees the passed one replaced, on the rule in DSG-30200.
  - 6. The app never tells the reader the user missed the date, on the rule in DSG-30204.
  - 7. A user who removes the date sees the checklist as any other, on the rule in DSG-30202.
- **Data:** the checklist's own date.
- **API and events:** none.
- **UI:** the block; states: date passed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30200.
- **Acceptance:**
  - [ ] Date shown plainly.
  - [ ] Nothing marked late.
  - [ ] Ticking still works.
  - [ ] Checklist still shown.
  - [ ] New date replaces the old.
- **Test plan:** unit (passed path), manual script (open a checklist whose date has passed).
- **Sources:** our design.
- **Baseline:** no rule covers a checklist whose own date has passed at commit 37105ab.
- **Arabic and RTL:** Direction follows the date's own text.

### DSG-30203 A date on a checklist a guest ticks

- **Parent / sub-features:** child of DSG-30200, children DSG-30203.1 (the guest), DSG-30203.2 (the reader), DSG-30203.3 (limits)
- **What it does:** Shows the date to a guest who ticks lines, and never lets a guest change it.
- **Rules and edge cases:**
  - 1. A guest sees the date beside the checklist, on the rule in DSG-19400.
  - 2. The app never lets a guest change the date, on the rule in DSG-30204.
  - 3. A guest who ticks a line sees their own tick kept, on the rule in DSG-30203.
  - 4. The app never shows a guest another guest's own ticks, on the rule in DSG-30203.
  - 5. A user who sets a date sees the guest's ticks as they are, on the rule in DSG-30200.
  - 6. The app never counts a guest's tick as the user's own, on the rule in DSG-30204.
  - 7. A guest who opens the page again sees their own ticks, on the rule in DSG-30203.
- **Data:** the checklist's own lines and its date.
- **API and events:** none.
- **UI:** the block for a guest; states: dated checklist.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30200.
- **Acceptance:**
  - [ ] Date shown to guests.
  - [ ] Date not changeable by guests.
  - [ ] Own ticks kept.
  - [ ] Other guests' ticks hidden.
  - [ ] Ticks kept on return.
- **Test plan:** unit (guest path), manual script (tick a dated checklist as two guests).
- **Sources:** our design.
- **Baseline:** no rule covers a date on a checklist a guest ticks at commit 37105ab.
- **Arabic and RTL:** Direction follows the date's own text.

### DSG-30204 What a checklist date never changes

- **Parent / sub-features:** child of DSG-30200, children DSG-30204.1 (the limits), DSG-30204.2 (the reader), DSG-30204.3 (limits)
- **What it does:** Keeps a date a note beside a checklist, and never a change to its lines or to who can tick them.
- **Rules and edge cases:**
  - 1. A date never changes a checklist's own lines, on the rule in DSG-9700.
  - 2. A date never changes who can tick a line, on the rule in DSG-19400.
  - 3. A date never changes a tick that is already there, on the rule in DSG-30204.
  - 4. A date never changes the block's own position on the page, on the rule in DSG-30204.
  - 5. A date never changes what a search finds in the block beyond the date's own words, on the rule in DSG-27900.
  - 6. A date never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A date never changes what the app stores about the reader, on the rule in DSG-30204.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any date.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30200.
- **Acceptance:**
  - [ ] Lines kept.
  - [ ] Ticking rights kept.
  - [ ] Ticks kept.
  - [ ] Position kept.
  - [ ] Style kept.
- **Test plan:** unit (no stored change), manual script (set and remove a date and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers what a checklist date never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
