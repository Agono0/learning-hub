# 04.17 Tabs and split view

Working with several pages at once inside the app: tabs, split panes, peek previews and the state that comes back after a reload. PGS-085 owns navigation and PGS-087 history. This file owns the tab model, pane layout and restore rules.

Research: `../research/obsidian-inventory-11-editing-syntax.md` (panes and tabs), `../research/obsidian-inventory-17-mobile.md` (mobile tab behavior), `../research/logseq-inventory-03-journals-graph-search.md` (sidebar peek). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `apps/web/src/components/AppShell.tsx` renders one main route. There is no tab strip, no split pane and no peek.
- Browser tabs are the only way to see two pages together today.

### PGS-280 [ ] In-app tab strip

- **Parent / sub-features:** parent PGS-085. Children .1 open, .2 close, .3 limit.
- **What it does:** A strip of tabs above the page lets a person keep several pages open and switch with one click.
- **Rules and edge cases:**
  1. A plain click on a link replaces the current tab; a modified click opens a new tab next to the current one.
  2. At most 20 tabs are open per window, and opening the 21st closes the least recently used tab that is not pinned, with a toast naming the page.
  3. A tab shows the icon and title, truncates the title with an ellipsis at 24 characters and shows the full title in a tooltip.
  4. A dirty tab, one with unsaved sync, shows a dot and never closes silently without a confirm only when sync has truly failed.
  5. Middle click and the close glyph close a tab, and close focuses the neighbour on the leading side.
  6. Tabs can be pinned; a pinned tab shows only the icon and survives a close others action.
  7. Duplicate opens of the same page focus the existing tab instead of opening a copy, unless opened with the duplicate action.
  8. The strip scrolls with arrows when tabs overflow, and the active tab scrolls into view.
- **Data:** `workspace_tabs(user_id, device_id, tab_id, page_id, position, pinned, last_active_at)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/tabs` with the full list; emits `tabs.changed`.
- **UI:** a tab strip with icons, a close glyph, an overflow scroller, a pin state.
- **Repo placement:** `apps/web/src/components/tabs/TabStrip.tsx` (new), `apps/web/src/lib/tabs.ts` (new).
- **Dependencies:** PGS-085, PGS-280.
- **Acceptance:**
  - [ ] The 21st tab closes the least recently used unpinned tab.
  - [ ] A duplicate open focuses the existing tab.
  - [ ] Pinned tabs survive close others.
- **Test plan:** limit eviction test; duplicate test; pin test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The strip lays out right to left in RTL, close glyphs sit on the leading side, and arrows keys swap meaning.

### PGS-281 [ ] Keyboard model for tabs

- **Parent / sub-features:** parent PGS-085. Children .1 switch, .2 move, .3 close.
- **What it does:** Every tab action has a key and an accessible name, and the strip is one tab stop with arrow navigation inside it.
- **Rules and edge cases:**
  1. The strip is one tab stop; arrow keys move between tabs, Home and End go to the first and last tab, and Enter or Space activates.
  2. A shortcut cycles tabs by recent use, with a second shortcut cycling by position.
  3. A shortcut jumps to tab 1 through 8 and tab 9 jumps to the last tab.
  4. Alt plus arrow keys move the focused tab, with the new position announced.
  5. Close announces the closed page title and the newly active title.
  6. A reopen closed tab shortcut restores the last 10 closed tabs in order, including scroll position.
  7. Shortcuts are listed in the shortcut map (PGS-300) and can be rebound there.
  8. The strip has role tablist and each tab role tab with aria-selected, and its content region is labelled by the tab.
- **Data:** none new; closed tab stack is session state.
- **API and events:** none; client only.
- **UI:** focus rings on tabs, a live region for announcements.
- **Repo placement:** `apps/web/src/components/tabs/useTabKeys.ts` (new).
- **Dependencies:** PGS-280, PGS-300.
- **Acceptance:**
  - [ ] The strip is one tab stop.
  - [ ] Reopen restores scroll position.
  - [ ] Announcements name pages.
- **Test plan:** keyboard test; ARIA role test; reopen stack test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** In RTL the left and right arrow keys swap so the arrow points the way the strip lays out.

### PGS-282 [ ] Split view panes

- **Parent / sub-features:** parent PGS-085. Children .1 open beside, .2 resize, .3 close pane.
- **What it does:** Two pages can sit side by side, each with its own scroll and caret, and a divider that resizes them.
- **Rules and edge cases:**
  1. Open beside puts the page in a second pane, and at most 2 panes are supported on desktop in this version.
  2. The divider moves in steps of 1 percent with keys and freely with the pointer, and each pane has a minimum width of 320 px.
  3. The active pane has a visible focus ring, and keyboard shortcuts act on the active pane only.
  4. Both panes can show the same page; edits show in both live, and the caret of the other pane is not mirrored.
  5. Close pane keeps the remaining pane at full width and the closed page stays in the tab strip.
  6. Under 900 px width split view is disabled and the open beside action opens a new tab, with a one line reason.
  7. A drag of a tab to the edge of the content area creates a pane, with a drop hint shown before release.
  8. The pane ratio is stored per window and restored after reload.
- **Data:** `workspace_layout(user_id, device_id, layout_json)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/layout`; emits `layout.changed`.
- **UI:** a divider, a pane focus ring, a drop hint, an open beside action in link menus.
- **Repo placement:** `apps/web/src/components/tabs/SplitView.tsx` (new).
- **Dependencies:** PGS-280, PGS-281.
- **Acceptance:**
  - [ ] Panes keep a 320 px minimum.
  - [ ] Under 900 px the action opens a tab.
  - [ ] The ratio survives reload.
- **Test plan:** resize bounds test; narrow viewport test; restore test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The first pane sits on the right in RTL; divider keys swap direction.

### PGS-283 [ ] Peek preview of a linked page

- **Parent / sub-features:** parent PGS-085. Children .1 hover, .2 keyboard, .3 touch.
- **What it does:** Hovering a page link shows a small read only preview, so a reader can check a target without leaving the page.
- **Rules and edge cases:**
  1. Hover for 500 ms opens the peek, and moving off the link and the peek for 200 ms closes it.
  2. The peek shows the title, icon and the first 12 blocks read only, with a fade at the bottom and an open action.
  3. Keyboard focus on a link opens the peek only through a dedicated shortcut, never on plain focus, so tabbing is not noisy.
  4. On touch a long press opens the peek and a tap outside closes it.
  5. The peek never loads a page the person cannot read; it shows a no access line with no title leak.
  6. The peek can be turned off in settings and is off when the reduced motion or data saver setting is on.
  7. Only one peek is open at a time, and opening a new one closes the old.
  8. A peek of a page with a lock shows the lock badge.
- **Data:** none new.
- **API and events:** `GET /api/pages/[id]/peek`; cached 60 seconds; emits none.
- **UI:** a floating card with title and fade, an open action, a no access state.
- **Repo placement:** `apps/web/src/components/pages/PagePeek.tsx` (new).
- **Dependencies:** PGS-280, PGS-052.
- **Acceptance:**
  - [ ] No title leaks without access.
  - [ ] Plain focus does not open it.
  - [ ] Only one peek is open.
- **Test plan:** timing test; permission leak test; touch test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The card anchors to the link on the inline end side, and the fade follows the text direction.

### PGS-284 [ ] Restore of tabs after reload

- **Parent / sub-features:** parent PGS-087. Children .1 save, .2 restore, .3 conflict.
- **What it does:** After a reload or a crash the tabs, panes and scroll positions return.
- **Rules and edge cases:**
  1. Tab list and layout save on each change, debounced by 1 second.
  2. On load the app restores tabs, and loads only the active tab's content at once; others load when selected.
  3. A tab whose page was deleted shows a gone state and closes after one click, with its title kept.
  4. Restore of the same device only; a different device keeps its own tabs, and a Send tab to device action is out of scope here.
  5. A crash during an edit restores the draft through the local store, then the tab, in that order.
  6. A restore with more than 20 saved tabs keeps the first 20 and drops the rest.
  7. Restore never changes the URL the person typed, and a deep link opens its page as a new active tab.
  8. A setting turns restore off and opens the last page only.
- **Data:** uses `workspace_tabs` and `workspace_layout`.
- **API and events:** `GET /api/tabs`, `GET /api/layout`.
- **UI:** a gone state tab, a settings toggle.
- **Repo placement:** `apps/web/src/lib/tabs-restore.ts` (new).
- **Dependencies:** PGS-280, PGS-282.
- **Acceptance:**
  - [ ] Only the active tab loads at once.
  - [ ] A deep link opens as the active tab.
  - [ ] Restore can be turned off.
- **Test plan:** reload test; deleted page test; deep link test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Restored tab order follows the stored position and lays out per direction.

### PGS-285 [ ] Mobile page switcher

- **Parent / sub-features:** parent PGS-085. Children .1 card grid, .2 swipe, .3 close.
- **What it does:** On a narrow screen the tab strip becomes a switcher showing open pages as cards.
- **Rules and edge cases:**
  1. Under 768 px the strip is replaced by a button with a count badge, and the count caps at 99.
  2. The switcher shows cards with the title and a small snapshot of the first lines, rendered from cached text, not an image.
  3. Swipe a card to the side closes it with an undo toast for 5 seconds.
  4. The switcher opens with the active card focused and is a modal dialog with focus trap.
  5. Closing all returns to the home page and says so in one line.
  6. At most 10 mobile tabs are kept, with the same eviction rule as desktop.
  7. A card with an unsynced change shows a dot.
  8. Reduced motion replaces the card transition with a fade.
- **Data:** uses `workspace_tabs` with device class mobile.
- **API and events:** same as tabs.
- **UI:** a count button, a card grid, an undo toast.
- **Repo placement:** `apps/web/src/components/tabs/MobileSwitcher.tsx` (new).
- **Dependencies:** PGS-280.
- **Acceptance:**
  - [ ] The badge caps at 99.
  - [ ] Swipe close is undoable.
  - [ ] Focus is trapped in the dialog.
- **Test plan:** card close test; focus trap test; badge cap test.
- **Sources:** `../research/obsidian-inventory-11-editing-syntax.md` (behavior only); our limits.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Swipe direction to close mirrors in RTL and the undo toast sits at the inline start.
