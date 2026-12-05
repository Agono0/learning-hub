# 08.96 Ambient focus: a note on a session

**Status:** reachable - `apps/web/src/components/focus/FocusLifecycle.tsx` exists and the import graph reaches it; `packages/core/tests/session-notes.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus/session-record.ts`, `packages/core/src/focus/session-notes.ts`, `apps/web/src/components/focus/SessionNotes.tsx` and `apps/web/src/server/handlers/session-notes/route.ts`. Corrected 2026-12-02: every baseline here denied that a note exists, and a note is built end to end; each now names what is there. The record view is AMB-9100; the session itself is AMB-2000.

### AMB-9500 Writing a note after a session

- **Parent / sub-features:** child of AMB-9100, children AMB-9500.1 (where), AMB-9500.2 (length), AMB-9500.3 (limits)
- **What it does:** Lets a user put one short line against a finished session, on the record view and nowhere else.
- **Rules and edge cases:**
  - 1. A note is written after a session ends, from the record view, and the app never asks for one when a session ends.
  - 2. A note holds at most two hundred characters and one line, and a longer note is cut at the field's edge rather than saved.
  - 3. A note belongs to one session and never to a day, a scene or a habit.
  - 4. The app never starts a note field open on the record view and never shows an empty note as a prompt.
  - 5. A session with no note draws no note line in the record, rather than a line saying there is none.
  - 6. A note is saved as the user leaves the field, and the app never asks the user to save it.
  - 7. A note can be changed or cleared later, and clearing it removes the line from the record.
- **Data:** session note.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] Written after the session.
  - [ ] Two hundred characters, one line.
  - [ ] Belongs to one session.
  - [ ] No prompt when empty.
  - [ ] Cleared note removes the line.
- **Test plan:** unit (note length, note per session), check the record view with and without a note.
- **Sources:** our design.
- **Baseline:** `[~]` A session carries a note today: `noteId` on the record (`packages/core/src/focus/session-record.ts:47`), posted as a note or a reflection to `/api/session-notes` and linked back with a PATCH to `/api/sessions/{id}` (`apps/web/src/components/focus/FocusLifecycle.tsx:398-399`). The writing happens the other way round from this entry: the in-session panel posts during the session with a generated id and no session id (`FocusLifecycle.tsx:690-697`), and the end reflection posts with `sessionId: recordId` (`:846-850`). The field takes `NOTE_MAX_CHARS` 2000 (`packages/core/src/focus/session-notes.ts:14`), not two hundred, and nothing draws a note on the record view's session line.
- **Arabic and RTL:** The field takes the direction of the text the user types.

### AMB-9501 A note that says too much

- **Parent / sub-features:** child of AMB-9500, children AMB-9501.1 (what is kept), AMB-9501.2 (shared record), AMB-9501.3 (limits)
- **What it does:** Keeps a note private to the user and out of anything the app shares or speaks.
- **Rules and edge cases:**
  - 1. A note is never read aloud, at the end of a session or anywhere else, on the rule in AMB-9204.
  - 2. A note never appears on a shared page, in a marketplace listing or in a design.
  - 3. The app never sends a note to a service and never uses it to sort or summarise the record.
  - 4. A note is not searchable from the marketplace or from a page's find; it is found in the record view and by search across the user's own notes, since a list of notes a user cannot search defeats the reason for keeping them.
  - 5. The app never shows a note to a person the user shares a page with, even where they share the page the session happened on.
  - 6. A note's words never become a page's block, and the app offers no way to turn one into the other.
  - 7. Where a user deletes a session from the record, its note goes with it and is not kept anywhere.
- **Data:** session note.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9500.
- **Acceptance:**
  - [ ] Never spoken.
  - [ ] Never shared.
  - [ ] Nothing sent to a service.
  - [ ] Found in the record and by search.
  - [ ] Deleted with the session.
- **Test plan:** unit (share a page, read the shared copy), check the note's fields on delete.
- **Sources:** our design.
- **Baseline:** `[~]` Notes are stored against a session and read back only by the notes list (`apps/web/src/components/focus/SessionNotes.tsx:304`), nothing speaks them, nothing shares them, and the record's export carries none of them (`EXPORT_FIELDS`, `packages/core/src/focus/session-history.ts:125`). Rule 4 does not hold as written: the notes list has a search box that queries the API across every note (`SessionNotes.tsx:304,365-369`), so a note is found outside the record view.
- **Arabic and RTL:** Direction independent.

### AMB-9502 A note on a session stopped early

- **Parent / sub-features:** child of AMB-9500, children AMB-9502.1 (kept), AMB-9502.2 (no note), AMB-9502.3 (limits)
- **What it does:** Keeps a note where the user wrote it, whatever the session's length came to.
- **Rules and edge cases:**
  - 1. A session stopped after a minute keeps its note, since the note is the user's words and not a reward for finishing.
  - 2. A session stopped in its first minute, which AMB-9303 leaves out of the record, takes no note, since there is no session line to hold it.
  - 3. A note on a short session draws as any note does and is never marked as belonging to a short one.
  - 4. The app never counts notes and never shows how many sessions carry one.
  - 5. A note survives a scene change, a break and the app going to the background.
  - 6. A note written on a session and then undone by deleting the session is gone, as AMB-9501 says.
  - 7. The app never fills a note from a page's title, a task or a habit, and the user types every word.
- **Data:** session note.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9500.
- **Acceptance:**
  - [ ] Short sessions keep notes.
  - [ ] First minute sessions take none.
  - [ ] Notes never counted.
  - [ ] Survives scene change and background.
  - [ ] Never filled by the app.
- **Test plan:** unit (note on a stopped session, note on a first minute session), device check after backgrounding.
- **Sources:** our design.
- **Baseline:** `[~]` A note attaches to a session id and carries no length or completion condition (`packages/core/src/focus/session-notes.ts:25-36`), so a short session's note is kept as any other, and the in-session panel keys each note to the running session's start (`FocusLifecycle.tsx:688`). Nothing counts notes and nothing shows how many sessions carry one. `buildSessionNote` (`session-notes.ts:48`) shapes a note and has no caller outside its test, so the first-minute rule this entry describes has nothing behind it either way.
- **Arabic and RTL:** Direction independent.

### AMB-9503 The record with a long note

- **Parent / sub-features:** child of AMB-9500, children AMB-9503.1 (drawing), AMB-9503.2 (many notes), AMB-9503.3 (limits)
- **What it does:** Keeps a record of many sessions readable when some carry notes.
- **Rules and edge cases:**
  - 1. A note draws under its session's line in the record and never pushes the session's length out of view.
  - 2. A note longer than one line on a narrow screen is cut with a mark, and opening the session shows it whole.
  - 3. The app never shows notes for more than one day at a time, since the record is read a day at a time.
  - 4. A day with twenty notes draws them all, and the app never collapses them behind a control.
  - 5. The app never shows a note on the record's summary line for a day.
  - 6. A note's words are drawn as the user wrote them, with their line breaks removed and their direction kept.
  - 7. Where a user scrolls past a day, the app keeps the day's notes with it and never moves one to the next day.
- **Data:** sessions, notes.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9500.
- **Acceptance:**
  - [ ] Note under its session.
  - [ ] Cut with a mark, whole when opened.
  - [ ] One day at a time.
  - [ ] No collapsing.
  - [ ] Direction kept.
- **Test plan:** visual check of a day with twenty notes on a phone, unit (cut and open).
- **Sources:** our design.
- **Baseline:** `[~]` Notes are drawn in a flat list, newest first, with the searched words marked and an unattached note shown with no session link (`SessionNotes.tsx:287-289`), not under a session's line in the record: `SessionHistory.tsx` draws no note at all. The list is mounted at `FocusLifecycle.tsx:930`, so it is the second block on the focus page rather than part of the record's day. The cut-with-a-mark behaviour and the one-day-at-a-time rule have nothing behind them.
- **Arabic and RTL:** Notes in Arabic draw right to left under their session line.

### AMB-9504 What a note does not become

- **Parent / sub-features:** child of AMB-9500, children AMB-9504.1 (no summary), AMB-9504.2 (no export), AMB-9504.3 (limits)
- **What it does:** Keeps notes as the user's own lines and stops the app from building anything out of them.
- **Rules and edge cases:**
  - 1. The app never summarises notes, never groups them and never draws a word cloud or a count of what they say.
  - 2. Notes are not part of the record's export, as AMB-9800 sets that out, since the export is lengths and scenes.
  - 3. The app never searches notes across days and offers no find for them.
  - 4. A note never changes a session's length, its scene or its place in the day's total.
  - 5. The app never shares a note with a person, and there is no control that would.
  - 6. No copy calls a note a journal entry, since the journal is a separate thing a user keeps.
  - 7. The help states in one sentence that a note is a line the user writes against a session and nobody else reads.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9500.
- **Acceptance:**
  - [ ] No summary or grouping.
  - [ ] Not exported.
  - [ ] No cross day search.
  - [ ] Length untouched.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the export's fields and that no note search path exists.
- **Sources:** our design.
- **Baseline:** `[~]` The field exists and notes are stored, so the risk this entry guards is live rather than absent: nothing summarises or groups notes, `buildSessionNote` has no caller, and the record's `EXPORT_FIELDS` carries none of them. Rule 3 does not hold, because the notes list searches the text (`SessionNotes.tsx:304`); rule 2 holds, since nothing outside the notes API receives a note.
- **Arabic and RTL:** The sentence is translated.
