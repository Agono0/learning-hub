# 06.60 Page designer: the designer's own view preferences

Repo checked at commit 41e4bca9. Template: `../00-entry-template.md`. Baseline read from the grid code, the guide code and the designer shell. Everything below is our design unless a Sources line says otherwise. Grid snapping is DSG-105; this covers the designer's personal view settings.

### DSG-6000 What a designer can turn on or off

- **Parent / sub-features:** child of DSG-105, children DSG-6000.1 (settings), DSG-6000.2 (scope), DSG-6000.3 (limits)
- **What it does:** Lets a designer hide the aids they do not need, since a dense grid on a small screen gets in the way.
- **Rules and edge cases:**
  - 1. Three view settings exist: the grid visible, the alignment guides while dragging, and the snap strength as one of three values.
  - 2. Snap strength is off, normal or strong, and strong snaps from twice the normal distance.
  - 3. These settings change what the designer sees and what dragging snaps to, and never change the page's own layout values.
  - 4. Turning the grid off does not disable snapping to the grid unless snap strength is set to off, and the settings say so in one line.
  - 5. A setting applies from the moment it is changed, including mid drag, and the drag then follows the new value.
  - 6. A test asserts turning the grid off leaves snapping on and that snap strength changes the snap distance.
  - 7. A test asserts no page layout value changes when a view setting changes.
- **Data:** view preferences.
- **API and events:** none.
- **UI:** a view settings panel in the designer.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-105.
- **Acceptance:**
  - [ ] Three settings.
  - [ ] Three snap strengths.
  - [ ] Never changes layout values.
  - [ ] Grid and snapping independent, stated.
- **Test plan:** unit (snap distance), integration (toggle each setting).
- **Sources:** our design.
- **Baseline:** `[ ]` no view settings.
- **Arabic and RTL:** The panel mirrors; setting names are translated.

### DSG-6001 Where the preferences are kept

- **Parent / sub-features:** child of DSG-6000, children DSG-6001.1 (device), DSG-6001.2 (account), DSG-6001.3 (limits)
- **What it does:** Decides whether a view preference follows the designer or the device, since a phone and a desktop want different settings.
- **Rules and edge cases:**
  - 1. View preferences are kept on the device and are not stored on the account.
  - 2. A second device starts from the defaults, so a phone does not inherit a desktop's dense grid.
  - 3. The defaults are grid visible, guides on and normal snap.
  - 4. A preference is never shared and never appears in a shared page, an export or a template.
  - 5. Clearing the app's data returns the preferences to the defaults, and the settings panel states that in one line.
  - 6. A test asserts preferences are per device and absent from the account.
  - 7. A test asserts the defaults.
- **Data:** view preferences per device.
- **API and events:** none.
- **UI:** the settings panel.
- **Repo placement:** designer shell, local settings.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Per device.
  - [ ] Defaults stated.
  - [ ] Never shared or exported.
  - [ ] Cleared with app data, stated.
- **Test plan:** unit (storage location), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no storage rule.
- **Arabic and RTL:** Not applicable.

### DSG-6002 View preferences on a shared page

- **Parent / sub-features:** child of DSG-6000, children DSG-6002.1 (per person), DSG-6002.2 (preview), DSG-6002.3 (limits)
- **What it does:** Keeps one editor's aids from appearing on another editor's screen or in a shared preview.
- **Rules and edge cases:**
  - 1. Each person's view preferences apply only to their own screen, and two editors on one page see their own grid and guides.
  - 2. A preview, a shared link and a guest view never show the grid, the guides or a snap mark, whoever is looking.
  - 3. A screenshot or export taken from the designer never includes the grid or the guides.
  - 4. Changing a view preference never triggers a page save and never marks the page unsaved.
  - 5. A viewer cannot turn on the grid, since the designer's aids are not part of a shared page.
  - 6. A test asserts two editors see their own preferences and that a preview shows no grid.
  - 7. A test asserts changing a preference does not mark the page unsaved.
- **Data:** view preferences per person.
- **API and events:** none.
- **UI:** the designer and the preview.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-6000, DSG-4200.
- **Acceptance:**
  - [ ] Per person.
  - [ ] Never in a preview, export or guest view.
  - [ ] No save on change.
  - [ ] Viewers cannot enable aids.
- **Test plan:** integration (two editors), unit (no save trigger).
- **Sources:** our design.
- **Baseline:** `[ ]` no shared page rule.
- **Arabic and RTL:** Not applicable beyond the panel.

### DSG-6003 Guides the designer can add by hand

- **Parent / sub-features:** child of DSG-6000, children DSG-6003.1 (add), DSG-6003.2 (behaviour), DSG-6003.3 (limits)
- **What it does:** Lets a designer mark a line to line blocks up against, since automatic guides only appear while dragging.
- **Rules and edge cases:**
  - 1. A designer can add a horizontal or vertical guide at a position on the page, up to eight per page.
  - 2. A hand placed guide snaps blocks to it while dragging, within the current snap distance.
  - 3. A guide is a view aid and is never part of the page's layout, its export or a template.
  - 4. A guide can be moved by dragging its handle and removed from its own menu.
  - 5. Guides are kept on the device with the view preferences, so another editor does not see them.
  - 6. A test asserts a block snaps to a hand placed guide and that the guide is absent from the export.
  - 7. A test asserts the limit of eight and that a guide can be removed.
- **Data:** guides per page per device.
- **API and events:** none.
- **UI:** guides on the surface with handles.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6000, DSG-105.
- **Acceptance:**
  - [ ] Add, move, remove.
  - [ ] Eight per page.
  - [ ] Snaps blocks.
  - [ ] Never in the page or an export.
- **Test plan:** unit (guide snapping), visual check with a guide.
- **Sources:** our design.
- **Baseline:** `[ ]` no hand placed guides.
- **Arabic and RTL:** Guides are direction neutral.

### DSG-6004 What view preferences do not include

- **Parent / sub-features:** child of DSG-6000, children DSG-6004.1 (no presets), DSG-6004.2 (wording), DSG-6004.3 (limits)
- **What it does:** Keeps the designer's view settings from becoming a page level setting others must live with.
- **Rules and edge cases:**
  - 1. There are no view presets, no named layouts of aids and no sharing a set of view settings with another editor.
  - 2. A view preference never changes a page's grid size, its block limits or its style.
  - 3. No copy calls these settings a workspace or a theme.
  - 4. There is no keyboard shortcut list to configure, and shortcuts are fixed (DSG-4700).
  - 5. The help states that these settings only affect what the designer sees, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no preset or sharing route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] No presets.
  - [ ] Never changes the page.
  - [ ] Not called a workspace or a theme.
  - [ ] Only the designer's view, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
