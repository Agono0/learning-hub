# 16.69 Large lists and heavy screens

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover accessibility and speed on screens with thousands of items. Core accessibility is 16.1.

### LDG-001 Virtualized list accessibility
- **Parent / sub-features:** LDG-000 large data. Children LDG-002 to LDG-008.
- **What it does:** Virtual lists expose total count and position to assistive tech.
- **Rules and edge cases:**
  1. Set size and position.
  2. Scroll by page keys.
  3. Focus not lost on recycle.
  4. Jump to item.
  5. Test with 10000 items.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/virtual.ts` (new), tests `packages/core/tests/virtual.test.ts` (new)
- **Dependencies:** TRF-007
- **Acceptance:**
  - [ ] Count exposed.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-002 Paging and load more
- **Parent / sub-features:** LDG-001.
- **What it does:** Load more buttons are real buttons with status text.
- **Rules and edge cases:**
  1. No infinite scroll without a stop.
  2. Count loaded.
  3. Focus stays.
  4. Error retry.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/paging.ts` (new), tests `packages/core/tests/paging.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [ ] Focus stays.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-003 Search results announcements
- **Parent / sub-features:** LDG-001.
- **What it does:** Result counts announce after typing pauses.
- **Rules and edge cases:**
  1. Debounce 500 ms (proposal).
  2. Count text.
  3. No per key announce.
  4. Zero results message.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] One announce per pause.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-004 Sort and filter state
- **Parent / sub-features:** LDG-001.
- **What it does:** Sort and filter state shows in text and is reachable.
- **Rules and edge cases:**
  1. Chips with remove.
  2. Summary line.
  3. Clear all.
  4. Persist.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/filters.ts` (new), tests `packages/core/tests/filters.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [ ] Summary line shown.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-005 Heavy screen budgets
- **Parent / sub-features:** LDG-001.
- **What it does:** Budgets for first paint and input latency on low devices.
- **Rules and edge cases:**
  1. First paint 1.5 s (proposal).
  2. Input 100 ms.
  3. Measured on listed devices.
  4. Regressions fail CI where possible.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/budgets.ts` (new), tests `packages/core/tests/budgets.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [ ] Budget measured.
- **Test plan:** Perf test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-006 Memory and image handling
- **Parent / sub-features:** LDG-001.
- **What it does:** Thumbnails are sized and released off screen.
- **Rules and edge cases:**
  1. Size caps.
  2. Release.
  3. Placeholder text.
  4. Alt kept.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/images.ts` (new), tests `packages/core/tests/images.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [ ] No leak in scroll test.
- **Test plan:** Perf test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-007 Selection in large lists
- **Parent / sub-features:** LDG-001.
- **What it does:** Select all means all matching items with a clear count.
- **Rules and edge cases:**
  1. All loaded vs all matching.
  2. Warning.
  3. Cap.
  4. Undo.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/select.ts` (new), tests `packages/core/tests/select.test.ts` (new)
- **Dependencies:** KLM-002
- **Acceptance:**
  - [ ] Count clear.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LDG-008 Large data tests
- **Parent / sub-features:** LDG-001.
- **What it does:** Tests with generated data sets.
- **Rules and edge cases:**
  1. 10k and 100k items.
  2. Arabic text.
  3. Long titles.
  4. Screen reader spy.
  5. CI where practical.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/large/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [ ] Sets run.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
