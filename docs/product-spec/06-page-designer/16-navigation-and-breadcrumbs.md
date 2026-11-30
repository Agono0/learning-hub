# 06.16 Page designer: navigation inside a page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/page.tsx`, the pages area (page tree as described in DSG-001) and `apps/web/src/lib/shortcut-overrides.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-1600 Breadcrumbs in the designer

- **Parent / sub-features:** child of DSG-001, children DSG-1600.1 (path), DSG-1600.2 (truncation), DSG-1600.3 (edit)
- **What it does:** The designer shows where the current page sits in the page tree and lets the user move to any ancestor in one click.
- **Rules and edge cases:**
  - 1. The path shows at most 4 segments with the middle collapsed into a menu, always keeping the root and the current page.
  - 2. Each segment is a link to that page in the designer, and the last segment is plain text.
  - 3. The breadcrumb reflects the page tree, not the last visited path, so it is the same however the user arrived.
  - 4. Renaming a page updates the breadcrumb immediately without a reload.
  - 5. A page inside a shared space shows the space name as the root segment.
  - 6. The collapsed menu lists the hidden ancestors in order and is keyboard navigable.
  - 7. The breadcrumb never shows a page the user cannot read; such a segment is replaced by an ellipsis that is not interactive.
- **Data:** ancestor chain computed from the page tree.
- **API and events:** none.
- **UI:** a breadcrumb bar above the canvas.
- **Repo placement:** designer shell component.
- **Dependencies:** DSG-001, PRM-003.
- **Acceptance:**
  - [ ] Four segment limit with a collapsed menu.
  - [ ] Tree based, not history based.
  - [ ] Unreadable ancestors are not links.
  - [ ] Rename updates without reload.
- **Test plan:** UI (deep page, rename, restricted ancestor), a11y (collapsed menu keyboard).
- **Sources:** our design.
- **Baseline:** `[~]` pages have a tree in the pages area; a designer breadcrumb is not confirmed.
- **Arabic and RTL:** The path reads right to left with the root at the start edge; separators mirror.

### DSG-1601 Page tree panel

- **Parent / sub-features:** child of DSG-1600, children DSG-1601.1 (tree), DSG-1601.2 (actions), DSG-1601.3 (state)
- **What it does:** A side panel shows the page tree with expand and collapse, drag to reorder and a context menu for the common actions, and keeps its state per device.
- **Rules and edge cases:**
  - 1. The panel shows the tree with the current page highlighted and its ancestors expanded.
  - 2. Expanded state is remembered per device, not synced, because screen space differs.
  - 3. Reordering by drag changes the parent or the sibling order and asks once when it changes a parent.
  - 4. Context menu: open in designer, open live page, duplicate, move, share, delete.
  - 5. A page with children cannot be deleted without choosing what happens to them (move to parent or delete with it).
  - 6. The panel is keyboard navigable with arrow keys, and Enter opens the page in the designer.
  - 7. Search inside the panel filters the tree and keeps ancestors visible with a match count.
- **Data:** local expanded state; tree from the pages area.
- **API and events:** events `page.moved`.
- **UI:** a resizable side panel with the tree.
- **Repo placement:** designer shell component.
- **Dependencies:** DSG-1600, DSG-1103.
- **Acceptance:**
  - [ ] Expanded state per device.
  - [ ] Reparenting asks once.
  - [ ] Delete with children requires a choice.
  - [ ] Keyboard navigation works.
- **Test plan:** UI (drag reparent, delete with children, search), a11y (arrow key tree).
- **Sources:** our design.
- **Baseline:** `[ ]` no tree panel in the designer.
- **Arabic and RTL:** The panel sits on the start edge and mirrors; indentation grows toward the end edge.

### DSG-1602 In page find and jump

- **Parent / sub-features:** child of DSG-1601, children DSG-1602.1 (find), DSG-1602.2 (jump), DSG-1602.3 (results)
- **What it does:** A find bar locates text and block types on the current page and jumps to each result, which matters because virtualized pages cannot use the browser's own find.
- **Rules and edge cases:**
  - 1. Find matches visible text and block type names, and says which kind each result is.
  - 2. Results are listed with a snippet of the matched text and the block's position in the page.
  - 3. Jumping to a result measures and renders the block first (DSG-1401), then scrolls to it with a brief highlight.
  - 4. Find is case insensitive and diacritic insensitive for Arabic.
  - 5. The find bar never modifies the page; replace is not offered.
  - 6. Results count is shown and the current result index is stated for screen readers.
  - 7. Closing find restores the previous scroll position if the user did not jump.
- **Data:** find index built from the page content.
- **API and events:** none.
- **UI:** a find bar with a result list and next and previous actions.
- **Repo placement:** designer shell, page renderer.
- **Dependencies:** DSG-1401, DSG-1600.
- **Acceptance:**
  - [ ] Matches text and block types.
  - [ ] Jump works on a virtualized page.
  - [ ] Arabic matching ignores diacritics.
  - [ ] No replace.
- **Test plan:** UI (find on a 500 block page), unit (Arabic normalization), a11y (result announcements).
- **Sources:** our design.
- **Baseline:** `[ ]` no in page find.
- **Arabic and RTL:** Arabic matching normalizes alef and yeh forms; highlights mirror.

### DSG-1603 Back to where you were

- **Parent / sub-features:** child of DSG-1600, children DSG-1603.1 (return), DSG-1603.2 (state), DSG-1603.3 (expiry)
- **What it does:** Leaving the designer for a linked page and coming back restores the scroll position, the selected block and the open panel.
- **Rules and edge cases:**
  - 1. Restored state: scroll position, selected block, open side panel and its tab, and the zoom level.
  - 2. State is kept for 30 minutes and for at most 10 pages, dropping the oldest.
  - 3. A block that no longer exists after the return clears the selection and keeps the scroll near its old position.
  - 4. The browser back button returns to the same state as the in app back action.
  - 5. Restoring never reopens a panel the user closed in another tab.
  - 6. State is per device and per tab where the browser allows, so two tabs do not fight.
  - 7. Returning to a page after a version conflict (DSG-1104) shows the conflict banner before restoring the selection.
- **Data:** local `designer_return_state`.
- **API and events:** none.
- **UI:** no new UI; behavior only.
- **Repo placement:** designer shell state module.
- **Dependencies:** DSG-1600, DSG-1104.
- **Acceptance:**
  - [ ] Five pieces of state restored.
  - [ ] Missing block handled.
  - [ ] Browser back matches in app back.
  - [ ] Tabs do not fight.
- **Test plan:** UI (navigate away and back, delete a block meanwhile), manual script (two tabs).
- **Sources:** our design.
- **Baseline:** `[ ]` no return state.
- **Arabic and RTL:** Scroll positions are logical where possible; zoom is neutral.

### DSG-1604 Opening a page from a link

- **Parent / sub-features:** child of DSG-1600, children DSG-1604.1 (deep link), DSG-1604.2 (block anchor), DSG-1604.3 (permissions)
- **What it does:** A link can open a specific page in the designer, optionally at a specific block, and a link to a page the user cannot edit opens read only with a clear reason.
- **Rules and edge cases:**
  - 1. Links carry the page id and an optional block id; the block is scrolled into view and selected.
  - 2. A page the user can read but not edit opens in the live view with a "read only" note and a request access action.
  - 3. A page the user cannot read shows a plain "no access" message with no title, so nothing leaks.
  - 4. A link to a deleted page says the page was deleted and offers the nearest ancestor.
  - 5. Block anchors survive a layout change only if the block still exists; otherwise the page opens at the top with a note.
  - 6. Links never include a session token or any credential.
  - 7. Opening a link while the designer is already open replaces the current page after asking if there are unsaved changes.
- **Data:** deep link parameters.
- **API and events:** none.
- **UI:** a read only banner and a request access action.
- **Repo placement:** designer routing.
- **Dependencies:** DSG-1600, PRM-003.
- **Acceptance:**
  - [ ] Block anchors work.
  - [ ] No title leaks for unreadable pages.
  - [ ] Deleted page offers the ancestor.
  - [ ] Unsaved changes prompt before replacing.
- **Test plan:** handler (permission cases), UI (block anchor, unsaved prompt).
- **Sources:** our design.
- **Baseline:** `[~]` the pages area routes by page id; block anchors and read only link handling are not defined.
- **Arabic and RTL:** Links are direction neutral; banners are translated and mirror.

### DSG-1605 Multiple tabs on the same page

- **Parent / sub-features:** child of DSG-1603, children DSG-1605.1 (detection), DSG-1605.2 (warning), DSG-1605.3 (merge)
- **What it does:** When the same page is open in two tabs, the designer detects it and prevents one tab from silently overwriting the other's work.
- **Rules and edge cases:**
  - 1. A second tab on the same page shows a banner stating the page is open elsewhere, with the other tab's last change time.
  - 2. The second tab opens read only until the user chooses "take over here", which makes the other tab read only.
  - 3. Taking over asks the other tab's user (the same person) to keep or discard its unsaved changes, shown in that tab.
  - 4. Saving in the active tab updates the other tab's read only view within 2 seconds.
  - 5. Detection uses a local channel between tabs, not a server lock, so it works offline.
  - 6. Closing the active tab returns edit rights to the remaining tab automatically.
  - 7. The banner never blocks viewing, only editing.
- **Data:** tab ownership via local channel.
- **API and events:** none.
- **UI:** a banner with take over and read only states.
- **Repo placement:** designer shell state module.
- **Dependencies:** DSG-1603.
- **Acceptance:**
  - [ ] Second tab read only by default.
  - [ ] Take over hands over cleanly.
  - [ ] Works offline.
  - [ ] Closing returns edit rights.
- **Test plan:** manual script (two tabs, take over, close), unit (channel messages).
- **Sources:** our design.
- **Baseline:** `[ ]` no tab coordination.
- **Arabic and RTL:** Banner text is translated; the banner mirrors.

### DSG-1606 Navigation for long pages

- **Parent / sub-features:** child of DSG-1601, children DSG-1606.1 (outline), DSG-1606.2 (sticky), DSG-1606.3 (keyboard)
- **What it does:** A long page gets a compact outline of its headings that stays reachable, so a user can jump between sections without scrolling.
- **Rules and edge cases:**
  - 1. The outline lists heading blocks only, in page order, with indentation by level.
  - 2. It appears when the page has more than 5 headings and hides when it has none.
  - 3. The current section highlights as the user scrolls, using the same measurement as virtualization so it stays accurate.
  - 4. Clicking an outline item jumps to the heading with the block selected, not just scrolled to.
  - 5. The outline is collapsible and its state is remembered per device.
  - 6. Keyboard shortcut opens the outline and arrow keys move through it; Enter jumps.
  - 7. The outline never shows headings from collapsed or hidden sections, because those are not on the page.
- **Data:** heading index derived from the page.
- **API and events:** none.
- **UI:** a floating outline with the current section marked.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-1601, DSG-1401.
- **Acceptance:**
  - [ ] Only headings, in order.
  - [ ] Current section tracks scroll.
  - [ ] Jump selects the block.
  - [ ] Hidden sections excluded.
- **Test plan:** UI (long page scroll tracking, jump), a11y (keyboard outline).
- **Sources:** our design.
- **Baseline:** `[ ]` no outline.
- **Arabic and RTL:** The outline sits on the end edge and mirrors; heading text keeps its own direction.
