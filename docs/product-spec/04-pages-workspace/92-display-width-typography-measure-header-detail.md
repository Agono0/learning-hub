# 04.92 State and error detail for page width, typography, measure and spacing, and the sticky header

Per state and per error detail that deepens PGS-241, PGS-242, PGS-243 and PGS-244. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/craft-inventory-01-documents-sharing-dailynotes.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-241 to 244 give the main rules; clamp notes, font fallback, Arabic measure and safe area states are not written out.

### PGS-1060 [ ] Width tokens and clamp

- **Parent / sub-features:** deepens PGS-241. Children .1 rules, .2 states, .3 errors.
- **What it does:** Three widths are design tokens narrow 640, standard 720 and wide 900 px and a width is a choice and not a pixel value, per PGS-241 rule 1.
- **Rules and edge cases:**
  1. Three widths are design tokens narrow 640, standard 720 and wide 900 px and a width is a choice and not a pixel value, per PGS-241 rule 1.
  2. A width narrower than the viewport minus the sidebar is clamped and the control shows the effective width with a note, per rule 2.
  3. Under 768 px all widths render the same and the control is absent with one line why, per rule 6.
  4. A stored width token that no longer exists falls back to standard.
  5. Changing width reflows and keeps the reading position at the paragraph, per rule 5.
  6. Opening the sidebar re-evaluates the clamp.
  7. The effective width is announced when it changes.
  8. The control is a radio group with the token names.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/width.ts` (new).
- **Dependencies:** PGS-241
- **Acceptance:**
  - [ ] Tokens only.
  - [ ] Clamp noted.
  - [ ] Control absent under 768.
- **Test plan:** width tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1061 [ ] Full width and block breakout

- **Parent / sub-features:** deepens PGS-241. Children .1 rules, .2 states, .3 errors.
- **What it does:** Full width removes side margins per page and does not change the text column width, per PGS-241 rule 3.
- **Rules and edge cases:**
  1. Full width removes side margins per page and does not change the text column width, per PGS-241 rule 3.
  2. A wide block can break out to full width with one toggle stored on the block, per rule 4.
  3. The width is part of the display scope and can be set for every page and overridden on one, per rule 7.
  4. A breakout on a block that cannot be wide is refused with the reason.
  5. Removing full width keeps block breakouts stored.
  6. A breakout block on a narrow viewport renders at column width.
  7. Print ignores breakouts and uses the print layout.
  8. The toggle is a button with pressed state.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/full-width.ts` (new).
- **Dependencies:** PGS-241
- **Acceptance:**
  - [ ] Column unchanged.
  - [ ] Breakout stored on block.
  - [ ] Override on one page.
- **Test plan:** full width tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1062 [ ] Size and font choices

- **Parent / sub-features:** deepens PGS-242. Children .1 rules, .2 states, .3 errors.
- **What it does:** Text size has five steps 85, 100, 115, 130 and 150 percent and the current step is named, per PGS-242 rule 1.
- **Rules and edge cases:**
  1. Text size has five steps 85, 100, 115, 130 and 150 percent and the current step is named, per PGS-242 rule 1.
  2. The font choice offers the interface font and one reading font with an Arabic reading font offered separately, per rule 2.
  3. The settings apply to the content area and not to sidebar, header or dialogs, per rule 6.
  4. Changing size reflows without losing position or reloading, per rule 7.
  5. A stored step outside the five falls back to 100.
  6. A reading font that fails to load falls back to the interface font with a note.
  7. The step is shown as a name and a percent.
  8. Dialogs keep the interface size.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/typography.ts` (new).
- **Dependencies:** PGS-242
- **Acceptance:**
  - [ ] Five steps named.
  - [ ] Arabic font separate.
  - [ ] Content area only.
- **Test plan:** typography tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1063 [ ] Fallback, line height and code

- **Parent / sub-features:** deepens PGS-242. Children .1 rules, .2 states, .3 errors.
- **What it does:** A font that cannot render a script falls back per script and the fallback stack is listed in the settings row, per PGS-242 rule 3.
- **Rules and edge cases:**
  1. A font that cannot render a script falls back per script and the fallback stack is listed in the settings row, per PGS-242 rule 3.
  2. Line height has three steps for body text only and code keeps a fixed line height, per rule 4.
  3. Code blocks and tables do not scale past 130 percent and scroll in their container, per rule 5.
  4. A page with a script none of the stack covers shows the system fallback and the row says so.
  5. The code font is not affected by the reading font choice.
  6. Scrolling code keeps its first column visible as a proposal.
  7. Line height of headings is fixed by the heading style.
  8. The stack list is plain text.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/font-fallback.ts` (new).
- **Dependencies:** PGS-242
- **Acceptance:**
  - [ ] Per script fallback listed.
  - [ ] Code fixed height.
  - [ ] Scroll past 130.
- **Test plan:** fallback tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1064 [ ] Measure rules

- **Parent / sub-features:** deepens PGS-243. Children .1 rules, .2 states, .3 errors.
- **What it does:** The measure is characters per line in three steps 60, 72 and 90 and the width derives from the current text size, per PGS-243 rule 1.
- **Rules and edge cases:**
  1. The measure is characters per line in three steps 60, 72 and 90 and the width derives from the current text size, per PGS-243 rule 1.
  2. A measure wider than the page width is clamped and the control shows the effective measure, per rule 4.
  3. On an Arabic page the measure uses Arabic font metrics so 72 Arabic characters are not wider than 72 Latin, per rule 5.
  4. A mixed page uses the metrics of the dominant script.
  5. A text size change keeps the characters per line.
  6. The dominant script is the one with most characters in the first screen.
  7. The effective measure is shown in characters.
  8. A change keeps the reading position.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/measure.ts` (new).
- **Dependencies:** PGS-243
- **Acceptance:**
  - [ ] Characters per line held.
  - [ ] Arabic metrics.
  - [ ] Clamp shown.
- **Test plan:** measure tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1065 [ ] Spacing and inheritance

- **Parent / sub-features:** deepens PGS-243. Children .1 rules, .2 states, .3 errors.
- **What it does:** Paragraph spacing has three steps for consecutive paragraphs and never for the first after a heading, per PGS-243 rule 2.
- **Rules and edge cases:**
  1. Paragraph spacing has three steps for consecutive paragraphs and never for the first after a heading, per PGS-243 rule 2.
  2. Block spacing applies between top level blocks and not inside lists, per rule 3.
  3. The three settings follow the display scope inheritance of width, per rule 6.
  4. A change reflows without a reload and keeps position, per rule 7.
  5. A page override survives a change of the workspace default.
  6. Removing an override returns to the inherited value and says which.
  7. Spacing in a quote follows the quote style.
  8. Spacing steps are named in the control.
- **Data:** none new.
- **API and events:** display settings endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/spacing.ts` (new).
- **Dependencies:** PGS-243
- **Acceptance:**
  - [ ] Not after heading.
  - [ ] Lists intact.
  - [ ] Inheritance as width.
- **Test plan:** spacing tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1066 [ ] Sticky header behavior

- **Parent / sub-features:** deepens PGS-244. Children .1 rules, .2 states, .3 errors.
- **What it does:** The header sticks only after the title scrolls out and collapses to one row before sticking, per PGS-244 rule 1.
- **Rules and edge cases:**
  1. The header sticks only after the title scrolls out and collapses to one row before sticking, per PGS-244 rule 1.
  2. The compact bar shows the truncated title and actions and expands on focus or scroll up, per rule 2.
  3. The header never sticks on a page shorter than the viewport and no empty strip renders, per rule 3.
  4. The bar respects safe areas on a notch and a dynamic toolbar, per rule 4.
  5. The bar never covers the heading being read.
  6. A very long title is truncated with a tooltip.
  7. The bar is a labelled landmark.
  8. Reduced motion shows the bar without animation.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/sticky-header.ts` (new).
- **Dependencies:** PGS-244
- **Acceptance:**
  - [ ] Sticks after title scrolls.
  - [ ] No short page strip.
  - [ ] Safe area respected.
- **Test plan:** sticky tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1067 [ ] Print, menus and focus

- **Parent / sub-features:** deepens PGS-244. Children .1 rules, .2 states, .3 errors.
- **What it does:** The sticky bar is skipped in print and the layout uses the full header once, per PGS-244 rule 5.
- **Rules and edge cases:**
  1. The sticky bar is skipped in print and the layout uses the full header once, per PGS-244 rule 5.
  2. A dialog or menu from the bar positions under it and does not cover the title, per rule 6.
  3. Keyboard focus on a content link never scrolls under the bar because scroll padding accounts for its height, per rule 7.
  4. A height change of the bar updates the scroll padding.
  5. Anchor links land below the bar.
  6. Focus on the bar keeps scroll position.
  7. A menu that would leave the viewport flips upward.
  8. The scroll padding is zero when the bar is not shown.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/sticky-focus.ts` (new).
- **Dependencies:** PGS-244
- **Acceptance:**
  - [ ] Skipped in print.
  - [ ] Focus not under bar.
  - [ ] Menu under bar.
- **Test plan:** sticky focus tests.
- **Sources:** `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
