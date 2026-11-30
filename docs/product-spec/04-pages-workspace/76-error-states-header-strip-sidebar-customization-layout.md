# 04.76 Error and state detail for the header property strip, sidebar customization and sidebar layout

Per state and per error detail that deepens PGS-142, PGS-145 and PGS-146. Where this file and a parent differ, this file governs and the parent is the summary.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-142, 145 and 146 give the main rules; narrow viewport, unknown key and override states are not written out.

### PGS-900 [ ] Header strip rules

- **Parent / sub-features:** deepens PGS-142. Children .1 rules, .2 states, .3 errors.
- **What it does:** The strip shows at most five properties and the overflow control reports the hidden count, per PGS-142 rule 1.
- **Rules and edge cases:**
  1. The strip shows at most five properties and the overflow control reports the hidden count, per PGS-142 rule 1.
  2. A hidden property stays searchable and filterable and the tooltip says hiding is display only, per rule 2.
  3. An invalid value shows with its warning marker in the strip, per rule 5.
  4. A page with no properties shows no strip and no placeholder row, per rule 6.
  5. The order in the strip follows the property order of the page.
  6. In place edit follows the PGS-141 save states.
  7. A sixth property is placed behind show all.
  8. The count control is a button with the hidden count in its name.
- **Data:** none new.
- **API and events:** page payload.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/components/pages/HeaderStrip.tsx` (new).
- **Dependencies:** PGS-142
- **Acceptance:**
  - [ ] Five shown at most.
  - [ ] No strip when empty.
  - [ ] Invalid marked.
- **Test plan:** strip tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-901 [ ] Strip visibility sources

- **Parent / sub-features:** deepens PGS-142. Children .1 rules, .2 states, .3 errors.
- **What it does:** Template visibility applies at creation and stops after the user edits visibility, and the page records which rule won, per PGS-142 rule 3.
- **Rules and edge cases:**
  1. Template visibility applies at creation and stops after the user edits visibility, and the page records which rule won, per PGS-142 rule 3.
  2. On a narrow viewport the strip collapses to a count control and never scrolls horizontally, per rule 4.
  3. Visibility rows store source as user or template.
  4. Resetting visibility to the template removes user rows and restores template rules.
  5. A property deleted from the template leaves the page rows untouched.
  6. A hidden required property still shows a warning in the header when empty.
  7. Visibility edits are one undo entry.
  8. The table is a new migration, number assigned at implementation if not yet created.
- **Data:** none new.
- **API and events:** page payload and visibility endpoint.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/pages/property-visibility.ts` (new).
- **Dependencies:** PGS-142
- **Acceptance:**
  - [ ] User edit beats template.
  - [ ] Narrow collapses.
  - [ ] Reset restores template.
- **Test plan:** visibility tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-902 [ ] Sidebar order rules

- **Parent / sub-features:** deepens PGS-145. Children .1 rules, .2 states, .3 errors.
- **What it does:** Order is a list of section keys and an unknown key is ignored and kept in storage, per PGS-145 rule 1.
- **Rules and edge cases:**
  1. Order is a list of section keys and an unknown key is ignored and kept in storage, per PGS-145 rule 1.
  2. A drag ending outside the sidebar cancels and restores the order, per rule 4.
  3. Keyboard reorder works on the focused handle with arrow keys and each move is announced, per rule 5.
  4. The settings section cannot be hidden and shows no hide control, per rule 3.
  5. A section added by a later release appears at its default position.
  6. A stored order missing a known section appends it at the default position.
  7. Duplicate keys in storage keep the first.
  8. Reorder is one write.
- **Data:** none new.
- **API and events:** settings store.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/sidebar-order.ts` (new).
- **Dependencies:** PGS-145
- **Acceptance:**
  - [ ] Unknown key kept.
  - [ ] Outside drag cancels.
  - [ ] Settings cannot hide.
- **Test plan:** order tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-903 [ ] Sidebar hide, reset and sync

- **Parent / sub-features:** deepens PGS-145. Children .1 rules, .2 states, .3 errors.
- **What it does:** Hiding a section holding the current page keeps the page open and shows a one time notice with undo, per PGS-145 rule 2.
- **Rules and edge cases:**
  1. Hiding a section holding the current page keeps the page open and shows a one time notice with undo, per PGS-145 rule 2.
  2. Reset restores default order and visibility as one undo step and never touches collapsed state, per rule 6.
  3. Offline changes apply locally and reconcile last write wins per key with the server value shown after sync, per rule 7.
  4. Hidden sections stay reachable through the palette and a hidden sections list.
  5. The hidden list shows each hidden section with a show action.
  6. A sync conflict names the key that changed.
  7. The notice is shown once per hide.
  8. Order and visibility sync through the settings store.
- **Data:** none new.
- **API and events:** settings store.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/sidebar-visibility.ts` (new).
- **Dependencies:** PGS-145
- **Acceptance:**
  - [ ] Hide keeps page open.
  - [ ] Reset leaves collapse.
  - [ ] Per key last write wins.
- **Test plan:** sync tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-904 [ ] Width and density rules

- **Parent / sub-features:** deepens PGS-146. Children .1 rules, .2 states, .3 errors.
- **What it does:** Width presets are compact, standard and wide and are stored per device and not synced, per PGS-146 rule 1.
- **Rules and edge cases:**
  1. Width presets are compact, standard and wide and are stored per device and not synced, per PGS-146 rule 1.
  2. A width change reflows content without reload and keeps editor scroll, per rule 2.
  3. Compact density reduces row height and hides descriptions and never a section label, per rule 4.
  4. A narrow window forces compact width and the control says so, per rule 5.
  5. A width set while narrow applies on widening and the control notes the override, per rule 6.
  6. Preset pixel values are labeled proposals of 220, 280 and 360.
  7. Density is also per device.
  8. A corrupt stored value falls back to standard.
- **Data:** none new.
- **API and events:** none; local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/sidebar-layout.ts` (new).
- **Dependencies:** PGS-146
- **Acceptance:**
  - [ ] Scroll kept on reflow.
  - [ ] Section label never hidden.
  - [ ] Override noted.
- **Test plan:** width tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-905 [ ] Per device layout memory

- **Parent / sub-features:** deepens PGS-146. Children .1 rules, .2 states, .3 errors.
- **What it does:** The tablet rail and desktop sidebar keep separate collapse keys and a test asserts they never write to each other, per PGS-146 rule 3.
- **Rules and edge cases:**
  1. The tablet rail and desktop sidebar keep separate collapse keys and a test asserts they never write to each other, per PGS-146 rule 3.
  2. Resetting layout resets width and density for the current device only and the confirmation names the device, per rule 7.
  3. The phone drawer keeps its own layout key.
  4. A device name defaults to the platform and browser and is editable.
  5. Layout keys are namespaced per workspace.
  6. Clearing browser storage restores defaults without error.
  7. A reset is one undo step on that device.
  8. Layout data is never sent to the server.
- **Data:** none new.
- **API and events:** none; local storage.
- **UI:** as described in the rules above.
- **Repo placement:** `apps/web/src/lib/layout-keys.ts` (new).
- **Dependencies:** PGS-146
- **Acceptance:**
  - [ ] Keys never cross.
  - [ ] Reset names device.
  - [ ] No server upload.
- **Test plan:** memory tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
