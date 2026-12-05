# 06.85 Page designer: knowing whether a page is saved

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the designer shell and the layout save route. Everything below is our design unless a Sources line says otherwise. Layout save is DSG-4900 and undo is DSG-4300; this covers the mark a user reads.

### DSG-8500 The unsaved mark

- **Parent / sub-features:** child of DSG-4900, children DSG-8500.1 (mark), DSG-8500.2 (clear), DSG-8500.3 (limits)
- **What it does:** Tells a user whether their changes are on the server, since leaving without knowing is the fear this removes.
- **Rules and edge cases:**
  - 1. The header states saved or unsaved in words, and the words change the moment a change is made.
  - 2. The mark clears only when a save succeeds, and a failed save leaves it unsaved.
  - 3. The mark is not a dot, a colour or an icon on its own, and it is readable by a screen reader.
  - 4. The app never states saved while a change is unsaved.
  - 5. A test asserts the mark after a change.
  - 6. A test asserts the mark clears on success and stays on failure.
  - 7. A test asserts the words are exposed to a screen reader.
- **Data:** save state.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-4900.
- **Acceptance:**
  - [ ] Words, not a dot.
  - [ ] Unsaved on change.
  - [ ] Clears on success only.
  - [ ] Screen reader readable.
- **Test plan:** unit (mark), integration (save).
- **Sources:** our design.
- **Baseline:** `[ ]` no save mark.
- **Arabic and RTL:** The words are translated.

### DSG-8501 Leaving a page with unsaved changes

- **Parent / sub-features:** child of DSG-8500, children DSG-8501.1 (leave), DSG-8501.2 (choice), DSG-8501.3 (limits)
- **What it does:** Gives a user one clear choice before their work is lost, without a dialog that traps them.
- **Rules and edge cases:**
  - 1. Leaving a page with unsaved changes shows one line with two actions: save and leave, or leave without saving.
  - 2. The line names the page and states that the changes are not saved.
  - 3. Closing the app or the tab with unsaved changes uses the device's own warning, and the app never blocks the close.
  - 4. The app never saves on the user's behalf as they leave.
  - 5. A test asserts the line and both actions.
  - 6. A test asserts the page name appears.
  - 7. A test asserts no automatic save on leave.
- **Data:** save state.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8500.
- **Acceptance:**
  - [ ] Line with two actions.
  - [ ] Page named.
  - [ ] No blocking the close.
  - [ ] Never auto saves.
- **Test plan:** unit (leave), integration (unsaved exit).
- **Sources:** our design.
- **Baseline:** `[ ]` no leave rule.
- **Arabic and RTL:** The line is translated.

### DSG-8502 A save that takes a while

- **Parent / sub-features:** child of DSG-8500, children DSG-8502.1 (state), DSG-8502.2 (repeat), DSG-8502.3 (limits)
- **What it does:** Keeps a slow save from being repeated into a queue of writes.
- **Rules and edge cases:**
  - 1. While a save runs the mark states that it is saving, and a second save is not started.
  - 2. A change made during a save marks the page unsaved again, and it is written by the next save.
  - 3. The app never queues more than one save and never writes the same page twice at once.
  - 4. A save that takes longer than 30 seconds states that it is still saving and offers to keep waiting.
  - 5. A test asserts one save at a time.
  - 6. A test asserts a change during a save is written next.
  - 7. A test asserts the long save line.
- **Data:** save state.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8500.
- **Acceptance:**
  - [ ] One save at a time.
  - [ ] Changes during a save written next.
  - [ ] No queue.
  - [ ] Long save stated.
- **Test plan:** unit (concurrency), integration (slow save).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a slow save.
- **Arabic and RTL:** The words are translated.

### DSG-8503 A page saved on another device

- **Parent / sub-features:** child of DSG-8500, children DSG-8503.1 (stale), DSG-8503.2 (save), DSG-8503.3 (limits)
- **What it does:** Keeps an old copy from overwriting a newer save without a word.
- **Rules and edge cases:**
  - 1. Where the page changed on another device since it was opened here, the header states that a newer version exists.
  - 2. Saving from the old copy replaces the newer version, and the line states that in one sentence before the save.
  - 3. The app never merges the two copies and never picks one on the user's behalf.
  - 4. The page's history keeps both saves with their times (DSG-4300).
  - 5. A test asserts the line appears.
  - 6. A test asserts no merge path exists.
  - 7. A test asserts both saves are in the history.
- **Data:** page version.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8500.
- **Acceptance:**
  - [ ] Newer version stated.
  - [ ] Replace stated before saving.
  - [ ] No merge.
  - [ ] Both in history.
- **Test plan:** integration (two devices), unit (no merge).
- **Sources:** our design.
- **Baseline:** `[ ]` no stale copy rule.
- **Arabic and RTL:** The line is translated.

### DSG-8504 What the save mark does not do

- **Parent / sub-features:** child of DSG-8500, children DSG-8504.1 (no autosave), DSG-8504.2 (wording), DSG-8504.3 (limits)
- **What it does:** Keeps the app from saving on its own and calling that a feature.
- **Rules and edge cases:**
  - 1. There is no autosave, no timed save and no save on blur or on leaving a block.
  - 2. No copy says the page saves itself or that changes are safe without a save.
  - 3. The app never asks the user to turn on autosave.
  - 4. The help states that a page is saved with the save action and that the header shows the state, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no autosave path exists.
  - 7. A test asserts no autosave setting exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8500.
- **Acceptance:**
  - [ ] No autosave.
  - [ ] No safe wording.
  - [ ] No autosave setting.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
