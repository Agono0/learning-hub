# 72.3 Page tabs and the split pane (AS BUILT)

**Status:** reachable - `apps/web/src/components/pages/PageTabs.tsx` exists and the import graph reaches it; `apps/web/tests/page-tabs.test.ts` imports it; not driven in a browser.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `apps/web/src/lib/page-tabs.ts` (112 lines), `apps/web/src/components/pages/PageTabs.tsx` (87), `apps/web/src/components/pages/SplitPane.tsx` (63), wiring in `apps/web/src/components/pages/PageWorkspace.tsx` (810). Nothing was run.

### EDX-104 Page tabs and the read-only split pane

- **Status:** AS BUILT, with the gaps listed as rules 11 to 13.
- **Parent / sub-features:** EDX. Siblings: EDX-101 to EDX-103, EDX-105, EDX-106. Children: none.
- **What it does:** Keeps a short list of open pages per workspace with one active page, and can show a second page beside it, read only. The tab strip sits above the editor; the split pane appears under or beside it depending on width.
- **Rules and edge cases:**
  1. The model is pure: `TabsState` is `tabs` (ordered ids), `activeId` and `splitId` (`page-tabs.ts` lines 9 to 13). No DOM, no fetching, no storage access inside the model.
  2. Twelve tabs at most (`MAX_TABS`, line 6). Opening a thirteenth evicts the oldest tab that is neither the one being opened nor the split page (lines 21 to 32), so the split is never evicted by a new tab.
  3. Ids must look like a ULID (`ID_RE`, line 7). An id that fails the pattern is ignored by `openTab` and by `openSplit`, so a malformed link cannot add a tab.
  4. Closing the active tab activates its neighbour at the same position, or the previous one when it was last (lines 33 to 41). Closing a tab that is not active leaves the active tab alone.
  5. A split that becomes the active page is closed, because the pane would show the page twice (lines 43 to 47, and the same rule inside `closeTab`).
  6. The split refuses the active page (line 49). Swapping makes the split page primary and the old primary the split, and adds the split id to the tab list if it was not there (lines 59 to 64).
  7. `pruneTabs` drops ids that no longer exist, then repairs the active id (first remaining tab when the active one vanished) and clears a split that vanished or now equals the active page (lines 66 to 72).
  8. Keyboard: Home and End jump to the ends, Left and Right step with wrap, and in a right-to-left strip the two arrows swap meaning (`arrowTarget`, lines 74 to 86).
  9. Persistence is per workspace and tolerant: `tabsStorageKey(workspaceId)` names the key, `parseTabs` accepts only string ids matching the pattern, removes duplicates, caps at twelve, repairs `activeId` and `splitId`, and returns the empty state for anything malformed (lines 88 to 112). No migration and no version field.
  10. The strip is a `role="tablist"` with a translated label, each tab a `role="tab"` with `aria-selected`, a roving `tabIndex` (0 only for the active tab), a translated close button that names the page, and a dot with an accessible label when the page is dirty (`PageTabs.tsx` lines 26 to 80). Arrow keys read the computed direction from the element, so the strip mirrors in RTL, and titles carry `dir="auto"`.
  11. The split pane is read only by construction: it fetches the page through `pagesRequest`, renders the body through the shared `Markdown`, and holds no edit state, so it cannot create a second dirty state next to the editor (`SplitPane.tsx` lines 18 to 23). It has Make primary and Close buttons, a translated read-only note, and loading and error states as `role="status"` and `role="alert"` (lines 42 to 62).
  12. Wiring: the workspace reads the stored tabs when it loads (line 168), writes them back when they change (line 233), prunes them against the loaded page list (line 236), opens the page from the URL (line 240), closes with a guard (lines 247 to 252), renders the strip at line 508, the split target select at 518 to 526, the two-column grid at 541 and the pane at 790 to 798.
  13. Gap: tab state is not shared between browser tabs. Two windows on the same workspace each keep their own list in `localStorage` and the last writer wins.
  14. Gap: a page opened in a tab keeps its title from the list response, so a renamed page shows the old title until the list refetches.
  15. Gap: the split target is chosen from a native select of loaded pages. There is no drag-to-split, no second editor and no way to edit both sides.
- **Data:** `TabsState` in `localStorage` under `pages-tabs:<workspaceId>`. No server field and no migration.
- **API and events:** the pane reads `GET /api/pages/:id` through `pagesRequest`. No writes and no events.
- **UI:** `components/pages/PageTabs.tsx` (strip), `components/pages/SplitPane.tsx` (pane), both inside the page workspace.
- **Repo placement:** `apps/web/src/lib/page-tabs.ts` (model), `apps/web/src/components/pages/PageTabs.tsx`, `apps/web/src/components/pages/SplitPane.tsx`, `apps/web/src/components/pages/PageWorkspace.tsx` (wiring). Tests: `apps/web/tests/page-tabs.test.ts` (81 lines).
- **Dependencies:** `lib/pages-api` for the pane fetch; `ui/Markdown` for the body; the i18n catalogs for labels. Recorded as out of scope in folder 61's `00-README.md`.
- **Acceptance:**
  - [ ] Opening a thirteenth page drops the oldest inactive tab and keeps the split page.
  - [ ] Closing the last tab activates the previous one.
  - [ ] A split showing the active page closes when that page is activated.
  - [ ] A stored tab list with a malformed id loads without that tab.
  - [ ] Arrow keys move between tabs and reverse in an RTL strip.
  - [ ] The split pane never shows an editor.
- **Test plan:** `apps/web/tests/page-tabs.test.ts` covers the model. Add a UI test for the roving tabindex and the RTL arrow direction, and one for pruning after a page is deleted.
- **Sources:** the model, both components and the workspace wiring (read); the test file (listed, not run).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** the strip uses logical padding (`ps-1`, `ms-1`) and reads its computed direction for arrow keys, so it mirrors in an Arabic workspace; titles carry `dir="auto"` so an Arabic page name renders correctly inside an English strip. The pane's border is logical (`md:border-s`) and its layout stacks under the editor on narrow screens. All labels come from the catalogs.

#### EDX-104 follow-up: tab lists follow other windows (this PR)

Rule 13 (two windows, last writer wins and neither notices) is narrowed. `adoptRemoteTabs` in `page-tabs.ts` takes the list and split another window wrote, and `PageWorkspace` applies it on the `storage` event for this workspace's key. This window's open page is never moved: if the other list dropped it, it is appended back, and the cap evicts the oldest tab that is neither that page nor the split. A split equal to this window's page is dropped. A removed key, malformed JSON or an emptied list changes nothing. Rule 14 (stale titles) did not reproduce: titles come from the live `pages` list and the open page's own title state. Tests: `apps/web/tests/page-tabs.test.ts`.
