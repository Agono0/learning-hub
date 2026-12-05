# 16.57 Grouping and reading order of components

**Status:** reachable - `packages/core/src/a11y/wcag.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how cards, lists and composite widgets are grouped for assistive tech. Core accessibility is 16.1.

### GRP-001 Card grouping rules

- **Parent / sub-features:** GRP-000 grouping. Children GRP-002 to GRP-008.
- **What it does:** A card is one focus stop with a clear label and inner actions reachable by arrows or tab inside.
- **Rules and edge cases:**
  1. Label order: title, meta, status.
  2. Inner buttons separate stops.
  3. No nested links in labels.
  4. Card role per platform.
  5. Examples in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/cards.ts` (new), tests `packages/core/tests/cards.test.ts` (new)
- **Dependencies:** TRF-007
- **Acceptance:**
  - [ ] Label order matches rule.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-002 Status chips and badges

- **Parent / sub-features:** GRP-001.
- **What it does:** Chips carry text meaning, not only color.
- **Rules and edge cases:**
  1. Text always present.
  2. Count badges have a label.
  3. Decorative ones hidden.
  4. Contrast per CLR.
  5. Group read as one.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/chips.ts` (new), tests `packages/core/tests/chips.test.ts` (new)
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] No color only chips.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-003 Composite widgets

- **Parent / sub-features:** GRP-001.
- **What it does:** Tabs, trees, menus and listboxes follow standard key models.
- **Rules and edge cases:**
  1. Tabs arrows.
  2. Tree arrows and Home End.
  3. Selection follows focus option.
  4. Roles and states set.
  5. Table of widgets.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/composite.ts` (new), tests `packages/core/tests/composite.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Key models pass tests.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-004 Reading order for split layouts

- **Parent / sub-features:** GRP-001.
- **What it does:** Side panels and main areas keep a logical order in DOM and focus.
- **Rules and edge cases:**
  1. Order matches visual in LTR and RTL.
  2. Panels labeled.
  3. Collapsed panels removed from order.
  4. Resizers focusable.
  5. Test at three widths.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** TRF-004
- **Acceptance:**
  - [ ] Order correct at three widths.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-005 Dynamic content insertion

- **Parent / sub-features:** GRP-001.
- **What it does:** New items inserted above or below do not move focus unexpectedly.
- **Rules and edge cases:**
  1. Focus stays on current.
  2. Announcement of new items.
  3. Scroll anchoring.
  4. Undo placement.
  5. Test with live updates.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/dynamic.ts` (new), tests `packages/core/tests/dynamic.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Focus stable.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-006 Icon only and image content

- **Parent / sub-features:** GRP-001.
- **What it does:** Images have alt text or are marked decorative with rules.
- **Rules and edge cases:**
  1. Alt for meaning.
  2. Empty alt for decoration.
  3. Ink previews get a short text.
  4. User content alt by prompt.
  5. Lint.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/images.ts` (new), tests `packages/core/tests/images.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Lint passes.
- **Test plan:** Lint.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-007 Truncation and expansion

- **Parent / sub-features:** GRP-001.
- **What it does:** Truncated text can be expanded and full text is available to assistive tech.
- **Rules and edge cases:**
  1. Full label in accessible name.
  2. Expand button.
  3. Tooltip not only.
  4. Line limit rules.
  5. Zoom safe.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/truncate.ts` (new), tests `packages/core/tests/truncate.test.ts` (new)
- **Dependencies:** GRP-001
- **Acceptance:**
  - [ ] Full text exposed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GRP-008 Grouping tests

- **Parent / sub-features:** GRP-001.
- **What it does:** Automated checks for roles, accessible names, ids and reading order of grouped widgets, reusing the existing ARIA validator and naming its limits.
- **Rules and edge cases:**
  1. Verified: `validateAriaAttributes(role, attrs)` in `packages/core/src/a11y/wcag.ts` checks dialog and alertdialog (name and `aria-modal`), tablist (name), tab (boolean `aria-selected`, `aria-controls`), slider (three numeric value attributes) and switch (boolean `aria-checked`); it has no rules for `region`, `toolbar`, `button`, `status`, `alert`, `tabpanel` or `tooltip`.
  2. New rules to add: `toolbar` and `region` require a name; `button` requires a non empty name; `tabpanel` requires `aria-labelledby`.
  3. Case: dialog with no label and no `aria-modal` returns 2 errors; with both set returns valid true.
  4. Case: a tab with `aria-selected: 'true'` (a string) fails with 'tab requires boolean aria-selected'.
  5. Case: a card with an empty accessible name fails with `empty_name:<id>`; a card whose name is title then meta then status ('Physics notes, 3 pages, edited today') passes and the order is asserted.
  6. Case: duplicate ids in a rendered list of 20 cards fail with `duplicate_id:<id>`.
  7. Case: a link nested inside a card label fails with `nested_link_in_label:<id>`.
  8. Case: the tab order of a card with 2 inner buttons is card, button 1, button 2 and no other stops.
- **Data:** Fixtures: 6 attribute sets for the existing roles, 3 new role sets, a rendered list of 20 cards with one duplicate.
- **API and events:** Functions under test: `validateAriaAttributes` (exists), `checkCardName`, `findDuplicateIds`.
- **UI:** Accessibility tree snapshot of a card list and of a dialog, compared to stored snapshots.
- **Repo placement:** `packages/core/src/grouping/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GRP-001
- **Acceptance:**
  - [ ] The unlabeled dialog gives 2 errors.
  - [ ] A string `aria-selected` is rejected.
  - [ ] An empty card name is rejected.
  - [ ] The duplicate id is named.
  - [ ] The tab order has exactly 3 stops for a card with 2 buttons.
- **Test plan:** Vitest `packages/core/tests/a11y-grouping.test.ts`: `dialog_no_label_no_modal_two_errors`, `dialog_ok_valid`, `tab_string_selected_rejected`, `toolbar_unnamed_fails_after_rule`, `card_empty_name_fails`, `card_name_order_title_meta_status`, `duplicate_id_named`, `nested_link_in_label_fails`, `card_tab_order_three_stops`. Existing tests in `packages/core/tests/a11y-wcag.test.ts` keep passing.
- **Sources:** our design
- **Baseline:** `[~]` the validator for 6 roles exists (`packages/core/src/a11y/wcag.ts`, verified, tests in `packages/core/tests/a11y-wcag.test.ts`). New role rules, name and id checks are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
