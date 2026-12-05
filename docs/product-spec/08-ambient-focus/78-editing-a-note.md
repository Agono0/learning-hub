# 08.78 Ambient focus: editing a note after a session

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from the session record code and the local store. Everything below is our design unless a Sources line says otherwise. Notes and reflections are AMB-900s and the export is AMB-906; this covers changing a note.

### AMB-7600 Editing a note

- **Parent / sub-features:** child of AMB-902, children AMB-7600.1 (edit), AMB-7600.2 (times), AMB-7600.3 (limits)
- **What it does:** Lets a user change what they wrote, since a note is theirs and a typo should not be permanent.
- **Rules and edge cases:**
  - 1. A note can be edited at any time from the session's record, and the edited text replaces the old text.
  - 2. The note keeps the time it was first written and gains the time it was last edited, and both are shown.
  - 3. The app never keeps an earlier version of a note as a hidden copy.
  - 4. Editing a note never changes the session's record, its length or its times.
  - 5. A test asserts the edited text replaces the old.
  - 6. A test asserts both times are shown.
  - 7. A test asserts the session record is untouched.
- **Data:** note text, times.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code, local store.
- **Dependencies:** AMB-902.
- **Acceptance:**
  - [ ] Editable.
  - [ ] Written and edited times.
  - [ ] No hidden copy.
  - [ ] Record untouched.
- **Test plan:** unit (edit), integration (record view).
- **Sources:** our design.
- **Baseline:** `[ ]` note editing unstated.
- **Arabic and RTL:** Note text mirrors; times use locale format.

### AMB-7601 A note longer than the field

- **Parent / sub-features:** child of AMB-7600, children AMB-7601.1 (limit), AMB-7601.2 (count), AMB-7601.3 (limits)
- **What it does:** Sets one limit on a note so the record stays readable.
- **Rules and edge cases:**
  - 1. A note holds up to 2000 characters, and the field stops taking input at the limit.
  - 2. The count is shown as the user types, in the user's digits.
  - 3. A note written before the limit stays as written and is shown in full.
  - 4. The app never cuts a note and never adds a read more to hide part of it.
  - 5. A test asserts 2000 characters are accepted and 2001 are not.
  - 6. A test asserts a long note is shown in full.
  - 7. A test asserts no truncation path exists.
- **Data:** note text.
- **API and events:** none.
- **UI:** the note field and record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-7600.
- **Acceptance:**
  - [ ] 2000 characters.
  - [ ] Count shown.
  - [ ] Long notes kept whole.
  - [ ] No truncation.
- **Test plan:** unit (boundary), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no note limit.
- **Arabic and RTL:** Count uses locale digits.

### AMB-7602 Deleting a note

- **Parent / sub-features:** child of AMB-7600, children AMB-7602.1 (delete), AMB-7602.2 (record), AMB-7602.3 (limits)
- **What it does:** Lets a user remove what they wrote without removing the session it belonged to.
- **Rules and edge cases:**
  - 1. Deleting a note removes the text and leaves the session's record as it was.
  - 2. The confirmation states that the note will be gone and cannot be undone.
  - 3. A deleted note is gone at once and is not kept as a hidden copy.
  - 4. The session's record states that a note was deleted, with the time, and never states what it said.
  - 5. A test asserts the record survives a note deletion.
  - 6. A test asserts nothing is kept after the delete.
  - 7. A test asserts the record does not hold the deleted text.
- **Data:** note text.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code, local store.
- **Dependencies:** AMB-7600.
- **Acceptance:**
  - [ ] Note removed.
  - [ ] Record kept.
  - [ ] Nothing hidden kept.
  - [ ] Text not recorded.
- **Test plan:** unit (delete), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` note deletion unstated.
- **Arabic and RTL:** The confirmation is translated.

### AMB-7603 Notes and the export

- **Parent / sub-features:** child of AMB-7600, children AMB-7603.1 (export), AMB-7603.2 (deleted), AMB-7603.3 (limits)
- **What it does:** Keeps the export matching what the user has, since a copy with deleted notes in it is a surprise.
- **Rules and edge cases:**
  - 1. The export holds every note as it stands at the moment of export, with its written and edited times.
  - 2. A deleted note is not in the export.
  - 3. The export holds no earlier version of a note.
  - 4. The app never adds a note to an export that the user cannot see in the app.
  - 5. A test asserts notes and their times are in the export.
  - 6. A test asserts a deleted note is absent.
  - 7. A test asserts no earlier version appears.
- **Data:** note text, export.
- **API and events:** none.
- **UI:** the export.
- **Repo placement:** export.
- **Dependencies:** AMB-7600, AMB-906.
- **Acceptance:**
  - [ ] Notes exported.
  - [ ] Deleted notes absent.
  - [ ] No earlier versions.
  - [ ] Nothing hidden added.
- **Test plan:** unit (export contents), integration (delete then export).
- **Sources:** our design.
- **Baseline:** `[ ]` note handling in export unstated.
- **Arabic and RTL:** Not applicable.

### AMB-7604 What a note does not do

- **Parent / sub-features:** child of AMB-7600, children AMB-7604.1 (no prompt), AMB-7604.2 (wording), AMB-7604.3 (limits)
- **What it does:** Keeps the app from asking for a note or reading one.
- **Rules and edge cases:**
  - 1. The app never asks the user to write a note, never prompts for a reflection and never suggests what to write.
  - 2. No note is analysed, scored, summarised or sent anywhere.
  - 3. No copy calls a note a journal entry, a mood log or a check in.
  - 4. The help states that a note is optional and stays with the session, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no prompt path exists.
  - 7. A test asserts no analysis or send path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7600.
- **Acceptance:**
  - [ ] No prompts.
  - [ ] No analysis.
  - [ ] No mood wording.
  - [ ] Optional, stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
