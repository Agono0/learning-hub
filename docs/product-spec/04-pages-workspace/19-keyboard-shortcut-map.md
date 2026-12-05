# 04.19 Keyboard shortcut map for pages and workspace

One map of page and workspace shortcuts: the registry, conflicts, rebinding, platform differences, and discoverability. Editor block shortcuts live in lane 02; this file owns the registry shape and the page, navigation and workspace shortcuts.

Research: `../research/obsidian-inventory-03-plugins.md` (hotkey model), `../research/obsidian-inventory-17-mobile.md` (external keyboard on tablet), `../research/appflowy-inventory-11-settings.md` (shortcut settings). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No shortcut registry exists. Shortcuts are bound inline in components with ad hoc key handlers.
- `apps/web/src/components/AppShell.tsx` has no list of bindings and no conflict check.

### PGS-300 [ ] Shortcut registry

- **Parent / sub-features:** parent PGS-300. Children .1 entry shape, .2 scopes, .3 duplicates.
- **What it does:** A single registry lists every shortcut with an id, a default binding, a scope and a label key.
- **Rules and edge cases:**
  1. Each entry has a stable id, a label key for translation, a scope (global, page, editor, dialog), and a default binding per platform.
  2. Components read bindings from the registry and never hard code a key.
  3. The same id can have a different default on macOS, Windows and Linux, and the platform is read once at start.
  4. Two entries in one scope with the same default binding fail a unit test, so conflicts are caught at build time.
  5. A shortcut in a narrower scope shadows a broader one while that scope is active.
  6. Dialogs set the dialog scope, which blocks page scope shortcuts except for Escape.
  7. The registry is plain data in `packages/core/src/shortcuts/registry.ts` so tests and docs can list it.
  8. Removing an id needs a deprecation entry for one release so saved rebinds can be migrated.
- **Data:** none new; registry is a constant.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** `packages/core/src/shortcuts/registry.ts` (new), tests `packages/core/tests/shortcuts-registry.test.ts` (new).
- **Dependencies:** PGS-300.
- **Acceptance:**
  - [ ] A same scope duplicate fails the test.
  - [ ] Components read from the registry.
  - [ ] Dialog scope blocks page shortcuts.
- **Test plan:** duplicate detection test; scope shadow test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Key labels use the interface language where the platform has them; the registry stores key codes, not characters.

### PGS-301 [ ] Rebinding shortcuts

- **Parent / sub-features:** parent PGS-300. Children .1 record, .2 conflict, .3 reset.
- **What it does:** A person can change a binding, see conflicts at once, and reset one or all.
- **Rules and edge cases:**
  1. Rebinding records the next chord pressed, with Escape to cancel and Backspace to clear.
  2. A binding that conflicts in the same scope shows the conflicting action and offers swap, cancel or keep both disabled.
  3. A reserved chord (the browser or OS ones listed in the registry) is refused with a reason.
  4. A single printable key without a modifier is refused in the editor scope so typing is never hijacked.
  5. Reset one restores the default; reset all asks for confirmation naming the count of changed bindings.
  6. Rebinds are stored per person and synced across devices of the same platform family.
  7. A binding that uses a modifier not present on the platform is shown as unavailable and falls back to the default.
  8. Exports of settings include rebinds as a list of id and chord pairs.
- **Data:** `shortcut_overrides(user_id, shortcut_id, chord, platform)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/settings/shortcuts`; emits `shortcut.rebound`.
- **UI:** a settings page with a search box, a record field and conflict messages.
- **Repo placement:** `apps/web/src/components/settings/ShortcutSettings.tsx` (new).
- **Dependencies:** PGS-300.
- **Acceptance:**
  - [ ] Conflicts name the other action.
  - [ ] A bare key in the editor is refused.
  - [ ] Reset all names the count.
- **Test plan:** conflict test; reserved chord test; sync test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Chord display uses the platform symbols; the list order is by label in the interface language.

### PGS-302 [ ] Shortcut help overlay

- **Parent / sub-features:** parent PGS-300. Children .1 open, .2 filter, .3 print.
- **What it does:** A help overlay lists shortcuts for the current scope, with search.
- **Rules and edge cases:**
  1. A shortcut opens the overlay and it can also open from the help menu.
  2. The overlay shows current scope entries first, then global, with the person's rebinds applied.
  3. A search box filters by label and by chord and is focused on open.
  4. An unbound action shows an empty chip with a bind action next to it.
  5. The overlay can be printed as a plain two column list.
  6. It is a dialog with focus trap and Escape closes it and returns focus.
  7. On touch devices without a keyboard the overlay is hidden from menus.
  8. The overlay data comes from the registry, so it never drifts from behavior.
- **Data:** none.
- **API and events:** none.
- **UI:** a dialog with sections, a search field and chips.
- **Repo placement:** `apps/web/src/components/help/ShortcutHelp.tsx` (new).
- **Dependencies:** PGS-300, PGS-301.
- **Acceptance:**
  - [ ] Rebinds are shown.
  - [ ] Search matches chord text.
  - [ ] Focus returns on close.
- **Test plan:** overlay render test; search test; focus test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Two column print layout mirrors in RTL; chips keep key order left to right.

### PGS-303 [ ] Navigation shortcuts

- **Parent / sub-features:** parent PGS-300. Children .1 go to, .2 back, .3 sidebar.
- **What it does:** Fixed defaults for moving around the workspace without a pointer.
- **Rules and edge cases:**
  1. Go to quick switch, go to palette, go to search and go to home each have one default chord.
  2. Back and forward use history (PGS-087) and the default chords match the browser ones on the platform, so there is no clash.
  3. Toggle sidebar and toggle right panel each have a chord and announce the new state.
  4. Focus the sidebar, focus the page title and focus the editor each have a chord, and the focus target is announced.
  5. A shortcut to open today's daily page opens or creates it per PGS-131.
  6. A shortcut to create a new page opens the picker at the new page entry point.
  7. All navigation shortcuts work from inside the editor except those listed as editor-scope conflicts.
  8. None of these chords use a single printable key.
- **Data:** none.
- **API and events:** none.
- **UI:** menu items showing chords.
- **Repo placement:** `packages/core/src/shortcuts/navigation.ts` (new).
- **Dependencies:** PGS-300.
- **Acceptance:**
  - [ ] Back and forward match the platform.
  - [ ] Sidebar toggle announces state.
  - [ ] None is a single printable key.
- **Test plan:** registry assertion test; announcement test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Back and forward follow history, not direction; sidebar toggle mirrors its side in RTL.

### PGS-304 [ ] Platform differences

- **Parent / sub-features:** parent PGS-300. Children .1 modifier mapping, .2 OS reserved, .3 tablet keyboard.
- **What it does:** Defaults adapt to macOS, Windows, Linux and tablet keyboards without changing action names.
- **Rules and edge cases:**
  1. The primary modifier is Command on macOS and Control elsewhere, and docs show the platform symbol.
  2. A chord reserved by the OS on one platform has an alternative default listed for that platform.
  3. On tablets with an external keyboard the same chords work, and the on screen keyboard hides when a hardware key is pressed.
  4. Function row chords are never a default because many laptops route them to media.
  5. Alt based chords are avoided on platforms where Alt types a character in common layouts, and a list of such layouts is in the registry notes.
  6. A non US keyboard layout uses the key code of the position for punctuation chords, with the printed label shown from the layout.
  7. Detection of platform is overridable in settings for remote desktop cases.
  8. A test lists every default on every platform and fails on a chord missing for a platform.
- **Data:** none.
- **API and events:** none.
- **UI:** a platform override setting.
- **Repo placement:** `packages/core/src/shortcuts/platform.ts` (new).
- **Dependencies:** PGS-300.
- **Acceptance:**
  - [ ] No function row defaults.
  - [ ] Every default exists on every platform.
  - [ ] Override works.
- **Test plan:** platform table test; layout label test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Arabic keyboard layouts use key codes so chords work with Arabic letters typed; labels show the Arabic key legend when known.

### PGS-305 [ ] Accessibility of shortcuts

- **Parent / sub-features:** parent PGS-300. Children .1 single key rule, .2 disable, .3 screen reader.
- **What it does:** Shortcuts follow the rules that keep them from breaking assistive technology.
- **Rules and edge cases:**
  1. Any shortcut made of a single printable key can be turned off or remapped, as a setting named Single key shortcuts.
  2. Single key shortcuts are off in text fields by definition and active only when a block selection or list has focus.
  3. A screen reader mode setting disables shortcuts that clash with common reader keys, listed in the registry.
  4. Every shortcut has a menu path so a person without a keyboard can reach the action.
  5. Shortcuts never fire while an IME composition is active.
  6. Sticky keys and slow keys work, because chords are read from keydown events with the modifier state, not timing.
  7. The help overlay announces chords in words, such as Control plus K.
  8. A shortcut that opens a dialog moves focus into it and returns focus on close.
- **Data:** `user_settings.single_key_shortcuts` boolean. New migration, number assigned at implementation.
- **API and events:** settings patch; emits `settings.shortcuts.changed`.
- **UI:** a settings toggle, an announced chord in words.
- **Repo placement:** `packages/core/src/shortcuts/a11y.ts` (new).
- **Dependencies:** PGS-300, PGS-301.
- **Acceptance:**
  - [ ] Single key can be disabled.
  - [ ] No firing during IME composition.
  - [ ] Chords are announced in words.
- **Test plan:** IME test; setting test; announcement test.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our registry rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** IME composition for Arabic and other scripts blocks shortcuts; words for chords are translated.
