# 16.29 Command palette and navigation

**Status:** reachable - `packages/core/src/nav/deeplinks.ts` exists and the import graph reaches it; `packages/core/tests/nav-deeplinks.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the palette, switcher, history, breadcrumbs, recents, shortcut help and deep links. Core shortcuts are 16.14.

### PAL-001 Command palette

- **Parent / sub-features:** PAL-000 quick access. Children PAL-002 to PAL-008.
- **What it does:** A palette opens with a shortcut and runs any command by name.
- **Rules and edge cases:**
  1. Opens with Ctrl K or Cmd K and from a toolbar button.
  2. Fuzzy matching over command names from the registry.
  3. Disabled commands show why.
  4. Recent commands list first.
  5. Escape closes and returns focus.
  6. Screen readers announce the result count.
- **Data:** none.
- **API and events:** none.
- **UI:** a modal palette.
- **Repo placement:** `packages/core/src/nav/palette.ts` (new), tests `packages/core/tests/palette.test.ts` (new)
- **Dependencies:** PSG-001, SWC-001
- **Acceptance:**
  - [ ] Shortcut and button.
  - [ ] Fuzzy match.
  - [ ] Disabled explain.
  - [ ] Focus returns.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PAL-002 Quick switcher

- **Parent / sub-features:** PAL-001.
- **What it does:** A switcher jumps to a document, deck, course or note by name.
- **Rules and edge cases:**
  1. Search is local.
  2. Results show type and location.
  3. Recent items come first.
  4. Arabic and English names both match.
  5. Enter opens, a modifier opens in a new window.
  6. Works offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a switcher list.
- **Repo placement:** `packages/core/src/nav/switcher.ts` (new), tests `packages/core/tests/switcher.test.ts` (new)
- **Dependencies:** PAL-001, QRY-006
- **Acceptance:**
  - [ ] Local search.
  - [ ] Type shown.
  - [ ] Both languages.
  - [ ] New window option.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic fold applies.

### PAL-003 Navigation history

- **Parent / sub-features:** PAL-001.
- **What it does:** Back and forward work across the app with a history that survives restart.
- **Rules and edge cases:**
  1. History holds 50 entries (proposal).
  2. Back restores scroll and selection.
  3. Forward works after back.
  4. History is local.
  5. Private mode keeps none.
  6. Keyboard shortcuts match the browser style.
- **Data:** local.
- **API and events:** none.
- **UI:** back and forward buttons.
- **Repo placement:** `packages/core/src/nav/history.ts` (new), tests `packages/core/tests/history.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] 50 entries.
  - [ ] Scroll restored.
  - [ ] Local.
  - [ ] Shortcuts.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** back and forward arrows mirror in RTL.

### PAL-004 Breadcrumbs and location

- **Parent / sub-features:** PAL-001.
- **What it does:** Deep screens show a breadcrumb path with links to each level.
- **Rules and edge cases:**
  1. Breadcrumbs appear from depth three.
  2. Each crumb is a link.
  3. The last crumb is plain text with current page marked.
  4. Long paths collapse the middle with a menu.
  5. Screen readers get a navigation landmark.
  6. Names truncate with full text on focus.
- **Data:** none.
- **API and events:** none.
- **UI:** a breadcrumb bar.
- **Repo placement:** `packages/core/src/nav/breadcrumbs.ts` (new), tests `packages/core/tests/breadcrumbs.test.ts` (new)
- **Dependencies:** VCT-006
- **Acceptance:**
  - [ ] Shown from depth three.
  - [ ] Current marked.
  - [ ] Collapse works.
  - [ ] Landmark.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** separators mirror.

### PAL-005 Recently opened and pinned items

- **Parent / sub-features:** PAL-001.
- **What it does:** A home list shows recent and pinned items with remove from list.
- **Rules and edge cases:**
  1. Recent holds 20.
  2. Remove from list does not delete the item.
  3. Pins hold 20 and sync.
  4. Order is by last open.
  5. Private items are hidden from recents on the lock screen.
  6. Works offline.
- **Data:** `recent` table local.
- **API and events:** none.
- **UI:** a home list.
- **Repo placement:** `packages/core/src/nav/recent.ts` (new), tests `packages/core/tests/recent.test.ts` (new)
- **Dependencies:** LKS-003
- **Acceptance:**
  - [ ] 20 recent.
  - [ ] Remove safe.
  - [ ] Pins sync.
  - [ ] Private hidden.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PAL-006 Keyboard shortcut help overlay

- **Parent / sub-features:** PAL-001.
- **What it does:** A question mark key opens a searchable shortcut list from the registry.
- **Rules and edge cases:**
  1. Generated from the registry.
  2. Searchable.
  3. Groups by area.
  4. Shows platform specific keys.
  5. Closes with Escape.
  6. Reachable from the menu.
- **Data:** none.
- **API and events:** none.
- **UI:** an overlay.
- **Repo placement:** `packages/core/src/nav/shortcut-help.ts` (new), tests `packages/core/tests/shortcut-help.test.ts` (new)
- **Dependencies:** PSG-001
- **Acceptance:**
  - [ ] Generated.
  - [ ] Searchable.
  - [ ] Platform keys.
  - [ ] Escape closes.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PAL-007 Deep links inside the app

- **Parent / sub-features:** PAL-001.
- **What it does:** Every item has a stable link that opens it on any device, with a sign in return.
- **Rules and edge cases:**
  1. Links use ids, not titles.
  2. A missing item shows a not found page with search.
  3. Permission failures say you may not have access.
  4. Links never leak private titles in previews.
  5. Links open the right pane state.
  6. Copy link is in every item menu.
- **Data:** none.
- **API and events:** none.
- **UI:** copy link action.
- **Repo placement:** `packages/core/src/nav/deeplinks.ts` (new), tests `packages/core/tests/deeplinks.test.ts` (new)
- **Dependencies:** BKL-002, TBF-002
- **Acceptance:**
  - [ ] Id based.
  - [ ] Not found helpful.
  - [ ] No title leak.
  - [ ] Copy link everywhere.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PAL-008 Navigation performance and evidence

- **Parent / sub-features:** PAL-001.
- **What it does:** Palette and switcher open in a budget on a large library and results are recorded from real runs.
- **Rules and edge cases:**
  1. Budget: open under 100 ms, results under 200 ms (proposal).
  2. Library fixture of 10,000 items.
  3. Results recorded honestly.
  4. Regressions fail CI after the baseline is set.
  5. Not measured is stated.
  6. Stored in `docs/perf/`.
- **Data:** files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/nav/perf.ts` (new), tests `packages/core/tests/perf.test.ts` (new)
- **Dependencies:** QRY-007
- **Acceptance:**
  - [ ] Budget set.
  - [ ] Fixture exists.
  - [ ] Honest results.
  - [ ] Regression gate.
- **Test plan:** benchmark.
- **Sources:** budget unmeasured (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
