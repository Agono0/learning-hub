# 08.86 Ambient focus: an export that fails

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the export path and the local store. Everything below is our design unless a Sources line says otherwise. The export is AMB-906 and the privacy screen is AMB-7000; this covers an export that does not finish.

### AMB-8400 An export that stops

- **Parent / sub-features:** child of AMB-906, children AMB-8400.1 (message), AMB-8400.2 (state), AMB-8400.3 (limits)
- **What it does:** Says the export did not finish, since a file that is not there is worse than a message.
- **Rules and edge cases:**
  - 1. An export that fails states that the file was not written and offers to try again.
  - 2. No partial file is left in the place the user chose, and no empty file appears.
  - 3. The records and notes the export was reading are unchanged.
  - 4. The app never writes a partial export and calls it done.
  - 5. A test asserts the message and the retry.
  - 6. A test asserts no partial file.
  - 7. A test asserts the records are unchanged.
- **Data:** export state.
- **API and events:** none.
- **UI:** the privacy screen.
- **Repo placement:** export.
- **Dependencies:** AMB-906.
- **Acceptance:**
  - [ ] Message and retry.
  - [ ] No partial file.
  - [ ] Records unchanged.
  - [ ] Never partial as done.
- **Test plan:** integration (failed export), unit (no file).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure rule.
- **Arabic and RTL:** The message is translated.

### AMB-8401 An export that runs out of room

- **Parent / sub-features:** child of AMB-8400, children AMB-8401.1 (check), AMB-8401.2 (message), AMB-8401.3 (limits)
- **What it does:** Stops an export that cannot fit rather than filling the device.
- **Rules and edge cases:**
  - 1. The app checks the room before writing and refuses when the export will not fit.
  - 2. The message states the room needed and the room free, both as plain numbers.
  - 3. A refused export writes nothing and leaves the records as they were.
  - 4. The app never deletes anything to make room for an export.
  - 5. A test asserts the refusal.
  - 6. A test asserts both numbers.
  - 7. A test asserts nothing is deleted.
- **Data:** free room, export size.
- **API and events:** none.
- **UI:** the privacy screen.
- **Repo placement:** export.
- **Dependencies:** AMB-8400.
- **Acceptance:**
  - [ ] Room checked.
  - [ ] Both numbers.
  - [ ] Nothing written.
  - [ ] Nothing deleted.
- **Test plan:** unit (check), integration (short room).
- **Sources:** our design.
- **Baseline:** `[ ]` no room check.
- **Arabic and RTL:** Numbers use locale digits.

### AMB-8402 Where an export is written

- **Parent / sub-features:** child of AMB-8400, children AMB-8402.1 (place), AMB-8402.2 (name), AMB-8402.3 (limits)
- **What it does:** Keeps a user able to find the file they just made.
- **Rules and edge cases:**
  - 1. The user chooses where the export goes, and the app writes it there and nowhere else.
  - 2. The file is named with the date and the time of the export, in the user's digits.
  - 3. The app never writes the export to a folder the user did not choose and never uploads it.
  - 4. The message after a successful export states the full path.
  - 5. A test asserts the chosen place.
  - 6. A test asserts the name and the path message.
  - 7. A test asserts no upload.
- **Data:** export file.
- **API and events:** none.
- **UI:** the privacy screen.
- **Repo placement:** export.
- **Dependencies:** AMB-8400.
- **Acceptance:**
  - [ ] Chosen place only.
  - [ ] Dated name.
  - [ ] Path stated.
  - [ ] Never uploaded.
- **Test plan:** unit (path), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` place unstated.
- **Arabic and RTL:** The name uses locale digits.

### AMB-8403 An export with nothing in it

- **Parent / sub-features:** child of AMB-8400, children AMB-8403.1 (empty), AMB-8403.2 (message), AMB-8403.3 (limits)
- **What it does:** Handles a user who has no records yet, without making a file that says nothing.
- **Rules and edge cases:**
  - 1. An export with no records and no notes states that there is nothing to export and writes no file.
  - 2. The message offers nothing else, since there is nothing else to do.
  - 3. The app never writes an empty file to satisfy the action.
  - 4. The export control stays available, so a user can try after a first session.
  - 5. A test asserts the message and no file.
  - 6. A test asserts no empty file is written.
  - 7. A test asserts the control stays.
- **Data:** record count.
- **API and events:** none.
- **UI:** the privacy screen.
- **Repo placement:** export.
- **Dependencies:** AMB-8400.
- **Acceptance:**
  - [ ] Message shown.
  - [ ] No file written.
  - [ ] Control stays.
  - [ ] Nothing else offered.
- **Test plan:** unit (empty), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` no empty case.
- **Arabic and RTL:** The message is translated.

### AMB-8404 What a failed export does not do

- **Parent / sub-features:** child of AMB-8400, children AMB-8404.1 (no report), AMB-8404.2 (wording), AMB-8404.3 (limits)
- **What it does:** Keeps a failure from being reported or blamed on the user.
- **Rules and edge cases:**
  - 1. A failed export sends no report and writes no record beyond the local log.
  - 2. The local log holds the time and the reason and no record or note content.
  - 3. No copy blames the user's device, their storage or their choice of folder.
  - 4. The help states that an export writes a file the user chooses and keeps no copy, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no network call on failure.
  - 7. A test asserts no content in the log.
- **Data:** local log.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8400.
- **Acceptance:**
  - [ ] Nothing sent.
  - [ ] Log holds no content.
  - [ ] No blame.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no network).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
