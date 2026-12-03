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
- **What it does:** Tests for large lists built on the real windowing math, with the accessibility gaps pinned as expected failures.
- **Rules and edge cases:**
  1. Verified in `windowRange` (`apps/web/src/lib/use-windowed-list.ts`): `firstVisible = floor(max(0, scrollTop) / rowHeight)`; `startIndex = clamp(firstVisible - overscan, 0, itemCount)`; `endIndex = clamp(firstVisible + ceil(viewportHeight / rowHeight) + 1 + overscan, 0, itemCount)`; `offsetY = startIndex * rowHeight`; `totalHeight = itemCount * rowHeight`; default overscan 4, default viewport height 600 before measurement; an empty list or `rowHeight <= 0` returns all zeros.
  2. Worked values: 1200 items, row 40, viewport 600, scrollTop 0 gives start 0, end 0 + ceil(15) + 1 + 4 = 20, offset 0, total 48000; scrollTop 4000 gives first visible 100, start 96, end 100 + 16 + 4 = 120, offset 3840; scrollTop 99999 (a value no browser reports) gives start 1200 and end 1200, an empty window; a real browser clamps scrollTop to 47400 (48000 minus 600), which gives first visible 1185, start 1181 and end 1200 (a case to test).
  3. Verified in `WindowedTaskList`: the outer container has `role="list"` and an `aria-label`; the rows are absolutely positioned at `i * rowHeight`; short lists use plain rendering below a threshold.
  4. Gap (before this slice), verified by reading: only about 20 rows are in the DOM, and the rows carried no role, no `aria-setsize` and no `aria-posinset`, so a screen reader announced 'list, 20 items' for a 1200 item list and counted positions from the top of the window. Built: each rendered row is a `listitem` with `aria-setsize` set to the item count and `aria-posinset` set to index plus 1, the positioning wrapper is `role='presentation'` so the listitems are owned by the list, and a visually hidden count line reads 'Showing 1 to 20 of 1200' from `windowCountText`.
  5. Gap: browser find in page and Ctrl+F cannot see unrendered rows; the list needs a search box (LDG-003) and a visible note.
  6. Gap: the scroll handler sets state on every scroll event without frame throttling (verified, no `requestAnimationFrame`); test the render count during a 100 event scroll (proposal budget: at most 60 renders).
  7. Gap: keyboard focus on a row that scrolls out of the window unmounts it and focus is lost; the focused index must stay rendered (proposal).
  8. Rule: announcements use 'Showing 1 to 20 of 1200' and never announce each scroll.
- **Data:** Fixture `large-list.json`: itemCount 0, 1, 20, 1200, 50000; rowHeight 40 and 56; viewport 300, 600, 900.
- **API and events:** `windowRange({scrollTop, viewportHeight, rowHeight, itemCount, overscan?})` (exists).
- **UI:** Test only; the list shows a count line and a search box above it.
- **Repo placement:** `packages/core/src/large/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** LDG-001
- **Acceptance:**
  - [x] All worked values above are asserted (0, 1, 20, 1200 items; the 4000 px window; the clamped bottom position).
  - [ ] Rows carry `aria-setsize` 1200 and a correct `aria-posinset` after the fix.
  - [ ] A focused row stays in the DOM after scrolling away by 3 screens.
  - [ ] 100 scroll events cause at most 60 renders after the fix.
  - [ ] The count line says 'Showing 97 to 120 of 1200' at scrollTop 4000.
- **Test plan:** Existing tests in `apps/web/tests/sp-windowed-list-integration.test.ts` (read): 'opens with the top slice plus overscan', 'advances the window with scroll and anchors the offset to the slice start', 'clamps at the end of the list', 'handles empty lists and degenerate row heights', 'renders only the viewport slice of a 1200-item list, not all rows', 'a taller viewport shows more rows'. New: `scrolltop_4000_start_96_end_120`, `scrolltop_beyond_end_clamped`, `row_height_56_viewport_900`, `setsize_posinset_present` (expected fail today), `focused_row_kept_mounted` (expected fail today), `scroll_100_events_render_budget`, `count_line_text`.
- **Sources:** `apps/web/src/lib/use-windowed-list.ts`, `apps/web/src/components/tasks/WindowedTaskList.tsx` and `apps/web/tests/sp-windowed-list-integration.test.ts` (read).
- **Baseline:** `[~]` fixed height windowing and six tests exist (verified); setsize, posinset and the count line are built (verified by running `apps/web/tests/windowed-list-a11y.test.ts`, 11 cases, including the real-browser clamped scroll position). Still `[ ]`: keeping a focused row rendered when it scrolls out of the window, and frame throttling of the scroll handler.
- **Arabic and RTL:** no direction-specific behavior.
