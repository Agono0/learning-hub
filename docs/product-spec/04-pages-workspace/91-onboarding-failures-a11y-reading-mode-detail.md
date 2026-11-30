# 04.91 State and error detail for the onboarding checklist, switcher failures, switcher accessibility and reading mode

Per state and per error detail that deepens PGS-228, PGS-229, PGS-230 and PGS-240. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/obsidian-inventory-11-editing-syntax.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-228, 229, 230 and 240 give the main rules; detection, retry limits, focus and checkbox states are not written out.

### PGS-1050 [ ] Checklist items and detection

- **Parent / sub-features:** deepens PGS-228. Children .1 rules, .2 states, .3 errors.
- **What it does:** The five items are create a page, add a property or tag, make a link, import or capture and set the workspace name and icon, per PGS-228 rule 1.
- **Rules and edge cases:**
  1. The five items are create a page, add a property or tag, make a link, import or capture and set the workspace name and icon, per PGS-228 rule 1.
  2. Completion is detected from state and not from a click, per rule 2.
  3. An item that cannot complete in a read only workspace shows unavailable with the reason, per rule 6.
  4. A detection that fails leaves the item unticked and retries on the next load.
  5. A ticked item stays ticked after the thing is deleted.
  6. A workspace rename to the default name does not tick the last item.
  7. Each item links to the action that completes it.
  8. Item state is text, not color only.
- **Data:** none new.
- **API and events:** onboarding endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/onboarding/checklist.ts` (new).
- **Dependencies:** PGS-228
- **Acceptance:**
  - [ ] Detected from state.
  - [ ] Read only unavailable.
  - [ ] Ticks stay.
- **Test plan:** checklist tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1051 [ ] Progress, dismissal and audience

- **Parent / sub-features:** deepens PGS-228. Children .1 rules, .2 states, .3 errors.
- **What it does:** The checklist shows progress as a count and hides itself when all five are done with one line saying complete, per PGS-228 rule 3.
- **Rules and edge cases:**
  1. The checklist shows progress as a count and hides itself when all five are done with one line saying complete, per PGS-228 rule 3.
  2. Dismissal is permanent for the person and reversible from settings and never reappears after an update, per rule 4.
  3. The checklist never blocks or covers the page area and collapses on a narrow viewport, per rule 5.
  4. It is not shown to a person who joined a workspace with content, per rule 7.
  5. Dismissal is stored with the person.
  6. Reversing dismissal restores the current counts.
  7. A completed checklist can be reopened from settings as a summary.
  8. The count is announced when it changes.
- **Data:** none new.
- **API and events:** onboarding endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/onboarding/dismiss.ts` (new).
- **Dependencies:** PGS-228
- **Acceptance:**
  - [ ] Permanent dismissal.
  - [ ] Hidden when done.
  - [ ] Not for joiners.
- **Test plan:** dismiss tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1052 [ ] Failed list and refused switch

- **Parent / sub-features:** deepens PGS-229. Children .1 rules, .2 states, .3 errors.
- **What it does:** A failed workspace list shows retry and keeps the current workspace open, per PGS-229 rule 1.
- **Rules and edge cases:**
  1. A failed workspace list shows retry and keeps the current workspace open, per PGS-229 rule 1.
  2. A refused switch names the rule and offers the one action that can change it, per rule 2.
  3. A retry that fails twice stops automatic retry and offers manual retry with elapsed time, per rule 5.
  4. Every failure keeps the switcher usable, per rule 6.
  5. A refusal rule is one of membership removed, workspace archived or online only while offline.
  6. The stale list shows its age.
  7. A manual retry runs once.
  8. The refusal is announced as an alert.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/failures.ts` (new).
- **Dependencies:** PGS-229
- **Acceptance:**
  - [ ] Current stays open.
  - [ ] Rule named.
  - [ ] Auto retry stops.
- **Test plan:** failure tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1053 [ ] Partial and failed loads

- **Parent / sub-features:** deepens PGS-229. Children .1 rules, .2 states, .3 errors.
- **What it does:** A workspace whose page list failed opens an error panel with retry and the switcher marks it with a warning, per PGS-229 rule 3.
- **Rules and edge cases:**
  1. A workspace whose page list failed opens an error panel with retry and the switcher marks it with a warning, per PGS-229 rule 3.
  2. A partial load shows a showing what loaded line with the count and never a short list as complete, per rule 4.
  3. A failure never creates content and no empty page fills a failed view, per rule 7.
  4. The warning clears when the load succeeds.
  5. The count in the partial line is a number.
  6. Creating a page in a partial view warns about possible duplicates.
  7. The error panel names the cause in one sentence.
  8. A partial load retries the missing part only.
- **Data:** none new.
- **API and events:** workspace endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/partial-load.ts` (new).
- **Dependencies:** PGS-229
- **Acceptance:**
  - [ ] Partial stated with count.
  - [ ] No content created.
  - [ ] Warning marks workspace.
- **Test plan:** partial tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1054 [ ] Switcher focus and roles

- **Parent / sub-features:** deepens PGS-230. Children .1 rules, .2 states, .3 errors.
- **What it does:** The switcher is a button with aria-haspopup and aria-expanded and its list is a menu with roving tabindex and aria-current, per PGS-230 rule 1.
- **Rules and edge cases:**
  1. The switcher is a button with aria-haspopup and aria-expanded and its list is a menu with roving tabindex and aria-current, per PGS-230 rule 1.
  2. Opening moves focus to the current row and closing returns it, per rule 2.
  3. At 200 percent zoom the list scrolls inside its panel, per rule 8.
  4. The menu is labelled by the button.
  5. Typing a letter jumps to the matching workspace.
  6. A removed row is skipped by arrows.
  7. Escape closes without switching.
  8. Names in the menu keep their own direction.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/workspace/switcher-a11y.ts` (new).
- **Dependencies:** PGS-230
- **Acceptance:**
  - [ ] Focus to current row.
  - [ ] Focus returns.
  - [ ] Scrolls inside panel.
- **Test plan:** switcher a11y tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1055 [ ] First run and checklist semantics

- **Parent / sub-features:** deepens PGS-230. Children .1 rules, .2 states, .3 errors.
- **What it does:** The first run announces each step change once and shows step 2 of 3 as text, per PGS-230 rule 3.
- **Rules and edge cases:**
  1. The first run announces each step change once and shows step 2 of 3 as text, per PGS-230 rule 3.
  2. Setup choices are a radio group with a description per option and choosing does not submit until continue, per rule 4.
  3. The empty home actions are buttons in reading order and the starter list has a count, per rule 5.
  4. Checklist items are a list with state in the name and dismiss is a labelled button with undo described, per rule 6.
  5. Direction rules keep the switcher at the inline start with isolated names and interface numerals, per rule 7.
  6. First run steps reflow to one column at 200 percent zoom with the primary action visible, per rule 8.
  7. A step change moves focus to the heading.
  8. The progress line is not color only.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/onboarding/a11y.ts` (new).
- **Dependencies:** PGS-230
- **Acceptance:**
  - [ ] Step as text.
  - [ ] Radio does not submit.
  - [ ] One column at 200 percent.
- **Test plan:** onboarding a11y tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1056 [ ] Reading mode controls and checkbox

- **Parent / sub-features:** deepens PGS-240. Children .1 rules, .2 states, .3 errors.
- **What it does:** Reading mode hides block handles, insert control, drag targets and property editors and keeps links, read only checkboxes and code copy buttons, per PGS-240 rule 1.
- **Rules and edge cases:**
  1. Reading mode hides block handles, insert control, drag targets and property editors and keeps links, read only checkboxes and code copy buttons, per PGS-240 rule 1.
  2. A checkbox is not clickable and clicking switches to editing at that line and applies the change and the switch is announced, per rule 3.
  3. The keyboard shortcut toggles reading mode and is listed in the page menu, per rule 5.
  4. A page the viewer cannot edit has no switch to editing and the click says why.
  5. The applied change is one undo step.
  6. A code copy button works in reading mode and announces copied.
  7. Property editors reappear on leaving the mode.
  8. The shortcut does not fire inside a text field.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/reading-mode.ts` (new).
- **Dependencies:** PGS-240
- **Acceptance:**
  - [ ] Controls hidden.
  - [ ] Checkbox switches to edit.
  - [ ] Shortcut listed.
- **Test plan:** reading mode tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1057 [ ] Reading mode state, position and print

- **Parent / sub-features:** deepens PGS-240. Children .1 rules, .2 states, .3 errors.
- **What it does:** Entering and leaving keep the scroll position to the paragraph, per PGS-240 rule 2.
- **Rules and edge cases:**
  1. Entering and leaving keep the scroll position to the paragraph, per PGS-240 rule 2.
  2. Reading mode is a view state in the URL and not a page setting, per rule 4.
  3. A search result opens at the matched block in whichever mode is active, per rule 6.
  4. Reading mode never hides lock, share or sync failure badges, per rule 7.
  5. Printing from reading mode uses the print layout of PGS-109 and the dialog says so, per rule 8.
  6. A URL with an unknown mode value opens editing.
  7. A shared link in reading mode shows no edit controls to a viewer.
  8. A mode change is announced once.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/reading-state.ts` (new).
- **Dependencies:** PGS-240
- **Acceptance:**
  - [ ] Position kept.
  - [ ] State in URL.
  - [ ] Badges stay.
- **Test plan:** reading state tests.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
