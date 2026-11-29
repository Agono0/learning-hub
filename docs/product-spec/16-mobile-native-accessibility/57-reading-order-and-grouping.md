# 16.57 Grouping and reading order of components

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
- **What it does:** Automated checks for roles, names and order.
- **Rules and edge cases:**
  1. Accessibility tree snapshots.
  2. Name not empty.
  3. No duplicate ids.
  4. Order checks.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/grouping/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GRP-001
- **Acceptance:**
  - [ ] Snapshots stable.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
