# 06.143 Page designer: a block that holds a date

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block model is DSG-4000 and blocks are stored through `packages/db/src/repos/canvas.ts`. The page's own header date is DSG-14201 and the page's language rule is DSG-9300.

### DSG-14300 A date block placed in a page

- **Parent / sub-features:** child of DSG-4000, children DSG-14300.1 (the day), DSG-14300.2 (the words), DSG-14300.3 (limits)
- **What it does:** Adds a block that holds one day, so a page can say when something happened without the user typing a date by hand.
- **Rules and edge cases:**
  - 1. A new date block holds the day the user picks and the app never fills in today's day on its own.
  - 2. The block shows the day in the page's own language and the app never shows a form the page's readers do not use.
  - 3. The app keeps the day with the block and shows it again the next time the page is opened.
  - 4. The block sits in the page like any other block and moves with the arrow keys, on the rule in DSG-12200.
  - 5. The app never adds a time of day to a date block.
  - 6. The app never counts a date block in a page's own numbers.
  - 7. The app never shows a line about an empty date block.
- **Data:** blocks.kind `date`, blocks.body json holding a day as text, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body; emits `block.updated`.
- **UI:** the block kind picker carries a date entry; states: no day yet, day set, picker open.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-12200, DSG-9300.
- **Acceptance:**
  - [ ] Starts empty.
  - [ ] Day in the page's form.
  - [ ] Day kept on reopen.
  - [ ] Moves with the arrow keys.
  - [ ] No time of day.
- **Test plan:** unit (day round trip), UI (placing the block), manual script (set a day, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no date kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** The day uses the page's own calendar and numerals under the numbers research file, and a Latin day inside an Arabic page keeps its own direction.

### DSG-14301 A day the user picks from a calendar

- **Parent / sub-features:** child of DSG-14300, children DSG-14301.1 (the picker), DSG-14301.2 (the keyboard), DSG-14301.3 (limits)
- **What it does:** Lets the user pick a day from a small calendar without typing a form the app might misread.
- **Rules and edge cases:**
  - 1. A picker opens on the month of the day the block holds and the app never opens it on a month with no relation to the block.
  - 2. The app never shows two ways to type a day and takes the day from the picker alone.
  - 3. A user who picks a day sees the block show it at once and the app never waits for a save.
  - 4. The app moves between months with the arrow keys and the app never needs a mouse.
  - 5. The app never offers a day before the app's own earliest supported year of 1900, proposal, and never offers a year past 2200.
  - 6. A user who closes the picker without picking leaves the block as it was.
  - 7. The app never shows a line after a day is picked.
- **Data:** blocks.body json, day as text.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the date block; states: picker open, day picked, picker closed.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-14300.
- **Acceptance:**
  - [ ] Picker opens on the block's month.
  - [ ] One way to pick a day.
  - [ ] Day shows at once.
  - [ ] Arrow keys work.
  - [ ] Closed picker changes nothing.
- **Test plan:** unit (day from the picker), UI (keyboard only), manual script (pick a day in another month).
- **Sources:** our design.
- **Baseline:** `[ ]` no date block exists at commit 37105ab.
- **Arabic and RTL:** The calendar's week starts on the day the page's language uses and the month's name is written in that language.

### DSG-14302 A day in a page's printout

- **Parent / sub-features:** child of DSG-14300, children DSG-14302.1 (the print), DSG-14302.2 (the words), DSG-14302.3 (limits)
- **What it does:** Prints a date block as a day a reader can read, not as a stored string.
- **Rules and edge cases:**
  - 1. A printed date block shows the day in the page's own form and the app never prints the stored text as it is held.
  - 2. The app never prints a month as a number when the page's language writes it as a word.
  - 3. A date block with no day prints nothing and the app never prints a placeholder.
  - 4. The app never prints the calendar's control, on the rule in DSG-9500.
  - 5. A printed day keeps the same digits the screen shows and the app never switches forms in a printout.
  - 6. The app never adds a weekday beside a printed day.
  - 7. The app never shows a line about a printed date.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: day set, no day.
- **Repo placement:** core block module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14300, DSG-9500.
- **Acceptance:**
  - [ ] Day in the page's form.
  - [ ] Month as a word where the language writes one.
  - [ ] No placeholder.
  - [ ] No control printed.
  - [ ] Same digits as the screen.
- **Test plan:** unit (print lines), manual script (print a page with a date block).
- **Sources:** our design.
- **Baseline:** `[ ]` no date block exists at commit 37105ab.
- **Arabic and RTL:** A printed Arabic day keeps its direction and its own numerals.

### DSG-14303 A date block and the app's own day

- **Parent / sub-features:** child of DSG-14300, children DSG-14303.1 (the day), DSG-14303.2 (a change), DSG-14303.3 (limits)
- **What it does:** Keeps a date block on the day the user chose when the device's clock or timezone changes.
- **Rules and edge cases:**
  - 1. A date block keeps the day the user picked when the device moves to another timezone and the app never shifts the day by an offset.
  - 2. The app stores the day without a time and never stores a midnight moment.
  - 3. A device clock set wrong changes nothing in a date block and the app never rewrites a stored day.
  - 4. The app never turns a picked day into today's day when the page is opened later.
  - 5. A day the user picks for a page in one language keeps its day when the page's language changes.
  - 6. The app never shows a line about a timezone.
  - 7. A date block copied to another page keeps its day, on the rule in DSG-13100.
- **Data:** blocks.body json, day as text with no time, migration 040.
- **API and events:** none.
- **UI:** the date block; states: day kept after a move, day after a language change.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-14300, DSG-13100.
- **Acceptance:**
  - [ ] Day kept across a timezone.
  - [ ] No time stored.
  - [ ] Wrong clock changes nothing.
  - [ ] Language change keeps the day.
  - [ ] Copy keeps the day.
- **Test plan:** unit (day across timezones), manual script (set the device clock forward, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no date block exists at commit 37105ab.
- **Arabic and RTL:** A day picked in one calendar keeps its own day when the page shows another calendar.

### DSG-14304 What a date block never does

- **Parent / sub-features:** child of DSG-14300, children DSG-14304.1 (no repeat), DSG-14304.2 (no report), DSG-14304.3 (limits)
- **What it does:** Keeps a date block one day on a page and not a repeating event, a reminder or a record of the user's time.
- **Rules and edge cases:**
  - 1. A date block never repeats and the app never treats a day as a rule for later days.
  - 2. The app never shows a reminder on the day a block holds.
  - 3. The app never sends a date block to a calendar and never reads a day from one.
  - 4. The app never reports a day to a service and never counts days across pages.
  - 5. The app never sorts a page's blocks by their dates.
  - 6. The app never tells another person about a day on a page.
  - 7. The help states in one sentence that a date block holds one day and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14300.
- **Acceptance:**
  - [ ] No repeat.
  - [ ] No reminder.
  - [ ] No calendar link.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no calendar path reads a date block, manual script (set a day to today).
- **Sources:** our design.
- **Baseline:** `[ ]` no date block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
