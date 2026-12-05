# 08.82 Ambient focus: the list of the user's notes

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the session record code and the record view. Everything below is our design unless a Sources line says otherwise. Notes are AMB-7600s and the record view is AMB-900s; this covers seeing them in one place.

### AMB-8000 The notes list

- **Parent / sub-features:** child of AMB-902, children AMB-8000.1 (list), AMB-8000.2 (row), AMB-8000.3 (limits)
- **What it does:** Shows a user every note they wrote in one list, since finding an old note should not mean opening sessions one by one.
- **Rules and edge cases:**
  - 1. The list holds one row per note, and each row shows the first line of the note and the date it was written.
  - 2. A note with no first line, such as one holding only spaces, shows the date alone.
  - 3. The list is reached from the record view and holds nothing else.
  - 4. The app never shows a note the user deleted (AMB-7602).
  - 5. A test asserts one row per note.
  - 6. A test asserts the first line and the date.
  - 7. A test asserts a deleted note is absent.
- **Data:** note text, note times.
- **API and events:** none.
- **UI:** the notes list.
- **Repo placement:** record view.
- **Dependencies:** AMB-902.
- **Acceptance:**
  - [ ] One row per note.
  - [ ] First line and date.
  - [ ] Empty note shows the date.
  - [ ] Deleted notes absent.
- **Test plan:** unit (list), integration (delete then list).
- **Sources:** our design.
- **Baseline:** `[ ]` no notes list.
- **Arabic and RTL:** Rows mirror; dates use locale format.

### AMB-8001 The order of the notes

- **Parent / sub-features:** child of AMB-8000, children AMB-8001.1 (order), AMB-8001.2 (no choice), AMB-8001.3 (limits)
- **What it does:** Gives the list one order, since a note list is short enough not to need sorting.
- **Rules and edge cases:**
  - 1. Notes are ordered by the time they were written, newest first.
  - 2. An edited note keeps the place of the time it was written and does not move.
  - 3. There is no sort control and no order choice, and the list never reorders on its own.
  - 4. The app never groups notes by session, by day or by any other thing.
  - 5. A test asserts newest first.
  - 6. A test asserts an edit does not move a note.
  - 7. A test asserts no sort control is rendered.
- **Data:** note times.
- **API and events:** none.
- **UI:** the notes list.
- **Repo placement:** record view.
- **Dependencies:** AMB-8000.
- **Acceptance:**
  - [ ] Newest first.
  - [ ] Edits do not move.
  - [ ] No sort control.
  - [ ] No grouping.
- **Test plan:** unit (order), integration (edit).
- **Sources:** our design.
- **Baseline:** `[ ]` order unstated.
- **Arabic and RTL:** Dates use locale format.

### AMB-8002 Finding a note by its words

- **Parent / sub-features:** child of AMB-8000, children AMB-8002.1 (search), AMB-8002.2 (scope), AMB-8002.3 (limits)
- **What it does:** Lets a user find a word in their own notes without the app reading them for anything else.
- **Rules and edge cases:**
  - 1. The list holds one search field, and it matches words in the note text on the device.
  - 2. Search matches Arabic words in Arabic and Latin words in Latin, with no transliteration.
  - 3. A search with no match states that no note holds the word, and the list does not change.
  - 4. The app never searches session records, page drafts or installed packs from this field.
  - 5. A test asserts a word is found.
  - 6. A test asserts no match message.
  - 7. A test asserts the search stays on notes.
- **Data:** note text.
- **API and events:** none.
- **UI:** the notes list.
- **Repo placement:** record view.
- **Dependencies:** AMB-8000.
- **Acceptance:**
  - [ ] Search field.
  - [ ] Per script matching.
  - [ ] No match message.
  - [ ] Notes only.
- **Test plan:** unit (matching), integration (search).
- **Sources:** our design.
- **Baseline:** `[ ]` no note search.
- **Arabic and RTL:** The field mirrors; words keep their direction.

### AMB-8003 The notes list and the export

- **Parent / sub-features:** child of AMB-8000, children AMB-8003.1 (export), AMB-8003.2 (same set), AMB-8003.3 (limits)
- **What it does:** Keeps the list and the export showing the same notes, since a list that disagrees with a copy is a puzzle.
- **Rules and edge cases:**
  - 1. The export holds exactly the notes in the list at the moment of export (AMB-7603).
  - 2. A note deleted before an export is absent from both.
  - 3. The list and the export use the same order, newest first.
  - 4. The app never adds a note to the export that the list does not show.
  - 5. A test asserts the two sets match.
  - 6. A test asserts the same order.
  - 7. A test asserts nothing extra in the export.
- **Data:** note text, export.
- **API and events:** none.
- **UI:** the notes list and the export.
- **Repo placement:** export.
- **Dependencies:** AMB-8000, AMB-7603.
- **Acceptance:**
  - [ ] Same set.
  - [ ] Same order.
  - [ ] Deleted notes absent.
  - [ ] Nothing extra.
- **Test plan:** unit (set compare), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` list and export not tied.
- **Arabic and RTL:** Not applicable.

### AMB-8004 What the notes list does not do

- **Parent / sub-features:** child of AMB-8000, children AMB-8004.1 (no summary), AMB-8004.2 (wording), AMB-8004.3 (limits)
- **What it does:** Keeps the list from reading the notes back to the user as a digest.
- **Rules and edge cases:**
  - 1. The list shows no summary, no theme, no mood and no count of how often a word appears.
  - 2. The app never groups notes into a weekly or monthly review.
  - 3. No copy calls the list a journal, a diary or a reflection log.
  - 4. The help states that the list holds the notes the user wrote, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no summary field exists.
  - 7. A test asserts no review path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8000.
- **Acceptance:**
  - [ ] No summaries.
  - [ ] No reviews.
  - [ ] No journal wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
