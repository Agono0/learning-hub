# 04.101 State and error detail for the help overlay, navigation shortcuts, platform differences and shortcut accessibility

Per state and per error detail that deepens PGS-302, PGS-303, PGS-304 and PGS-305. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/gap7-pkm-accessibility-offline-performance.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-302 to 305 give the main rules; overlay ordering, panel toggles, layout key codes and screen reader mode are not written out.

### PGS-1150 [ ] Help overlay opening and ordering

- **Parent / sub-features:** deepens PGS-302. Children .1 rules, .2 states, .3 errors.
- **What it does:** The overlay opens from its shortcut and from the help menu, per PGS-302 rule 1.
- **Rules and edge cases:**
  1. The overlay opens from its shortcut and from the help menu, per PGS-302 rule 1.
  2. Entries in the current scope are listed first, then global, per rule 2.
  3. A person's rebinds replace the default chord in the list, per rule 2.
  4. The search box is focused on open and filters by label and chord, per rule 3.
  5. An empty search result shows a no match line with the typed text.
  6. Pressing the shortcut again while open closes the overlay.
  7. Opening the overlay from a dialog lists the dialog scope first.
  8. The list is read from the registry at open time, per rule 8.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-302
- **Acceptance:**
  - [ ] Scope order is correct.
  - [ ] Rebinds show.
  - [ ] Search is focused.
- **Test plan:** overlay tests per scope.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1151 [ ] Help overlay unbound, print and touch

- **Parent / sub-features:** deepens PGS-302. Children .1 rules, .2 states, .3 errors.
- **What it does:** An unbound action shows an empty chip with a bind action, per PGS-302 rule 4.
- **Rules and edge cases:**
  1. An unbound action shows an empty chip with a bind action, per PGS-302 rule 4.
  2. The bind action opens the rebind recorder of PGS-301 for that action.
  3. Print makes a plain two column list, per rule 5.
  4. The print list omits the search box and close button.
  5. The overlay is a dialog with a focus trap and Escape returns focus, per rule 6.
  6. On touch devices without a keyboard the menu entry is hidden, per rule 7.
  7. A touch device that gains a hardware keyboard shows the entry on the next menu open.
  8. A registry entry missing a label key is skipped and logged in tests.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-302
- **Acceptance:**
  - [ ] Unbound chip binds.
  - [ ] Print list plain.
  - [ ] Touch hides entry.
- **Test plan:** overlay print and touch tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1152 [ ] Navigation chords and history

- **Parent / sub-features:** deepens PGS-303. Children .1 rules, .2 states, .3 errors.
- **What it does:** Quick switch, palette, search and home each have one default chord, per PGS-303 rule 1.
- **Rules and edge cases:**
  1. Quick switch, palette, search and home each have one default chord, per PGS-303 rule 1.
  2. Back and forward chords match the platform browser ones, per rule 2.
  3. A chord that would clash with the browser in a web build uses the listed alternative.
  4. Back with no history does nothing and announces nothing.
  5. Forward with no forward entry does nothing.
  6. The daily page chord opens or creates today's page per PGS-131, per rule 5.
  7. The new page chord opens the picker at the new page entry point, per rule 6.
  8. None of these chords is a single printable key, per rule 8.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-303
- **Acceptance:**
  - [ ] No browser clash.
  - [ ] Daily chord creates.
  - [ ] No single key.
- **Test plan:** navigation chord tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1153 [ ] Panel toggles and focus chords

- **Parent / sub-features:** deepens PGS-303. Children .1 rules, .2 states, .3 errors.
- **What it does:** Toggle sidebar and toggle right panel each have a chord, per PGS-303 rule 3.
- **Rules and edge cases:**
  1. Toggle sidebar and toggle right panel each have a chord, per PGS-303 rule 3.
  2. The new state is announced as open or closed.
  3. Focus sidebar, focus title and focus editor each move focus and announce the target, per rule 4.
  4. Focus sidebar while the sidebar is collapsed opens it first.
  5. Focus right panel with no panel open opens the last used panel.
  6. All navigation chords work inside the editor except listed conflicts, per rule 7.
  7. An editor scope conflict is listed in the registry notes with the reason.
  8. A rebind of one of these chords follows PGS-301.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-303
- **Acceptance:**
  - [ ] Toggle announces.
  - [ ] Collapsed sidebar opens.
  - [ ] Conflicts listed.
- **Test plan:** toggle and focus tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1154 [ ] Modifiers and reserved chords

- **Parent / sub-features:** deepens PGS-304. Children .1 rules, .2 states, .3 errors.
- **What it does:** The primary modifier is Command on macOS and Control elsewhere, per PGS-304 rule 1.
- **Rules and edge cases:**
  1. The primary modifier is Command on macOS and Control elsewhere, per PGS-304 rule 1.
  2. Docs show the platform symbol for each chord.
  3. A chord reserved by the OS has a listed alternative default for that platform, per rule 2.
  4. Function row chords are never a default, per rule 4.
  5. Alt chords are avoided where Alt types a character, per rule 5.
  6. The registry notes list those layouts.
  7. A missing platform default fails the coverage test, per rule 8.
  8. The test prints each missing id and platform pair.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-304
- **Acceptance:**
  - [ ] Modifier by platform.
  - [ ] Reserved has alternative.
  - [ ] Coverage test fails on gaps.
- **Test plan:** platform coverage test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1155 [ ] Layouts, tablets and override

- **Parent / sub-features:** deepens PGS-304. Children .1 rules, .2 states, .3 errors.
- **What it does:** A non US layout uses the key code of the position for punctuation chords, per PGS-304 rule 6.
- **Rules and edge cases:**
  1. A non US layout uses the key code of the position for punctuation chords, per PGS-304 rule 6.
  2. The printed label comes from the active layout.
  3. On a tablet with an external keyboard the same chords work, per rule 3.
  4. The on screen keyboard hides when a hardware key is pressed.
  5. The platform detection can be overridden in settings, per rule 7.
  6. The override is stored per device and not synced.
  7. An override to a platform the device cannot send is allowed and shows a note.
  8. Clearing the override returns to detection.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-304
- **Acceptance:**
  - [ ] Key code on layouts.
  - [ ] Override per device.
  - [ ] Keyboard hides.
- **Test plan:** layout and override tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1156 [ ] Single key shortcuts and screen readers

- **Parent / sub-features:** deepens PGS-305. Children .1 rules, .2 states, .3 errors.
- **What it does:** A setting named Single key shortcuts turns single key chords off or lets them be remapped, per PGS-305 rule 1.
- **Rules and edge cases:**
  1. A setting named Single key shortcuts turns single key chords off or lets them be remapped, per PGS-305 rule 1.
  2. They are off in text fields and active only with a block selection or list focus, per rule 2.
  3. A screen reader mode disables chords that clash with reader keys, per rule 3.
  4. The clashing list lives in the registry.
  5. Turning the mode on takes effect without a reload.
  6. The mode is stored per person.
  7. A chord disabled by the mode still shows in help with a disabled note.
  8. Turning single keys off removes them from the help list active column.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-305
- **Acceptance:**
  - [ ] Setting works.
  - [ ] Reader mode disables clashes.
  - [ ] Help notes disabled.
- **Test plan:** single key and reader tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1157 [ ] Menu paths, IME and announcements

- **Parent / sub-features:** deepens PGS-305. Children .1 rules, .2 states, .3 errors.
- **What it does:** Every shortcut has a menu path, per PGS-305 rule 4.
- **Rules and edge cases:**
  1. Every shortcut has a menu path, per PGS-305 rule 4.
  2. A registry entry with no menu path fails a test.
  3. Shortcuts never fire during IME composition, per rule 5.
  4. Chords read keydown modifier state, so sticky keys and slow keys work, per rule 6.
  5. The help overlay announces chords in words, such as Control plus K, per rule 7.
  6. Arabic labels read the chord words in Arabic and keep the key letter as printed.
  7. A dialog opened by a chord takes focus and returns it on close, per rule 8.
  8. Focus return goes to the opener or the page title if the opener is gone.
- **Data:** none new.
- **API and events:** none; client.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (existing).
- **Dependencies:** PGS-305
- **Acceptance:**
  - [ ] Menu path exists.
  - [ ] IME blocks chords.
  - [ ] Focus returns.
- **Test plan:** IME and announcement tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); `../research/gap7-pkm-accessibility-offline-performance.md`; our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
