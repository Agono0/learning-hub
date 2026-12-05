# 06.339 Page designer: a page that shows a reader how far they are

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that tells a reader how long it takes to read is DSG-29100, the page's own outline is DSG-14500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33900 A page that shows a reader how far they are

- **Parent / sub-features:** child of DSG-29100, children DSG-33900.1 (the line), DSG-33900.2 (the reader), DSG-33900.3 (limits)
- **What it does:** Shows a reader how far through the page they are, and never counts a part of the page they cannot see.
- **Rules and edge cases:**
  - 1. A reader sees how far through the page they are, on the rule in DSG-29100.
  - 2. The app never counts a hidden block as part of the page's length, on the rule in DSG-33904.
  - 3. A user who reads as a reader sees the same line, on the rule in DSG-33900.
  - 4. The app never changes the page's own words for the line, on the rule in DSG-33900.
  - 5. A reader who jumps to a heading sees the line move at once, on the rule in DSG-33902.
  - 6. The app never counts a jump as reading the part in between, on the rule in DSG-33904.
  - 7. A reader who reaches the end sees the line full, on the rule in DSG-33901.
- **Data:** the page's own length.
- **API and events:** none.
- **UI:** the page; states: progress shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-29100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Hidden blocks not counted.
  - [ ] Same for the user.
  - [ ] Words kept.
  - [ ] Full at the end.
- **Test plan:** unit (progress path), manual script (read a long page and watch the line).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers showing a reader how far they are.
- **Arabic and RTL:** The line follows the page's own direction.

### DSG-33901 A reader who jumps to the last heading

- **Parent / sub-features:** child of DSG-33900, children DSG-33901.1 (the jump), DSG-33901.2 (the reader), DSG-33901.3 (limits)
- **What it does:** Moves the line to the last heading on a jump, and never marks the skipped part as read.
- **Rules and edge cases:**
  - 1. A jump to the last heading moves the line there, on the rule in DSG-29100.
  - 2. The app never marks the part a reader skipped as read, on the rule in DSG-33904.
  - 3. A reader who jumps sees the line at the new place, on the rule in DSG-33901.
  - 4. The app never changes the page's own length for a jump, on the rule in DSG-33901.
  - 5. A user who reads as a reader sees the same jump, on the rule in DSG-33900.
  - 6. The app never counts a jump as a finished page, on the rule in DSG-33904.
  - 7. A reader who scrolls back sees the line move back, on the rule in DSG-33901.
- **Data:** the page's own length.
- **API and events:** none.
- **UI:** the page; states: jumped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33900.
- **Acceptance:**
  - [ ] Line moves.
  - [ ] Nothing marked read.
  - [ ] Place shown.
  - [ ] Length kept.
  - [ ] Scroll back works.
- **Test plan:** unit (jump path), manual script (jump to the last heading and scroll back).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who jumps to the last heading at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-33902 A page too short for a line

- **Parent / sub-features:** child of DSG-33900, children DSG-33902.1 (the short page), DSG-33902.2 (the reader), DSG-33902.3 (limits)
- **What it does:** Hides the line on a page short enough to read in one screen, and never shows a line that is full at once.
- **Rules and edge cases:**
  - 1. A page that fits one screen shows no line, on the rule in DSG-29100.
  - 2. The app never shows a line that is full from the first moment, on the rule in DSG-33904.
  - 3. A reader who opens it sees the page without a line, on the rule in DSG-33902.
  - 4. The app never changes the page's own blocks to make room for a line, on the rule in DSG-33902.
  - 5. A user who adds blocks sees the line appear, on the rule in DSG-33900.
  - 6. The app never counts a short page as a broken one, on the rule in DSG-33904.
  - 7. A user who removes blocks sees the line go again, on the rule in DSG-33902.
- **Data:** the page's own length.
- **API and events:** none.
- **UI:** the page; states: no line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33900.
- **Acceptance:**
  - [ ] No line on a short page.
  - [ ] Nothing full at once.
  - [ ] Page shown.
  - [ ] Blocks kept.
  - [ ] Line appears with length.
- **Test plan:** unit (short page path), manual script (open a page of two blocks).
- **Sources:** our design.
- **Baseline:** no rule covers a page too short for a progress line at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-33903 A reader who reads the page with a larger text size

- **Parent / sub-features:** child of DSG-33900, children DSG-33903.1 (the text size), DSG-33903.2 (the reader), DSG-33903.3 (limits)
- **What it does:** Measures how far a reader is by the words they passed, and never by the screen they scrolled.
- **Rules and edge cases:**
  - 1. The line follows the words a reader passed, on the rule in DSG-29100.
  - 2. The app never measures by screens scrolled with larger text, on the rule in DSG-33904.
  - 3. A reader with larger text sees the line move at the same places, on the rule in `packages/core/src/a11y.ts`.
  - 4. The app never changes a reader's own text size for the line, on the rule in DSG-33903.
  - 5. A user who reads at a larger size sees the same places, on the rule in DSG-33900.
  - 6. The app never counts larger text as a longer page, on the rule in DSG-33904.
  - 7. A reader who goes back to the usual size sees the line where it was, on the rule in DSG-33903.
- **Data:** the page's own length.
- **API and events:** none.
- **UI:** the page; states: larger text.
- **Repo placement:** `packages/core/src/a11y.ts` for a reader's own text size.
- **Dependencies:** DSG-33900.
- **Acceptance:**
  - [ ] Measured by words.
  - [ ] Not by screens.
  - [ ] Same places.
  - [ ] Text size kept.
  - [ ] Line kept on a size change.
- **Test plan:** unit (text size path), manual script (read the page at the largest text size).
- **Sources:** our design.
- **Baseline:** no rule covers a progress line with a larger text size at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### DSG-33904 What a progress line never changes

- **Parent / sub-features:** child of DSG-33900, children DSG-33904.1 (the limits), DSG-33904.2 (the reader), DSG-33904.3 (limits)
- **What it does:** Keeps a line a reading of how far a reader is, and never a change to the page, its readers or their own record.
- **Rules and edge cases:**
  - 1. A line never changes the page's own blocks, on the rule in DSG-33904.
  - 2. A line never changes who can read the page, on the rule in DSG-33904.
  - 3. A line never changes a reader's own ticks or notes, on the rule in DSG-33904.
  - 4. A line never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A line never changes the page's own outline, on the rule in DSG-14500.
  - 6. A line never changes another page the user owns, on the rule in DSG-33904.
  - 7. A line never changes what the app stores about a reader, on the rule in DSG-33904.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33900.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Ticks kept.
  - [ ] Search kept.
  - [ ] Outline kept.
- **Test plan:** unit (no stored change), manual script (read a page to the end and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a progress line never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
