# 06.67 Page designer: the keyboard shortcut help sheet

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from the designer shell, `shortcut-overrides.ts` and the shortcut handling. Everything below is our design unless a Sources line says otherwise. The shortcuts themselves are DSG-4700s; this covers how a designer finds them.

### DSG-6700 Opening the sheet

- **Parent / sub-features:** child of DSG-4700, children DSG-6700.1 (open), DSG-6700.2 (contents), DSG-6700.3 (limits)
- **What it does:** Gives a designer one place to look up a shortcut, since a shortcut nobody can find is a shortcut nobody uses.
- **Rules and edge cases:**
  - 1. The sheet opens from one key and from the designer's own help menu, and both are listed in the sheet itself.
  - 2. The sheet lists every shortcut the designer has, grouped by what it does: blocks, text, selection, view and navigation.
  - 3. Each row states the action, the keys as the device shows them, and where the same action also exists as a menu item.
  - 4. The sheet opens as a panel over the editor and closes with the same key, with escape, or with a close action.
  - 5. Opening the sheet never changes the page and never marks it unsaved.
  - 6. A test asserts both ways of opening work and that the sheet lists every registered shortcut.
  - 7. A test asserts opening and closing does not touch the page.
- **Data:** shortcut registry.
- **API and events:** none.
- **UI:** a panel over the editor.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-4700.
- **Acceptance:**
  - [ ] One key and a menu entry.
  - [ ] Grouped by what it does.
  - [ ] Keys as the device shows them.
  - [ ] Never touches the page.
- **Test plan:** unit (registry coverage), integration (open and close).
- **Sources:** our design.
- **Baseline:** `[ ]` no help sheet.
- **Arabic and RTL:** The panel mirrors; key names stay left to right.

### DSG-6701 Keys on a keyboard with no modifier

- **Parent / sub-features:** child of DSG-6700, children DSG-6701.1 (device), DSG-6701.2 (wording), DSG-6701.3 (limits)
- **What it does:** Keeps the sheet honest about keys a device does not have, since a phone has no control key.
- **Rules and edge cases:**
  - 1. The sheet shows only the shortcuts the current device can use, so a phone shows the ones that need no modifier.
  - 2. Where a device has a different modifier name, the sheet uses that device's name for it rather than the name used on another platform.
  - 3. A shortcut that needs a key the device lacks is absent from the sheet rather than shown as unavailable.
  - 4. The sheet never shows a key combination the app does not handle, and it is generated from the registry rather than written by hand.
  - 5. A device with an external keyboard shows the full set, since the keys are present.
  - 6. A test asserts a phone shows no modifier shortcuts and that the sheet is generated from the registry.
  - 7. A test asserts the modifier name follows the platform.
- **Data:** shortcut registry, device.
- **API and events:** none.
- **UI:** the sheet.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6700.
- **Acceptance:**
  - [ ] Only usable keys shown.
  - [ ] Platform modifier names.
  - [ ] Generated from the registry.
  - [ ] External keyboard shows the full set.
- **Test plan:** unit (per platform), integration (phone and desktop).
- **Sources:** our design.
- **Baseline:** `[ ]` no device rule.
- **Arabic and RTL:** Key names stay left to right.

### DSG-6702 A shortcut the designer changed

- **Parent / sub-features:** child of DSG-6700, children DSG-6702.1 (shown), DSG-6702.2 (conflict), DSG-6702.3 (limits)
- **What it does:** Keeps the sheet accurate where a designer has overridden a shortcut, since a stale sheet is worse than none.
- **Rules and edge cases:**
  - 1. A changed shortcut shows its current keys, and the row states that it was changed from the default.
  - 2. A shortcut with no keys shows as not set, with one action to set it, rather than being hidden.
  - 3. Where two actions would take the same keys, the sheet states the conflict and the editor refuses the assignment (DSG-4700 covers conflicts).
  - 4. A reset action restores every default and the sheet states how many were changed.
  - 5. The sheet never lists an action with keys that do not work, since it reads from the same registry the editor uses.
  - 6. A test asserts a changed shortcut shows as changed and a conflict is stated.
  - 7. A test asserts reset restores the defaults and reports the count.
- **Data:** shortcut overrides.
- **API and events:** none.
- **UI:** the sheet and a reset action.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6700.
- **Acceptance:**
  - [ ] Changed shortcuts marked.
  - [ ] Unset shortcuts visible.
  - [ ] Conflicts stated.
  - [ ] Reset reports a count.
- **Test plan:** unit (override state), integration (change and reset).
- **Sources:** our design.
- **Baseline:** `[ ]` no override rule.
- **Arabic and RTL:** The marks are translated.

### DSG-6703 The sheet in a guest or a viewer view

- **Parent / sub-features:** child of DSG-6700, children DSG-6703.1 (absent), DSG-6703.2 (reader keys), DSG-6703.3 (limits)
- **What it does:** Keeps designer keys out of a view where nothing can be edited.
- **Rules and edge cases:**
  - 1. The sheet is absent in a guest view and in a viewer's page, since there are no designer shortcuts there.
  - 2. A reader's own keys, such as scrolling and following a link, are the platform's and are not listed.
  - 3. No designer shortcut is active in a view only page, and the sheet never offers to enable one.
  - 4. The sheet never shows a shortcut for an action the reader cannot take, including share and export.
  - 5. Where a viewer has comment access only, the sheet lists only the keys that work for them.
  - 6. A test asserts the sheet is absent in a guest view and lists only comment keys for a commenter.
  - 7. A test asserts no designer shortcut is active in a read only page.
- **Data:** access state, shortcut registry.
- **API and events:** none.
- **UI:** the sheet per access state.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-6700, DSG-4200.
- **Acceptance:**
  - [ ] Absent in guest and viewer views.
  - [ ] Only working keys listed.
  - [ ] No designer keys active when read only.
  - [ ] Comment keys only for a commenter.
- **Test plan:** integration (each access state), unit (registry filter).
- **Sources:** our design.
- **Baseline:** `[ ]` no access rule for the sheet.
- **Arabic and RTL:** Not applicable.

### DSG-6704 What the sheet does not include

- **Parent / sub-features:** child of DSG-6700, children DSG-6704.1 (no docs), DSG-6704.2 (wording), DSG-6704.3 (limits)
- **What it does:** Keeps the sheet a lookup and not a manual.
- **Rules and edge cases:**
  - 1. The sheet has no tutorial, no walkthrough and no practice mode.
  - 2. It does not list shortcuts for other apps or for the operating system.
  - 3. It never prints a printable card or an image of the keyboard.
  - 4. There is no search field in the sheet, since the list is short enough to read.
  - 5. No copy calls the sheet a cheat sheet in the interface, and the help states what it contains in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no tutorial, print or search exists in the sheet.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6700.
- **Acceptance:**
  - [ ] No tutorial.
  - [ ] No other apps' keys.
  - [ ] No print or search.
  - [ ] Contents stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
