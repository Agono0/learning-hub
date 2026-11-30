# 17.30 Inbox home and item views

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the inbox layout, views, composer shortcuts, refresh, empty state, item detail and keyboard use. Core capture is 17.1 to 17.16.

### HMS-001 Inbox home layout

- **Parent / sub-features:** HMS-000 capture home. Children HMS-002 to HMS-008.
- **What it does:** The capture home shows the inbox as a list with a composer on top and filters beside.
- **Rules and edge cases:**
  1. Composer is a single line that expands.
  2. Newest first by default.
  3. Filter chips under the composer.
  4. Items show title, source and age.
  5. Swipe or key actions file, pin, archive.
  6. The list virtualizes beyond 200 rows.
- **Data:** none.
- **API and events:** none.
- **UI:** an inbox page.
- **Repo placement:** `packages/core/src/capture/home.ts` (new), tests `packages/core/tests/home.test.ts` (new)
- **Dependencies:** MSC-003, QRY-003
- **Acceptance:**
  - [ ] Composer on top.
  - [ ] Chips.
  - [ ] Actions by swipe and key.
  - [ ] Virtualized.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-002 Card and list views

- **Parent / sub-features:** HMS-001.
- **What it does:** Users switch between a compact list and a card view with previews.
- **Rules and edge cases:**
  1. Cards show a text preview and thumbnail.
  2. List is the default.
  3. Choice is per device.
  4. Density option: comfortable or compact.
  5. Keyboard moves by item.
  6. Previews hide locked items.
- **Data:** prefs.
- **API and events:** none.
- **UI:** a view toggle.
- **Repo placement:** `packages/core/src/capture/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** HMS-001, LKS-003
- **Acceptance:**
  - [ ] Two views.
  - [ ] Density option.
  - [ ] Locked hidden.
  - [ ] Per device.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-003 Capture composer shortcuts

- **Parent / sub-features:** HMS-001.
- **What it does:** Typing shortcuts add tags, set a course and pin from the composer.
- **Rules and edge cases:**
  1. Hash adds a tag.
  2. At sign sets a course.
  3. Exclamation pins (proposal).
  4. Shortcuts shown in a hint.
  5. Can be turned off.
  6. Works with Arabic text.
- **Data:** none.
- **API and events:** none.
- **UI:** hints.
- **Repo placement:** `packages/core/src/capture/composer.ts` (new), tests `packages/core/tests/composer.test.ts` (new)
- **Dependencies:** HMS-001
- **Acceptance:**
  - [ ] Three shortcuts.
  - [ ] Hint.
  - [ ] Off option.
  - [ ] Arabic works.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** shortcut symbols work in RTL text and are tested.

### HMS-004 Pull to refresh and sync cues

- **Parent / sub-features:** HMS-001.
- **What it does:** A refresh action pulls changes and shows result text.
- **Rules and edge cases:**
  1. Pull and button both exist.
  2. Result says updated or nothing new.
  3. Failure says what failed.
  4. Offline says offline.
  5. Reduced motion shows static cue.
  6. Not required for sync.
- **Data:** none.
- **API and events:** none.
- **UI:** a refresh control.
- **Repo placement:** `packages/core/src/capture/refresh.ts` (new), tests `packages/core/tests/refresh.test.ts` (new)
- **Dependencies:** ONM-001
- **Acceptance:**
  - [ ] Pull and button.
  - [ ] Result text.
  - [ ] Offline text.
  - [ ] Reduced motion.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-005 Empty inbox state

- **Parent / sub-features:** HMS-001.
- **What it does:** An empty inbox says so and lists capture routes.
- **Rules and edge cases:**
  1. Lists routes the user has enabled.
  2. Links to help.
  3. No guilt text.
  4. Shows once a day max on celebrate; default none.
  5. Accessible.
  6. Translated.
- **Data:** none.
- **API and events:** none.
- **UI:** an empty state.
- **Repo placement:** `packages/core/src/capture/empty.ts` (new), tests `packages/core/tests/empty.test.ts` (new)
- **Dependencies:** CHR-002
- **Acceptance:**
  - [ ] Routes listed.
  - [ ] No guilt.
  - [ ] Accessible.
  - [ ] Translated.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-006 Item detail view

- **Parent / sub-features:** HMS-001.
- **What it does:** An item page shows content, source, tags, links and history in tabs or sections.
- **Rules and edge cases:**
  1. Sections: content, source, links, history.
  2. Edit in place.
  3. Back keeps scroll.
  4. Delete to trash.
  5. Share per CLN-001.
  6. Print per SYS-007.
- **Data:** none.
- **API and events:** none.
- **UI:** a detail page.
- **Repo placement:** `packages/core/src/capture/detail.ts` (new), tests `packages/core/tests/detail.test.ts` (new)
- **Dependencies:** CLN-001, SYS-007
- **Acceptance:**
  - [ ] Four sections.
  - [ ] Edit in place.
  - [ ] Back keeps scroll.
  - [ ] Trash.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-007 Keyboard navigation in the inbox

- **Parent / sub-features:** HMS-001.
- **What it does:** J and K move, Enter opens, E archives, with the shortcuts in the help overlay.
- **Rules and edge cases:**
  1. Keys from the registry.
  2. No conflict with typing in the composer.
  3. Focus ring follows.
  4. Multi select with Shift.
  5. Help overlay lists them.
  6. Off option for screen reader users with their own keys.
- **Data:** registry.
- **API and events:** none.
- **UI:** a shortcut set.
- **Repo placement:** `packages/core/src/capture/inbox-keys.ts` (new), tests `packages/core/tests/inbox-keys.test.ts` (new)
- **Dependencies:** PSG-001, PAL-006
- **Acceptance:**
  - [ ] Keys work.
  - [ ] No composer conflict.
  - [ ] Multi select.
  - [ ] Off option.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HMS-008 Home evidence table

- **Parent / sub-features:** HMS-001.
- **What it does:** A table lists home features with state and test method.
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
- **Repo placement:** `packages/core/src/capture/home-evidence.ts` (new), tests `packages/core/tests/home-evidence.test.ts` (new)
- **Dependencies:** HMS-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Methods.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
