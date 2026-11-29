# 08.194 Ambient focus: a session the device cannot record

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record a session leaves is AMB-4000 and a session with no network is AMB-18500. Sessions are written through `packages/db/src/repos/focus-extras.ts`.

### AMB-19400 A session the device cannot record

- **Parent / sub-features:** child of AMB-4000, children AMB-19400.1 (the write), AMB-19400.2 (the session), AMB-19400.3 (limits)
- **What it does:** Keeps a session's own end clear when its record cannot be written.
- **Rules and edge cases:**
  - 1. A session whose record cannot be written still ends with its own chime and its own screen, on the rule in AMB-11100.
  - 2. The app keeps the session's own length so it can write it later.
  - 3. The app never shows a line about a failed record.
  - 4. The app never asks the user to free space.
  - 5. The app never keeps the session running for a record that did not write.
  - 6. The app keeps the user's own scene and volume.
  - 7. A session written later records the length it ran and the app never records it twice.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session's end screen; states: record written, not written.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-4000, AMB-11100.
- **Acceptance:**
  - [ ] End shown and chimed.
  - [ ] Length kept for later.
  - [ ] No failure line.
  - [ ] No space prompt.
  - [ ] Written once.
- **Test plan:** unit (write failure), manual script (fill the device and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` writes sessions at commit 37105ab and no rule covers a record that cannot be written.
- **Arabic and RTL:** Direction independent.

### AMB-19401 A device that cannot keep a second session

- **Parent / sub-features:** child of AMB-19400, children AMB-19401.1 (the second), AMB-19401.2 (the first), AMB-19401.3 (limits)
- **What it does:** Keeps a second session from pushing out the record of a first.
- **Rules and edge cases:**
  - 1. A second session that cannot be written leaves the first session's own record as it was.
  - 2. The app never drops an older session to make room for a newer one.
  - 3. The app keeps each session's own length and its own scene.
  - 4. The app never shows a line about space.
  - 5. The app keeps the second session's own length for a later write.
  - 6. The app never counts a session it could not write as a break.
  - 7. A device with space again writes both sessions in the order they ran.
- **Data:** the session rows.
- **API and events:** none.
- **UI:** the record; states: two sessions, one written.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-19400.
- **Acceptance:**
  - [ ] First record kept.
  - [ ] Nothing dropped.
  - [ ] Lengths and scenes kept.
  - [ ] Both written later.
  - [ ] No line shown.
- **Test plan:** unit (two sessions, one write), manual script (run two sessions with no space left).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a second session that cannot be written at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19402 A record that lands twice

- **Parent / sub-features:** child of AMB-19400, children AMB-19402.1 (the repeat), AMB-19402.2 (the record), AMB-19402.3 (limits)
- **What it does:** Keeps a record written after a failed try from counting twice.
- **Rules and edge cases:**
  - 1. A session written after a failed try appears once in the record and the app never shows it twice.
  - 2. The app keeps the session's own length and its own start and end.
  - 3. The app never merges the two tries into a longer session.
  - 4. The app keeps the habit day marked once, on the rule in AMB-13200.
  - 5. The app never shows a line about a repeated write.
  - 6. The app keeps a reader's own week count right, on the rule in AMB-13700.
  - 7. A session that lands twice keeps the earlier write's own times.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the record; states: one entry.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-19400, AMB-13200, AMB-13700.
- **Acceptance:**
  - [ ] One entry.
  - [ ] Times kept.
  - [ ] No merge.
  - [ ] Day marked once.
  - [ ] Week count right.
- **Test plan:** unit (duplicate write), manual script (write a session after a failed try).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a record that lands twice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19403 A journal entry the device cannot keep

- **Parent / sub-features:** child of AMB-19400, children AMB-19403.1 (the entry), AMB-19403.2 (the user), AMB-19403.3 (limits)
- **What it does:** Keeps a user's own words on the screen when an entry cannot be saved.
- **Rules and edge cases:**
  - 1. An entry that cannot be saved stays on the screen as the user wrote it and the app never clears it.
  - 2. The app states in one line that it could not save and the app never states a reason beyond that.
  - 3. The app never sends the words anywhere to keep them.
  - 4. The app keeps the entry's own day and its own time.
  - 5. The app never saves a shortened version of the entry.
  - 6. The app never shows a line about space in the journal.
  - 7. A user who saves again when the device has space keeps one entry, on the rule in AMB-19402.
- **Data:** the entry and its day.
- **API and events:** none.
- **UI:** the journal; states: not saved.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-19400, AMB-19402.
- **Acceptance:**
  - [ ] Words kept on screen.
  - [ ] One line about the save.
  - [ ] Nothing sent out.
  - [ ] Day and time kept.
  - [ ] One entry after a retry.
- **Test plan:** unit (entry write failure), manual script (write an entry with no space left).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a journal entry that cannot be saved at commit 37105ab.
- **Arabic and RTL:** The words keep the user's own direction.

### AMB-19404 What a failed record never does

- **Parent / sub-features:** child of AMB-19400, children AMB-19404.1 (no loss), AMB-19404.2 (no report), AMB-19404.3 (limits)
- **What it does:** Keeps a failed write from losing a session, blaming the user or reaching anyone.
- **Rules and edge cases:**
  - 1. A failed write never loses the session's own length or its own scene.
  - 2. The app never blames the user for a write that failed.
  - 3. The app never reports a device's own storage to anyone.
  - 4. The app never tells a focus partner that a record failed, on the rule in AMB-3600.
  - 5. The app never deletes another session to make room.
  - 6. The app never counts a failed write as a session the user did not run.
  - 7. The help states in one sentence that a session is kept until it is written.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-19400, AMB-3600.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] No blame.
  - [ ] Nothing reported.
  - [ ] No session deleted.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (fill the device, run a session, read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a failed record may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
