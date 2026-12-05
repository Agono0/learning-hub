# 08.276 Ambient focus: a note the user writes during a session

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The journal beside the record is AMB-16000, the list of the user's notes is AMB-16100, and notes live in `packages/db/src/repos/focus-extras.ts`.

### AMB-27600 A note the user writes during a session

- **Parent / sub-features:** child of AMB-16000, children AMB-27600.1 (the note), AMB-27600.2 (the user), AMB-27600.3 (limits)
- **What it does:** Lets a user write a note while a session runs without stopping it, and never loses the note when the session ends.
- **Rules and edge cases:**
  - 1. A note written during a session does not stop it, on the rule in AMB-16000.
  - 2. The app never loses a note when the session ends, on the rule in AMB-27604.
  - 3. A user who writes a note sees it attached to the session it was written in, on the rule in AMB-27600.
  - 4. The app never counts a note as a break, on the rule in AMB-27604.
  - 5. A user who writes a note after the session ended sees it attached to that session, on the rule in AMB-27600.
  - 6. The app never plays a sound when a note is saved, on the rule in AMB-27604.
  - 7. A user who writes a note while the phone is locked finds it after unlocking, on the rule in AMB-27401.
- **Data:** the note and the session it belongs to.
- **API and events:** none.
- **UI:** the session; states: note written.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own notes.
- **Dependencies:** AMB-16000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Note kept at the end.
  - [ ] Attached to its session.
  - [ ] Not a break.
  - [ ] Note after the end attaches too.
- **Test plan:** unit (note path), manual script (write a note mid session and read the record after).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own notes at commit 37105ab and no rule covers writing one during a session.
- **Arabic and RTL:** A note keeps the direction the user wrote it in, whatever direction the record's own labels take.

### AMB-27601 A note with no words

- **Parent / sub-features:** child of AMB-27600, children AMB-27601.1 (the empty note), AMB-27601.2 (the user), AMB-27601.3 (limits)
- **What it does:** Keeps an empty note out of the user's list and never shows a blank line in their record.
- **Rules and edge cases:**
  - 1. A note with no words is not saved, on the rule in AMB-27600.
  - 2. The app never shows a blank note in the user's list, on the rule in AMB-27604.
  - 3. A user who opens the note screen and closes it sees no new note, on the rule in AMB-27601.
  - 4. The app never counts an empty note as one the user wrote, on the rule in AMB-27601.
  - 5. A user who writes one word and deletes it sees no note saved, on the rule in AMB-27600.
  - 6. The app never asks the user to confirm a discarded empty note, on the rule in AMB-27601.
  - 7. A user who writes a note after discarding an empty one sees one note, on the rule in AMB-27600.
- **Data:** the user's own notes.
- **API and events:** none.
- **UI:** the note screen; states: empty note.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own notes.
- **Dependencies:** AMB-27600.
- **Acceptance:**
  - [ ] Nothing saved empty.
  - [ ] No blank line.
  - [ ] No note on open and close.
  - [ ] No confirmation asked.
  - [ ] One note after a discard.
- **Test plan:** unit (empty path), manual script (open the note screen and close it without writing).
- **Sources:** our design.
- **Baseline:** no rule covers a note with no words at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27602 A note the user writes about a scene

- **Parent / sub-features:** child of AMB-27600, children AMB-27602.1 (the scene note), AMB-27602.2 (the user), AMB-27602.3 (limits)
- **What it does:** Attaches a note to the scene a session played, and never copies the note into the scene itself.
- **Rules and edge cases:**
  - 1. A note about a scene names the scene it belongs to, on the rule in AMB-27600.
  - 2. The app never writes a note into the scene's own layers, on the rule in AMB-27604.
  - 3. A user who writes a note about a scene sees the scene's own name beside it, on the rule in AMB-27602.
  - 4. The app never shows a note about a scene to another person who plays it, on the rule in AMB-27604.
  - 5. A user who plays the scene again sees the earlier note beside it, on the rule in AMB-27600.
  - 6. The app never counts a note about a scene as a rating, on the rule in AMB-27602.
  - 7. A user who removes the scene keeps their own notes about it, on the rule in AMB-5800.
- **Data:** the note and the scene it names.
- **API and events:** none.
- **UI:** the note screen; states: note about a scene.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own notes.
- **Dependencies:** AMB-27600.
- **Acceptance:**
  - [ ] Scene named.
  - [ ] Nothing written into the scene.
  - [ ] Notes private.
  - [ ] Notes kept after a removal.
  - [ ] Not a rating.
- **Test plan:** unit (scene note path), manual script (write a note about a scene and play it again).
- **Sources:** our design.
- **Baseline:** no rule covers a note the user writes about a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27603 A note the user takes out of the app

- **Parent / sub-features:** child of AMB-27600, children AMB-27603.1 (the export), AMB-27603.2 (the user), AMB-27603.3 (limits)
- **What it does:** Copies the user's own notes out as text they hold, and never sends them anywhere else.
- **Rules and edge cases:**
  - 1. A user copies their own notes out as plain text, on the rule in AMB-16100.
  - 2. The app never sends notes to another service, on the rule in AMB-27604.
  - 3. A user who copies notes out sees what will be copied first, on the rule in AMB-27603.
  - 4. The app never adds the user's own record figures to a copy of their notes, on the rule in AMB-27603.
  - 5. A user who copies notes from two sessions sees both with their dates, on the rule in AMB-27600.
  - 6. The app never deletes the notes it copied, on the rule in AMB-27604.
  - 7. A user who copies notes out on a phone sees text they can paste, on the rule in AMB-27603.
- **Data:** the user's own notes.
- **API and events:** none.
- **UI:** the notes list; states: copied out.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own notes.
- **Dependencies:** AMB-27600.
- **Acceptance:**
  - [ ] Plain text out.
  - [ ] Nothing sent elsewhere.
  - [ ] Preview first.
  - [ ] Notes kept.
  - [ ] Text pastes on a phone.
- **Test plan:** unit (export path), manual script (copy notes from two sessions out).
- **Sources:** our design.
- **Baseline:** no rule covers a note the user takes out of the app at commit 37105ab.
- **Arabic and RTL:** Copied notes keep each note's own direction, and a right to left note is not reordered on the way out.

### AMB-27604 What a note never changes

- **Parent / sub-features:** child of AMB-27600, children AMB-27604.1 (the limits), AMB-27604.2 (the user), AMB-27604.3 (limits)
- **What it does:** Keeps a note the user's own words beside a session, and never a change to the session, the scene, or the record's own figures.
- **Rules and edge cases:**
  - 1. A note never changes the session's own length or its stretch, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. A note never changes the scene or its layers, on the rule in AMB-200.
  - 3. A note never changes the user's own record figures, on the rule in AMB-15603.
  - 4. A note never changes another person's own notes, on the rule in AMB-27600.
  - 5. A note never changes the app's own break setting, on the rule in AMB-8600.
  - 6. A note never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A note never changes what the app stores about the scene, on the rule in AMB-27602.
- **Data:** none.
- **API and events:** none.
- **UI:** the note screen; states: any note.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own notes.
- **Dependencies:** AMB-27600.
- **Acceptance:**
  - [ ] Session kept.
  - [ ] Scene kept.
  - [ ] Record figures kept.
  - [ ] Others' notes kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change beyond the note), manual script (write a note and compare the record and the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a note never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
