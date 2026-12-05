# 04.16 Favorites, recents and pins

**Status:** reachable - `apps/web/src/components/AppShell.tsx` exists and the import graph reaches it; `packages/core/tests/switch-rank.test.ts` imports it; not driven in a browser.

Short lists that bring a person back to pages: favorites, recents, pinned pages in a space, and the quick switch list. PGS-085 owns the navigation model and PGS-087 history; this file owns the list rules, limits, ordering and cleanup.

Research: `../research/notion-inventory-02-blocks.md` (sidebar sections), `../research/obsidian-inventory-17-mobile.md` (recent files), `../research/capacities-inventory-01-core-model.md` (pinned objects). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `apps/web/src/components/AppShell.tsx` keeps sidebar open state and rail width in browser storage keys. It has no favorites, recents or pins section.
- There is no table for favorites and no record of recently opened pages.

### PGS-270 [ ] Favorites list

- **Parent / sub-features:** parent PGS-085. Children .1 add and remove, .2 order, .3 limit.
- **What it does:** A person can mark pages as favorites and see them in a fixed sidebar section above the page tree.
- **Rules and edge cases:**
  1. A favorite is per person and per workspace and never visible to others.
  2. The list holds at most 50 favorites; the 51st add is refused with a sentence naming the limit and a link to manage favorites.
  3. New favorites go to the end, and drag reorder stores a numeric position with gaps of 1024 so a reorder touches one row.
  4. A favorite shows the page icon and title, and a renamed page updates the favorite without a write to the favorite row.
  5. A favorite of a trashed page is hidden and returns if the page is restored within the trash window.
  6. A favorite of a page the person loses access to is removed on the next list load and a count of removed items is shown once.
  7. The add action is in the page menu, the sidebar row menu and the palette, and all three use the same endpoint.
  8. The section can be collapsed, and the collapsed state is stored per person.
- **Data:** `favorites(user_id, workspace_id, page_id, position, created_at)` with a unique key on user, workspace and page. New migration, number assigned at implementation.
- **API and events:** `POST /api/favorites`, `DELETE /api/favorites/[pageId]`, `PATCH /api/favorites/order`; emits `favorite.added`.
- **UI:** a sidebar section, a star toggle in the page header, a drag handle on rows.
- **Repo placement:** `apps/web/src/components/sidebar/Favorites.tsx` (new), `apps/web/app/api/favorites/route.ts` (new).
- **Dependencies:** PGS-085, PGS-050.
- **Acceptance:**
  - [ ] The 51st favorite is refused.
  - [ ] A reorder writes one row.
  - [ ] A trashed page's favorite returns on restore.
- **Test plan:** limit test; position gap test; permission removal test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The star icon and drag handles sit on the leading side and mirror in RTL; the limit sentence is translated.

### PGS-271 [ ] Recent pages list

- **Parent / sub-features:** parent PGS-087. Children .1 what counts as open, .2 size, .3 clear.
- **What it does:** A recents list shows pages the person opened, newest first, with rules for what counts as an open.
- **Rules and edge cases:**
  1. A page counts as opened after it has been in view for 3 seconds, so a fast pass through a list does not fill recents.
  2. The list keeps 30 entries per person per workspace and a reopened page moves to the top without a duplicate.
  3. Edits do not add a page to recents; only opens do, so a bulk edit by script cannot flood the list.
  4. A page the person cannot read any more is dropped when the list loads.
  5. A person can remove one entry or clear all, and clear is one action with an undo toast for 10 seconds.
  6. Recents are stored on the server so they follow the person across devices, and a local copy covers offline use.
  7. Opening a page from a shared link counts, and the entry shows a shared badge when the person has no workspace access.
  8. An incognito or private session setting turns recents off for that session and says so in the list header.
- **Data:** `recent_pages(user_id, workspace_id, page_id, opened_at)` with the newest 30 kept by a trim on write. New migration, number assigned at implementation.
- **API and events:** `POST /api/recents` with `{pageId}`; `GET /api/recents`; `DELETE /api/recents`; emits `page.opened`.
- **UI:** a recents section in the sidebar and in the palette empty state, a clear action, a shared badge.
- **Repo placement:** `apps/web/src/components/sidebar/Recents.tsx` (new), `packages/core/src/pages/recents.ts` (new).
- **Dependencies:** PGS-085, PGS-087.
- **Acceptance:**
  - [ ] A page open under 3 seconds is not recorded.
  - [ ] The list never exceeds 30.
  - [ ] Clear is undoable for 10 seconds.
- **Test plan:** dwell timer test with a fake clock; trim test; undo test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Relative times use the locale; list order is newest first regardless of direction.

### PGS-272 [ ] Pinned pages in a space

- **Parent / sub-features:** parent PGS-085. Children .1 pin, .2 order, .3 who can pin.
- **What it does:** A space can pin a few pages at the top of its tree for everyone who enters it.
- **Rules and edge cases:**
  1. A space holds at most 10 pinned pages, and the 11th is refused with the limit stated.
  2. Only people with manage rights on the space can pin or unpin; others see the pins read only.
  3. A pinned page shows a pin glyph and still sits in its place in the tree, so pinning never moves a page.
  4. Pins are ordered by an explicit position, set by drag among pins only.
  5. A pinned page that is moved to another space is unpinned from the first, with a note in the space activity.
  6. A pinned page that becomes private to its author is hidden from pins for others and kept as a pin for the author.
  7. Pins appear in the sidebar section for the space and in the space home page.
  8. An unpin is logged with actor and time.
- **Data:** `space_pins(space_id, page_id, position, pinned_by, pinned_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/spaces/[id]/pins`, `DELETE /api/spaces/[id]/pins/[pageId]`; emits `space.pin.changed`.
- **UI:** a pin glyph on rows, a pins section, a pin action in the row menu for managers.
- **Repo placement:** `apps/web/src/components/sidebar/SpacePins.tsx` (new).
- **Dependencies:** PGS-050, PGS-270.
- **Acceptance:**
  - [ ] The 11th pin is refused.
  - [ ] Moving a page out of a space unpins it.
  - [ ] A viewer cannot pin.
- **Test plan:** limit test; permission test; move test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The pin glyph sits at the leading edge and mirrors; pins list order is unchanged by direction.

### PGS-273 [ ] Section order and visibility in the sidebar

- **Parent / sub-features:** parent PGS-085. Children .1 order, .2 hide, .3 reset.
- **What it does:** A person can reorder or hide sidebar sections such as favorites, recents, spaces and trash.
- **Rules and edge cases:**
  1. The default order is favorites, recents, pinned, spaces, templates, trash, and the trash section cannot be hidden.
  2. Hiding a section stores a flag and never deletes its data.
  3. Reorder is by drag with a keyboard alternative using move up and move down actions in the section menu.
  4. A reset action restores the default order and visibility and confirms with one sentence.
  5. An empty section is shown with a one line hint the first week and then hidden automatically unless the person pinned it open.
  6. Section settings are per person per device class (desktop or mobile), because the rail is narrow on mobile.
  7. A new section added in a later release appears at its default place and is announced once.
  8. Section state is part of the synced settings so it follows the person across devices of the same class.
- **Data:** `sidebar_sections(user_id, device_class, section_key, position, hidden)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/sidebar/sections`; emits `sidebar.sections.changed`.
- **UI:** a section menu with move and hide, a reset action in settings.
- **Repo placement:** `apps/web/src/components/sidebar/SectionSettings.tsx` (new).
- **Dependencies:** PGS-270, PGS-271, PGS-272.
- **Acceptance:**
  - [ ] Trash cannot be hidden.
  - [ ] Keyboard move works.
  - [ ] A new section appears once with an announcement.
- **Test plan:** order persistence test; keyboard test; new section test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Section order is top to bottom in both directions; drag handles mirror.

### PGS-274 [ ] Quick switch list

- **Parent / sub-features:** parent PGS-087. Children .1 sources, .2 ranking, .3 limit.
- **What it does:** The quick switch shows a short ranked list built from recents, favorites and open tabs before the person types.
- **Rules and edge cases:**
  1. With an empty query the list shows up to 8 entries: open tabs first, then favorites, then recents, with duplicates removed in that order.
  2. A typed query ranks prefix matches over substring matches and boosts a page that is a favorite or an open tab by a fixed amount.
  3. Ranking is deterministic: ties break by most recent open time, then by title in code point order.
  4. The list shows the page path as a short breadcrumb of at most 2 parent titles with an ellipsis.
  5. The switch never lists pages the person cannot read, and a page with a lock still lists.
  6. Enter opens in the current tab, a modified Enter opens in a new tab, and Escape closes and returns focus.
  7. The list renders from a local index within 100 ms, and the server result merges in without reordering the first row.
  8. A page opened from the switch counts toward recents under the 3 second rule.
- **Data:** none new; reads local index of titles.
- **API and events:** `GET /api/pages/switch?q=`; emits `switch.used`.
- **UI:** a palette-like overlay with breadcrumbs and badges.
- **Repo placement:** `apps/web/src/components/switch/QuickSwitch.tsx` (new), `packages/core/src/pages/switch-rank.ts` (new).
- **Dependencies:** PGS-270, PGS-271, PGS-040.
- **Acceptance:**
  - [ ] Duplicates are removed in the stated order.
  - [ ] Server results never reorder the first row.
  - [ ] Ties break deterministically.
- **Test plan:** rank table test; tie test; merge test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Matching folds Arabic letter forms; breadcrumb separators mirror.

### PGS-275 [ ] Bookmarks inside a page

- **Parent / sub-features:** parent PGS-085. Children .1 create, .2 jump, .3 remove.
- **What it does:** A person can bookmark a block in a long page and jump back to it later without changing the page for others.
- **Rules and edge cases:**
  1. A bookmark is private to the person and stores the page id, the block id and a short label copied from the block text.
  2. A page holds at most 20 bookmarks per person, and the 21st is refused with the limit stated.
  3. A bookmark whose block is deleted is shown as lost with the old label, and a jump goes to the page top with a notice.
  4. Jump scrolls the block into view and flashes a highlight for 1.5 seconds, and respects the reduced motion setting by skipping the flash animation.
  5. Bookmarks list in the page menu in creation order and in the palette under the page title.
  6. A bookmark label can be edited and has a limit of 80 characters.
  7. Exporting a page never includes private bookmarks.
  8. Copying a block to another page does not copy bookmarks.
- **Data:** `bookmarks(user_id, page_id, block_id, label, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/bookmarks`, `DELETE /api/bookmarks/[id]`; emits `bookmark.created`.
- **UI:** a bookmark action in the block menu, a list in the page menu, a lost badge.
- **Repo placement:** `apps/web/src/components/pages/Bookmarks.tsx` (new).
- **Dependencies:** PGS-011, PGS-052.
- **Acceptance:**
  - [ ] The 21st bookmark is refused.
  - [ ] A lost block shows the old label.
  - [ ] Reduced motion skips the flash.
- **Test plan:** limit test; lost block test; motion preference test.
- **Sources:** `../research/capacities-inventory-01-core-model.md` (behavior only); our limits and ordering.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The flash highlight spans the block in its direction; labels isolate bidi text.
