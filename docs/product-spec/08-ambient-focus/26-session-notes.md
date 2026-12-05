# 08.26 Ambient focus: session notes and reflection

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-notes-list.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/app/journal/page.tsx` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. Notes are the user's own writing and are never scored, analysed or shared without the user's action.

### AMB-2600 A note during a session

- **Parent / sub-features:** child of AMB-500, children AMB-2600.1 (capture), AMB-2600.2 (storage), AMB-2600.3 (limits)
- **What it does:** Lets a user write a short note mid session without leaving the focus view or breaking the session, and keeps it attached to that session.
- **Rules and edge cases:**
  - 1. A note is opened by one keystroke or one tap and closes with escape, without pausing the timer.
  - 2. The note field is plain text, up to 2000 characters, with no formatting toolbar.
  - 3. Notes are saved locally on every pause in typing and synced when the session ends, so a crash loses at most a few seconds.
  - 4. A note belongs to the session and carries its time offset from session start.
  - 5. Multiple notes per session are allowed and each keeps its own offset.
  - 6. Notes are not shown in the ambient scene, on a shared display or in a room (AMB-2200).
  - 7. A note written during a break is attached to the break, marked as such, not to the work interval.
- **Data:** note text, session id, offset, break flag.
- **API and events:** none.
- **UI:** a note panel over the focus view.
- **Repo placement:** focus page, notes store.
- **Dependencies:** AMB-500.
- **Acceptance:**
  - [ ] Opens without pausing the timer.
  - [ ] Saves locally on pause in typing.
  - [ ] Offset recorded per note.
  - [ ] Never shown on shared surfaces.
- **Test plan:** integration (write a note mid session), failure test (kill the app mid note), manual script (write during a break).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/note-capture.ts` holds the note opened in one action without pausing the timer and closed with escape, the 2000 character limit with the limit stated on refusal, the local save on every typing pause with a per note offset from session start, the break flag and target, the exclusion from the ambient scene, a shared display and a room, and the sync at session end; the note panel and the notes store are not built.
- **Arabic and RTL:** The note field follows the note's own direction with per paragraph detection; the panel mirrors.

### AMB-2601 The end of session reflection, and it being optional

- **Parent / sub-features:** child of AMB-2600, children AMB-2601.1 (prompt), AMB-2601.2 (skip), AMB-2601.3 (no pressure)
- **What it does:** Offers one optional line at the end of a session, which can be skipped with no consequence and never appears twice.
- **Rules and edge cases:**
  - 1. The prompt is a single field, one sentence of guidance, and a save action.
  - 2. Skipping is a first class action, keyboard reachable, and records nothing about having skipped.
  - 3. The prompt appears once per session and never again for that session, even on reopen.
  - 4. Turning reflections off in settings means the prompt never appears and no setting is asked again.
  - 5. The prompt never asks for a rating, a mood score or a number.
  - 6. Nothing about the reflection affects the session record, stats or streaks.
  - 7. The prompt auto dismisses after 60 seconds with no input, saving nothing.
- **Data:** reflection text, session id, or nothing when skipped.
- **API and events:** none.
- **UI:** one field on the session end screen.
- **Repo placement:** session end screen.
- **Dependencies:** AMB-2600, AMB-1600.
- **Acceptance:**
  - [ ] Skip is first class and unrecorded.
  - [ ] Once per session.
  - [ ] No rating or score.
  - [ ] Auto dismiss saves nothing.
- **Test plan:** UI (skip path), unit (once per session), time travel test (auto dismiss).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/reflection.ts` holds the single field with a first class skip that records nothing, once per session even on reopen, reflections off meaning never asked, no rating or mood score, no effect on the record, stats or streaks, and the 60 second auto dismiss that saves nothing; the session end screen prompt is not built.
- **Arabic and RTL:** Prompt and guidance translated; the field follows its own direction.

### AMB-2602 Reading a past session's notes

- **Parent / sub-features:** child of AMB-2600, children AMB-2602.1 (list), AMB-2602.2 (search), AMB-2602.3 (edit)
- **What it does:** Makes past notes findable by date and text, so a session record is useful later instead of being written once and lost.
- **Rules and edge cases:**
  - 1. Notes are listed newest first with the session date, length and the note's offset.
  - 2. Search matches note text and reflection text, with the matched words highlighted.
  - 3. A note can be edited after the fact, and the edit is marked with the edit time, not silently rewritten.
  - 4. A note can be deleted, and deletion is immediate with no confirmation for a single note, with undo offered for 10 seconds.
  - 5. Notes from a session that was discarded are kept and marked as unattached rather than deleted.
  - 6. Notes are never merged across sessions automatically.
  - 7. Notes are exported only as part of a full data export, never as a separate shareable list.
- **Data:** note records with edit times.
- **API and events:** none.
- **UI:** a notes list with search and an editor.
- **Repo placement:** notes list, search.
- **Dependencies:** AMB-2600.
- **Acceptance:**
  - [ ] Newest first with offsets.
  - [ ] Search across notes and reflections.
  - [ ] Edit time recorded.
  - [ ] Undo window on delete.
- **Test plan:** integration (edit and read back), UI (undo delete), search test.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/notes-list.ts` holds the newest first list with session date, length and offset, search across note and reflection text with the match position, an edit marked with its time, deletion with no confirmation and a 10 second undo, a discarded session's notes kept and marked unattached, no merging across sessions, and no separate shareable export; the notes list and editor screens are not built.
- **Arabic and RTL:** Search folds Arabic variants (MKT-2200 rules applied locally); the list mirrors; dates locale formatted.

### AMB-2603 Notes and the subject being studied

- **Parent / sub-features:** child of AMB-2600, children AMB-2603.1 (link), AMB-2603.2 (no auto), AMB-2603.3 (limits)
- **What it does:** Lets a note be attached to a deck, course or reading the session was for, so notes gather around the subject instead of only around the clock.
- **Rules and edge cases:**
  - 1. If a session was started from a deck, course or reading, a note can be attached to it with one action, and the attach is suggested but never automatic.
  - 2. A note with no subject stays session only and is never guessed onto a subject from keywords.
  - 3. An attached note appears in that subject's own view, read only, with a link back to the session.
  - 4. Detaching a note leaves it attached to the session.
  - 5. A subject that is deleted leaves its notes attached to their sessions, with the subject name kept as text.
  - 6. Attaching a note to a subject the user cannot edit is allowed, because a note is the user's own record.
  - 7. Notes are never attached to another person's subject without the user doing it explicitly.
- **Data:** optional subject reference per note.
- **API and events:** none.
- **UI:** an attach action on the note.
- **Repo placement:** notes store, subject views.
- **Dependencies:** AMB-2600.
- **Acceptance:**
  - [ ] Attach suggested, never automatic.
  - [ ] No keyword inference.
  - [ ] Deleted subject leaves the name as text.
  - [ ] Works on read only subjects.
- **Test plan:** integration (attach and read from the subject view), unit (deleted subject case).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/note-subject.ts` holds the attach offered from a subject session and never automatic, no keyword guessing, an attach allowed on a read only subject, the read only subject view entry with a link back, detaching that leaves the note on its session, a deleted subject keeping its name as text, and no attach to another person's subject without the user doing it; the subject views are not built.
- **Arabic and RTL:** Subject names keep their own direction; the attach action label is translated.

### AMB-2604 Notes offline and on a second device

- **Parent / sub-features:** child of AMB-2600, children AMB-2604.1 (offline), AMB-2604.2 (conflict), AMB-2604.3 (no loss)
- **What it does:** Keeps notes safe when the network is off or the same note is edited on two devices, with conflicts surfaced instead of silently resolved.
- **Rules and edge cases:**
  - 1. Notes are written locally first and queued for sync, so a note never needs the network to save.
  - 2. A note edited on two devices keeps both versions: the newer is shown and the older is offered as a conflict copy with its own timestamp.
  - 3. A conflict copy is never deleted automatically; the user dismisses it.
  - 4. Sync is per note, not per session, so one conflicted note does not block others.
  - 5. A queued note that has not synced for 7 days shows a sync warning in the notes list.
  - 6. Deleting a note offline queues the deletion and the note stays visible until the deletion syncs, marked as pending.
  - 7. No note content is ever dropped to resolve a conflict.
- **Data:** local note store, sync queue, conflict copies.
- **API and events:** note sync.
- **UI:** sync state per note, conflict copy banner.
- **Repo placement:** notes store, sync.
- **Dependencies:** AMB-2600, AMB-2300.
- **Acceptance:**
  - [ ] Local first write.
  - [ ] Both versions kept on conflict.
  - [ ] Per note sync.
  - [ ] Nothing dropped.
- **Test plan:** offline test (write then reconnect), two device test (edit the same note), unit (conflict copy naming).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/note-sync.ts` holds the local first write and queue, both versions kept on a conflict with the newer shown and the older offered as a conflict copy, per note sync, a conflict copy never deleted by the app, the 7 day sync warning, an offline delete kept visible and pending, and no content dropped; the sync transport is not built.
- **Arabic and RTL:** Conflict copy labels translated; timestamps locale formatted.

### AMB-2605 Notes on a shared or borrowed device

- **Parent / sub-features:** child of AMB-2600, children AMB-2605.1 (local only), AMB-2605.2 (clear), AMB-2605.3 (limits)
- **What it does:** Makes sure a note written on a shared display or a borrowed device is not left behind for the next person.
- **Rules and edge cases:**
  - 1. On a device marked as shared, notes are written to a session scoped store that is cleared when the session ends.
  - 2. A shared device never stores notes in the synced store unless the user signs in and explicitly keeps them.
  - 3. Clearing happens on session end, on sign out, and on a manual clear action that is always visible.
  - 4. The clear action removes note text from local storage and reports that it did, without claiming to erase backups that do not exist.
  - 5. A note kept from a shared device is marked with the device label so the user knows where it came from.
  - 6. Shared device mode also hides past notes from the list, showing only the current session.
  - 7. The mode never shows a count or preview of another person's notes.
- **Data:** shared device flag, session scoped note store.
- **API and events:** none.
- **UI:** a shared device toggle, a clear action.
- **Repo placement:** notes store, device settings.
- **Dependencies:** AMB-2600, AMB-2200.
- **Acceptance:**
  - [ ] Session scoped store on shared devices.
  - [ ] Cleared on end, sign out and manual clear.
  - [ ] Past notes hidden.
  - [ ] No preview of others' notes.
- **Test plan:** manual script (write a note on a shared device, end the session, check storage), unit (clear path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/shared-device-notes.ts` holds the session scoped store, no sync without a sign in and an explicit keep, clearing on session end, sign out and the manual action, a clear that reports only what it removed, past notes hidden so only the current session shows, and no count or preview of another person's notes; the shared device toggle and the device settings are not built.
- **Arabic and RTL:** Toggle and clear labels translated; the note field follows its own direction.

### AMB-2606 What notes are not

- **Parent / sub-features:** child of AMB-2600, children AMB-2606.1 (no analysis), AMB-2606.2 (no sharing), AMB-2606.3 (review)
- **What it does:** States that notes are the user's private writing, not training data, not a mood measure and not something the app reads to change its behaviour.
- **Rules and edge cases:**
  - 1. Note text is never analysed for sentiment, mood, topics or quality, and no model processes it.
  - 2. Notes are never used to compute a score, streak, insight or recommendation.
  - 3. Notes are never shared, posted or sent anywhere without an explicit user action on that note.
  - 4. The app makes no claim that writing notes improves focus or memory.
  - 5. Note text is not included in any aggregate statistic, including word counts.
  - 6. The help text says plainly where notes are stored and that they stay the user's.
  - 7. A test asserts no analytics event carries note text.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in the notes list header.
- **Repo placement:** notes store, strings file.
- **Dependencies:** AMB-2600.
- **Acceptance:**
  - [ ] No analysis of any kind.
  - [ ] No claim about benefit.
  - [ ] No event carries note text.
  - [ ] Storage stated plainly.
- **Test plan:** review (no model call touches notes), unit (event payload test), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/notes/notes-statement.ts` holds no analysis of any kind, no score, streak, insight or recommendation reading a note, no sharing without an action on that note, no benefit claim, no aggregate including note text or word counts, the storage sentence, and an event payload that carries no note text; the notes list header copy is not built.
- **Arabic and RTL:** The two sentences are translated with the same restraint; no new promise is added.
