# 16.38 Navigation chrome and home

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the sidebar, home, toolbars, tabs, search placement, context menus and notices. Core mobile is 16.2.

### SDB-001 Sidebar and primary navigation

- **Parent / sub-features:** SDB-000 navigation chrome. Children SDB-002 to SDB-008.
- **What it does:** The primary navigation is a sidebar on wide screens and a bottom bar on compact, with the same destinations.
- **Rules and edge cases:**
  1. Destinations: Home, Capture, Read, Review, Settings (proposal).
  2. Current destination is marked by text and shape.
  3. Order is the same in both layouts.
  4. Collapse keeps icons with labels on hover and focus.
  5. Keyboard reaches it with a skip link.
  6. Badge counts have text.
- **Data:** none.
- **API and events:** none.
- **UI:** a sidebar and bar.
- **Repo placement:** `packages/core/src/nav/primary.ts` (new), tests `packages/core/tests/primary.test.ts` (new)
- **Dependencies:** TBF-001, SWC-001
- **Acceptance:**
  - [ ] Same destinations.
  - [ ] Current marked.
  - [ ] Skip link.
  - [ ] Badges with text.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the sidebar sits on the right in RTL and the bar order mirrors.

### SDB-002 Home screen content

- **Parent / sub-features:** SDB-001.
- **What it does:** Home shows continue reading, due reviews and unfiled captures, each hidden when empty.
- **Rules and edge cases:**
  1. Three cards at most.
  2. Each card has one action.
  3. Order is fixed.
  4. Empty cards vanish.
  5. All empty shows a calm welcome with capture button.
  6. Cards are headings for readers.
- **Data:** derived.
- **API and events:** none.
- **UI:** a home page.
- **Repo placement:** `packages/core/src/nav/home.ts` (new), tests `packages/core/tests/home.test.ts` (new)
- **Dependencies:** PRG-001, RLS-004
- **Acceptance:**
  - [ ] Three cards.
  - [ ] Empty hide.
  - [ ] One action each.
  - [ ] Headings.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SDB-003 Toolbar customization

- **Parent / sub-features:** SDB-001.
- **What it does:** Reading and ink toolbars can be rearranged and trimmed.
- **Rules and edge cases:**
  1. Reorder by keyboard.
  2. Reset to default.
  3. Hidden tools stay in a menu.
  4. Per surface settings.
  5. Settings sync as account prefs.
  6. Toolbar overflow follows width classes.
- **Data:** `prefs.toolbar`.
- **API and events:** none.
- **UI:** an edit mode.
- **Repo placement:** `packages/core/src/nav/toolbar.ts` (new), tests `packages/core/tests/toolbar.test.ts` (new)
- **Dependencies:** TBF-001, SWC-005
- **Acceptance:**
  - [ ] Reorder.
  - [ ] Reset.
  - [ ] Overflow.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SDB-004 Tabs and multi document

- **Parent / sub-features:** SDB-001.
- **What it does:** Several documents open in tabs on desktop and a switcher on mobile.
- **Rules and edge cases:**
  1. Tabs reorder.
  2. Close with middle click and key.
  3. Restore closed tab.
  4. Tab count caps at 20 with a message (proposal).
  5. State per tab is kept.
  6. Tabs are listed for screen readers.
- **Data:** session state.
- **API and events:** none.
- **UI:** a tab strip.
- **Repo placement:** `packages/core/src/nav/tabs.ts` (new), tests `packages/core/tests/tabs.test.ts` (new)
- **Dependencies:** WNM-002
- **Acceptance:**
  - [ ] Reorder.
  - [ ] Restore closed.
  - [ ] Cap message.
  - [ ] Listed for readers.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** tab strip direction mirrors.

### SDB-005 Search placement and scope

- **Parent / sub-features:** SDB-001.
- **What it does:** A search entry sits in the same place everywhere and shows its scope.
- **Rules and edge cases:**
  1. Scope label visible.
  2. Shortcut Ctrl F inside documents, Ctrl K for global.
  3. Recent searches below the field.
  4. Empty state suggests filters.
  5. Escape clears.
  6. Results keep scroll on back.
- **Data:** none.
- **API and events:** none.
- **UI:** a search field.
- **Repo placement:** `packages/core/src/nav/search-place.ts` (new), tests `packages/core/tests/search-place.test.ts` (new)
- **Dependencies:** QRY-006, PAL-001
- **Acceptance:**
  - [ ] Same place.
  - [ ] Scope visible.
  - [ ] Shortcuts.
  - [ ] Scroll kept.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SDB-006 Context menus

- **Parent / sub-features:** SDB-001.
- **What it does:** Right click and long press menus share one item set and order.
- **Rules and edge cases:**
  1. Items come from the command registry.
  2. Destructive items last and separated.
  3. Disabled items remain with reasons.
  4. Menus reachable by keyboard.
  5. Menu depth max 2.
  6. Names match the palette.
- **Data:** registry.
- **API and events:** none.
- **UI:** menus.
- **Repo placement:** `packages/core/src/nav/context-menus.ts` (new), tests `packages/core/tests/context-menus.test.ts` (new)
- **Dependencies:** PAL-001
- **Acceptance:**
  - [ ] One item set.
  - [ ] Destructive last.
  - [ ] Depth 2.
  - [ ] Names match.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SDB-007 Notices and announcements area

- **Parent / sub-features:** SDB-001.
- **What it does:** A single area shows system notices such as maintenance, with dismiss and history.
- **Rules and edge cases:**
  1. Notices are plain text.
  2. Each has a date and an end date.
  3. Dismissed notices go to history.
  4. Critical notices are not dismissable until read.
  5. No promotions.
  6. Fetch is optional and works offline with the last copy.
- **Data:** notice rows.
- **API and events:** `GET /api/notices`.
- **UI:** a notices panel.
- **Repo placement:** `packages/core/src/nav/notices.ts` (new), tests `packages/core/tests/notices.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Plain text.
  - [ ] History.
  - [ ] No promotions.
  - [ ] Offline copy.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SDB-008 Navigation evidence table

- **Parent / sub-features:** SDB-001.
- **What it does:** A table lists navigation features with states and test method.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Methods named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/nav/evidence.ts` (new), tests `packages/core/tests/evidence.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Methods.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
