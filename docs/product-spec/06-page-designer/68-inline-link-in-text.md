# 06.68 Page designer: a link inside a block's text

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the text block code and the page routing. Everything below is our design unless a Sources line says otherwise. A block whose whole surface is a link is DSG-6600s; this covers a link inside a run of text.

### DSG-6800 Marking part of a text block as a link

- **Parent / sub-features:** child of DSG-6600, children DSG-6800.1 (mark), DSG-6800.2 (target), DSG-6800.3 (limits)
- **What it does:** Lets a designer link a few words rather than a whole block, since that is how a sentence points at a page.
- **Rules and edge cases:**
  - 1. A designer selects a run of text and makes it a link to a page they can open, picked the same way as a block link (DSG-6600 rule 1).
  - 2. The link is stored with the text as a range with a target id, so editing the text around it does not break it.
  - 3. A run can carry one link, and making a second replaces the first rather than nesting.
  - 4. The linked run is marked in the editor in a way that does not depend on colour alone, since colour alone fails for some readers.
  - 5. Deleting all the text in a linked run removes the link with it.
  - 6. A test asserts the range survives an edit before it and that deleting the run removes the link.
  - 7. A test asserts the mark is not colour alone.
- **Data:** text with link ranges.
- **API and events:** none.
- **UI:** the text block editor.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-6600.
- **Acceptance:**
  - [ ] Runs of text can be links.
  - [ ] Stored as a range with a target id.
  - [ ] One link per run.
  - [ ] Marked beyond colour.
- **Test plan:** unit (range handling), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no inline link rule.
- **Arabic and RTL:** The run keeps its own direction.

### DSG-6801 What an inline link can point at

- **Parent / sub-features:** child of DSG-6800, children DSG-6801.1 (targets), DSG-6801.2 (refused), DSG-6801.3 (limits)
- **What it does:** Keeps a link inside text from pointing anywhere the app cannot vouch for.
- **Rules and edge cases:**
  - 1. An inline link points at a page in the workspace, the same set a block link allows.
  - 2. There is no external address, no mail address and no file path, and no way to type a target by hand.
  - 3. Where the reader cannot open the target, the linked run reads as plain text and does nothing (DSG-6601 rules 1 to 3).
  - 4. A link never grants access to its target and is never a sharing mechanism.
  - 5. The block settings list every link in the block with its target's current title, so a designer can see them all at once.
  - 6. A test asserts no external or typed target is possible.
  - 7. A test asserts the settings list every link in the block.
- **Data:** link targets.
- **API and events:** none.
- **UI:** block settings.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-6800.
- **Acceptance:**
  - [ ] Workspace pages only.
  - [ ] No typed target.
  - [ ] Inert without access.
  - [ ] All links listed in settings.
- **Test plan:** unit (target set), integration (share with a private target).
- **Sources:** our design.
- **Baseline:** `[ ]` no target rule.
- **Arabic and RTL:** Titles render in their own direction.

### DSG-6802 A link whose target was deleted or renamed

- **Parent / sub-features:** child of DSG-6800, children DSG-6802.1 (renamed), DSG-6802.2 (deleted), DSG-6802.3 (limits)
- **What it does:** Keeps a text link working through a rename and honest through a deletion.
- **Rules and edge cases:**
  - 1. A renamed target keeps working, since the link stores the id (DSG-6600 rule 2).
  - 2. A deleted target leaves the run as plain text, and the settings state that the link no longer resolves.
  - 3. The page's pre-share check counts links to a missing page, including inline ones (DSG-4500).
  - 4. The app never rewrites the text to remove the link or to show the dead address.
  - 5. A reader sees no error and no broken mark.
  - 6. A test asserts a rename keeps the link and a deletion leaves plain text.
  - 7. A test asserts the pre-share check counts an inline link.
- **Data:** link targets.
- **API and events:** none.
- **UI:** block settings and the pre-share check.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-6800, DSG-4500.
- **Acceptance:**
  - [ ] Rename keeps working.
  - [ ] Deletion leaves plain text.
  - [ ] Counted in the pre-share check.
  - [ ] Text never rewritten.
- **Test plan:** integration (rename and delete a target), unit (count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a changed target.
- **Arabic and RTL:** The run keeps its direction.

### DSG-6803 Inline links for a reader and a screen reader

- **Parent / sub-features:** child of DSG-6800, children DSG-6803.1 (reader), DSG-6803.2 (keyboard), DSG-6803.3 (limits)
- **What it does:** Makes an inline link behave like a link in a document, since a reader will expect the usual behaviour.
- **Rules and edge cases:**
  - 1. A reader taps or clicks the linked run only, not the whole block.
  - 2. The run is reachable by keyboard in reading order and opens with the same key a link uses.
  - 3. A screen reader announces the run as a link and reads the target's title as its name, not the run's own words, so the name makes sense out of context.
  - 4. A right click or a long press offers the same actions a link has, and the address copied is the page's own address.
  - 5. The link never opens in a new window and offers no setting for it.
  - 6. A test asserts the block outside the run is not tappable.
  - 7. A test asserts the accessible name is the target's title.
- **Data:** link targets.
- **API and events:** none.
- **UI:** the text block for a reader.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-6800.
- **Acceptance:**
  - [ ] Only the run is tappable.
  - [ ] Keyboard reachable.
  - [ ] Name is the target's title.
  - [ ] No new window setting.
- **Test plan:** unit (hit area), integration (screen reader check).
- **Sources:** our design.
- **Baseline:** `[ ]` no reader rule.
- **Arabic and RTL:** The accessible name renders in its own direction.

### DSG-6804 What an inline link does not do

- **Parent / sub-features:** child of DSG-6800, children DSG-6804.1 (no styling), DSG-6804.2 (wording), DSG-6804.3 (limits)
- **What it does:** Keeps a text link from becoming a button or a styled decoration.
- **Rules and edge cases:**
  - 1. A linked run cannot be given its own colour, size or font weight beyond the block's style, so it stays part of the text.
  - 2. A link never runs an action, sends anything or opens a form.
  - 3. There is no tracking, no click count and no per reader record.
  - 4. No copy calls an inline link a button or a call to action.
  - 5. The help states that a run of text can link to a page in the workspace, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no per link styling and no tracking exist.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6800.
- **Acceptance:**
  - [ ] No per link styling.
  - [ ] No actions.
  - [ ] No tracking.
  - [ ] Text link, stated.
- **Test plan:** copy review, unit (no styling path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
