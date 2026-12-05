# 06.86 Page designer: giving one block's settings to another

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the block settings code and the designer shell. Everything below is our design unless a Sources line says otherwise. Block settings are DSG-1100s and copying a block is DSG-8100; this covers settings moving between blocks.

### DSG-8600 Copying a block's settings

- **Parent / sub-features:** child of DSG-1100, children DSG-8600.1 (copy), DSG-8600.2 (apply), DSG-8600.3 (limits)
- **What it does:** Lets a user reuse one block's settings on another block of the same kind, since setting them twice is busywork.
- **Rules and edge cases:**
  - 1. A block's settings can be copied and applied to another block of the same kind.
  - 2. Applying writes only the settings the two kinds share, and it leaves the rest of the target as it was.
  - 3. Applying is one undo step, and undo returns the target's earlier settings.
  - 4. The app never applies settings to a block of a different kind and never converts a block to make it fit.
  - 5. A test asserts shared settings are applied.
  - 6. A test asserts a different kind is refused.
  - 7. A test asserts one undo step.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Same kind only.
  - [ ] Shared settings only.
  - [ ] One undo step.
  - [ ] No conversion.
- **Test plan:** unit (apply), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings copy.
- **Arabic and RTL:** Not applicable.

### DSG-8601 What applying settings does not touch

- **Parent / sub-features:** child of DSG-8600, children DSG-8601.1 (content), DSG-8601.2 (position), DSG-8601.3 (limits)
- **What it does:** Keeps a settings copy from replacing the text a user wrote.
- **Rules and edge cases:**
  - 1. Applying settings never changes the target block's text or its other content.
  - 2. Applying settings never changes the target's position or size.
  - 3. Applying settings never changes any other block on the page.
  - 4. The app never offers to apply settings to every block of a kind on the page.
  - 5. A test asserts the text is unchanged.
  - 6. A test asserts position and size are unchanged.
  - 7. A test asserts no apply to all action exists.
- **Data:** block settings, block text.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Position untouched.
  - [ ] Other blocks untouched.
  - [ ] No apply to all.
- **Test plan:** unit (apply), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` scope unstated.
- **Arabic and RTL:** Not applicable.

### DSG-8602 Settings that do not exist on the target

- **Parent / sub-features:** child of DSG-8600, children DSG-8602.1 (skip), DSG-8602.2 (line), DSG-8602.3 (limits)
- **What it does:** Says which settings could not be applied rather than applying some silently.
- **Rules and edge cases:**
  - 1. A setting the target does not have is skipped, and one line states how many were skipped.
  - 2. The line never names the skipped settings one by one, since the count is enough.
  - 3. The applied settings still apply, and the skipped ones do not block the action.
  - 4. The app never creates a setting on the target to hold a skipped value.
  - 5. A test asserts the count appears.
  - 6. A test asserts the applied settings land.
  - 7. A test asserts no setting is created.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] Skipped counted.
  - [ ] Applied settings land.
  - [ ] No list of names.
  - [ ] Nothing created.
- **Test plan:** unit (skip), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no skip rule.
- **Arabic and RTL:** The count uses locale digits.

### DSG-8603 Applying settings from another page

- **Parent / sub-features:** child of DSG-8600, children DSG-8603.1 (allowed), DSG-8603.2 (what it needs), DSG-8603.3 (limits)
- **What it does:** Keeps a settings copy working across pages, since a block kind is the same everywhere.
- **Rules and edge cases:**
  - 1. Settings copied on one page can be applied to a block of the same kind on another page.
  - 2. The copy holds the settings and not the block's text, its position or the page it came from.
  - 3. The copy lives on the device's clipboard and is not shared with anyone (DSG-8100).
  - 4. The app never applies settings across pages on its own.
  - 5. A test asserts an apply across pages.
  - 6. A test asserts no text travels.
  - 7. A test asserts nothing is shared.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] Cross page apply.
  - [ ] Settings only.
  - [ ] Clipboard only.
  - [ ] Never automatic.
- **Test plan:** integration (two pages), unit (copy contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross page rule.
- **Arabic and RTL:** Not applicable.

### DSG-8604 What a settings copy does not promise

- **Parent / sub-features:** child of DSG-8600, children DSG-8604.1 (no styles), DSG-8604.2 (wording), DSG-8604.3 (limits)
- **What it does:** Keeps settings from becoming a style system with names and reuse across the app.
- **Rules and edge cases:**
  - 1. There are no named styles, no saved settings sets and no theme.
  - 2. A copied setting is never applied to a new block automatically when it is added.
  - 3. No copy calls a block's settings a style, a preset or a template.
  - 4. The help states that settings can be copied to a block of the same kind, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no style store exists.
  - 7. A test asserts no automatic apply on add.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8600.
- **Acceptance:**
  - [ ] No styles.
  - [ ] No presets.
  - [ ] No automatic apply.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
