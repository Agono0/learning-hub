# 06.84 Page designer: how a block's settings are labelled

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the block settings code and the designer shell. Everything below is our design unless a Sources line says otherwise. Block settings are DSG-1100s and the text block is DSG-8700; this covers the labels a user reads.

### DSG-8400 Labels on a block's settings

- **Parent / sub-features:** child of DSG-1100, children DSG-8400.1 (label), DSG-8400.2 (units), DSG-8400.3 (limits)
- **What it does:** Puts a label on every field, so a user reads a name and not a guess.
- **Rules and edge cases:**
  - 1. Every field in a block's settings has a visible label, and the label sits above the field.
  - 2. A field with units states them in the label, such as minutes or characters.
  - 3. The app never uses a placeholder as the only label, since a placeholder disappears when a user types.
  - 4. The label is translated with the rest of the interface and never holds a variable value.
  - 5. A test asserts every field has a label element.
  - 6. A test asserts no field relies on a placeholder alone.
  - 7. A test asserts units appear where a field has them.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Label on every field.
  - [ ] Units stated.
  - [ ] No placeholder only labels.
  - [ ] Labels translated.
- **Test plan:** unit (labels), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` label rules unstated.
- **Arabic and RTL:** Labels mirror and are translated.

### DSG-8401 Help text beside a field

- **Parent / sub-features:** child of DSG-8400, children DSG-8401.1 (when), DSG-8401.2 (length), DSG-8401.3 (limits)
- **What it does:** Explains a field only where its effect is not obvious, since help on everything is noise.
- **Rules and edge cases:**
  - 1. A field carries one line of help only where its effect is not clear from the label, such as a wrap width or a line height.
  - 2. The help line is at most 90 characters and states what the field does, not what the user should do.
  - 3. The app never shows a help icon that opens a panel for a settings field.
  - 4. No help line praises the user, warns about their page or suggests a value.
  - 5. A test asserts help lines are at most 90 characters.
  - 6. A test asserts no help panel exists.
  - 7. A test asserts no suggested value appears.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8400.
- **Acceptance:**
  - [ ] Help only where needed.
  - [ ] At most 90 characters.
  - [ ] No help panel.
  - [ ] No advice or suggestion.
- **Test plan:** unit (length), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no help line rule.
- **Arabic and RTL:** Help lines are translated.

### DSG-8402 A field that takes a number

- **Parent / sub-features:** child of DSG-8400, children DSG-8402.1 (input), DSG-8402.2 (refusal), DSG-8402.3 (limits)
- **What it does:** Keeps a numeric field from accepting something the block cannot use.
- **Rules and edge cases:**
  - 1. A numeric field takes the user's own digits and refuses letters and symbols as they are typed.
  - 2. A value outside the field's range is refused with one line stating the range, and the old value stays.
  - 3. An empty numeric field is treated as the default, and one line states the default.
  - 4. The app never rounds a value the user typed without saying so.
  - 5. A test asserts locale digits are accepted.
  - 6. A test asserts the range refusal.
  - 7. A test asserts no silent rounding.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8400.
- **Acceptance:**
  - [ ] Locale digits.
  - [ ] Range refused with the range.
  - [ ] Empty means default.
  - [ ] No silent rounding.
- **Test plan:** unit (input), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` numeric field rules unstated.
- **Arabic and RTL:** Digits follow the locale.

### DSG-8403 A setting that depends on another

- **Parent / sub-features:** child of DSG-8400, children DSG-8403.1 (state), DSG-8403.2 (reason), DSG-8403.3 (limits)
- **What it does:** States why a setting cannot be changed rather than disabling it without a word.
- **Rules and edge cases:**
  - 1. A setting that cannot be changed shows as unavailable with one line stating what makes it so, such as a text block with no wrap width.
  - 2. The line names the other setting or the block kind and never blames the user.
  - 3. The unavailable setting keeps its stored value, and it returns to that value when the dependency allows it.
  - 4. The app never hides a setting that cannot be changed, and never changes it on the user's behalf.
  - 5. A test asserts the line appears.
  - 6. A test asserts the stored value is kept.
  - 7. A test asserts no hidden setting.
- **Data:** block settings.
- **API and events:** none.
- **UI:** the block settings panel.
- **Repo placement:** block settings.
- **Dependencies:** DSG-8400.
- **Acceptance:**
  - [ ] Unavailable stated with a reason.
  - [ ] Value kept.
  - [ ] Nothing hidden.
  - [ ] Nothing changed silently.
- **Test plan:** unit (state), integration (settings).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a dependent setting.
- **Arabic and RTL:** The line is translated.

### DSG-8404 What the settings panel does not do

- **Parent / sub-features:** child of DSG-8400, children DSG-8404.1 (no defaults push), DSG-8404.2 (wording), DSG-8404.3 (limits)
- **What it does:** Keeps the panel from changing other blocks or nudging the user towards a look.
- **Rules and edge cases:**
  - 1. Changing one block's settings never changes another block's settings, and the panel never offers to apply them elsewhere (DSG-8600).
  - 2. The panel never shows a preview of a theme, a style pack or a suggested look.
  - 3. No copy calls the current settings wrong, plain or unfinished.
  - 4. The help states that settings belong to one block, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no apply elsewhere action exists.
  - 7. A test asserts no style suggestion appears.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8400.
- **Acceptance:**
  - [ ] One block only.
  - [ ] No style suggestions.
  - [ ] No judgement wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
