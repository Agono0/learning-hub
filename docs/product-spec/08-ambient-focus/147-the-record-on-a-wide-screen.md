# 08.147 Ambient focus: the record on a wide screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record is AMB-9100 and the week's total is AMB-13700. The record on a phone is AMB-10400 and the widget grid is `apps/web/src/components/dashboard/widgets.tsx`.

### AMB-14700 The record on a wide screen

- **Parent / sub-features:** child of AMB-9100, children AMB-14700.1 (the layout), AMB-14700.2 (the numbers), AMB-14700.3 (limits)
- **What it does:** Lays the record out on a wide screen so a week can be read without scrolling sideways.
- **Rules and edge cases:**
  - 1. The record on a wide screen keeps the same rows and the same order as on a phone and the app never groups them.
  - 2. The app never adds a second column of sessions beside the first.
  - 3. The app never stretches a row across the whole screen and keeps the record at a readable width.
  - 4. The app never shows more of a session's detail on a wide screen than on a phone.
  - 5. The app never changes a number's form because the screen is wide, on the rule in AMB-14000.
  - 6. The app never shows a chart on a wide screen that a phone does not show.
  - 7. The app never shows a line about the screen's size.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: wide screen, narrow screen.
- **Repo placement:** core focus module (new), web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-9100, AMB-10400, AMB-14000.
- **Acceptance:**
  - [ ] Same rows and order.
  - [ ] One column.
  - [ ] Readable width.
  - [ ] Same detail as a phone.
  - [ ] Same number form.
- **Test plan:** visual check at two widths, unit (row list), manual script (open the record on a computer).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws the record widgets at commit 37105ab and carries no wide screen rule.
- **Arabic and RTL:** The record sits at the page's own margin in each direction and the app never keeps a left margin in a right to left page.

### AMB-14701 The record and a session running beside it

- **Parent / sub-features:** child of AMB-14700, children AMB-14701.1 (the session), AMB-14701.2 (the record), AMB-14701.3 (limits)
- **What it does:** Lets a user read the record on a wide screen while a session runs, without the two fighting for space.
- **Rules and edge cases:**
  - 1. A session running beside the record keeps its own place on the screen and the app never covers the record with it.
  - 2. The record shows the sessions before the running one and the app never shows the running one as finished.
  - 3. The app never pauses the session because the record is open.
  - 4. The app never counts the running session in a week's total until it ends, on the rule in AMB-13700.
  - 5. The app never moves the user from the record when the session ends and never opens the session screen on its own.
  - 6. The app never shows a line about the session beside the record.
  - 7. A session started from the record screen starts like any other and the app never takes the record's own length.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen with a session running; states: side by side, session ended.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14700, AMB-13700.
- **Acceptance:**
  - [ ] Both visible.
  - [ ] Running session not shown as finished.
  - [ ] Session not paused.
  - [ ] Not in the total until it ends.
  - [ ] No move on the end.
- **Test plan:** UI (record open during a session), manual script (start a session, open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a session beside the record exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14702 The record with the app in a narrow window

- **Parent / sub-features:** child of AMB-14700, children AMB-14702.1 (the window), AMB-14702.2 (the numbers), AMB-14702.3 (limits)
- **What it does:** Keeps the record readable when a wide screen is narrowed to a small window.
- **Rules and edge cases:**
  - 1. A record in a narrow window lays out as it does on a phone and the app never keeps the wide layout.
  - 2. The app keeps the reader at the row they were on and never sends them to the top.
  - 3. The app never cuts a session's length to fit and never drops a digit.
  - 4. The app never adds a sideways scroll to the record.
  - 5. The app never hides the week's total in a narrow window.
  - 6. The app never shows a line about the window's width.
  - 7. A window widened again shows the wide layout with the reader in the same place.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: wide, narrow, widened again.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14700, AMB-10400.
- **Acceptance:**
  - [ ] Narrow layout used.
  - [ ] Reader place kept.
  - [ ] No digit dropped.
  - [ ] No sideways scroll.
  - [ ] Total still shown.
- **Test plan:** visual check at three widths, manual script (narrow the window while reading).
- **Sources:** our design.
- **Baseline:** `[ ]` no window width rule exists for the record at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14703 The record on a very large screen

- **Parent / sub-features:** child of AMB-14700, children AMB-14703.1 (the width), AMB-14703.2 (the words), AMB-14703.3 (limits)
- **What it does:** Keeps the record from stretching into a line a reader has to scan across a whole screen.
- **Rules and edge cases:**
  - 1. The record on a very large screen stops at the app's own readable width of about ninety characters, proposal, and the app never stretches it further.
  - 2. The app never centres the record in a way that moves it between two opens.
  - 3. The app never increases a number's size to fill the screen.
  - 4. The app never adds a third column on a very large screen.
  - 5. The app never shows a line about the screen being large.
  - 6. The app never changes the order of rows on a large screen.
  - 7. A very large screen shows the same rows as a phone.
- **Data:** none.
- **API and events:** none.
- **UI:** the record screen; states: at the readable width, larger screen.
- **Repo placement:** core focus module, web component `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** AMB-14700, AMB-14703.
- **Acceptance:**
  - [ ] Readable width kept.
  - [ ] Place steady.
  - [ ] Number size steady.
  - [ ] No third column.
  - [ ] Same rows as a phone.
- **Test plan:** visual check on a large display, manual script (open the record on a large screen).
- **Sources:** our design.
- **Baseline:** `[ ]` no readable width rule exists for the record at commit 37105ab.
- **Arabic and RTL:** The readable width follows the page's direction and the app never keeps a left alignment in a right to left page.

### AMB-14704 What a wide screen never changes

- **Parent / sub-features:** child of AMB-14700, children AMB-14704.1 (no extra data), AMB-14704.2 (no report), AMB-14704.3 (limits)
- **What it does:** Keeps a wide screen a matter of layout and never a reason to show or send more about the user.
- **Rules and edge cases:**
  - 1. The app never shows a session's detail on a wide screen that it hides on a phone.
  - 2. The app never reports the screen's size and never counts which layout was used.
  - 3. The app never changes a week's total because the screen is wide.
  - 4. The app never shows another person's sessions on a shared screen.
  - 5. The app never keeps the layout choice after the window closes.
  - 6. The app never turns on a feature because the screen has room.
  - 7. The help states in one sentence that the record shows the same rows on every screen.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14700.
- **Acceptance:**
  - [ ] Same detail everywhere.
  - [ ] Nothing reported.
  - [ ] Total unchanged.
  - [ ] No extra feature.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open the record at three widths and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` no wide screen rule exists for the record at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
