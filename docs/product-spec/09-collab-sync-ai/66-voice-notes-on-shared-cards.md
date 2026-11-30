# 09.66 Voice notes on shared cards

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (noteBullets with `cardId`), COL-460 to COL-465 (attachment collaboration) and `apps/web/public/sw.js`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A member attaches a short recording to a shared card, such as a pronunciation.

### COL-690 Recording a note

- **Parent / sub-features:** parent COL-460, children COL-690.1 to COL-690.2
- **What it does:** A member records a short audio note on a card.
- **Rules and edge cases:**
  1. A note is at most 60 seconds and 2 MB (proposal).
  2. One member can have at most 3 notes per card (proposal).
  3. Only members with comment access can record.
  4. The microphone is used only while the record control is held or toggled on.
  5. A note shows its author and time.
  6. A test asserts the duration and size caps.
- **Data:** voice note rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/cards/:id/voice`; event `voice.created`.
- **UI:** a record control on a card.
- **Repo placement:** `packages/core/src/voice/note.ts` (new).
- **Dependencies:** COL-460
- **Acceptance:**
  - [ ] Caps hold.
  - [ ] Permission is checked.
  - [ ] Mic is used only on demand.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No voice note exists.
- **Arabic and RTL:** The player and controls mirror in RTL.

### COL-691 Playing a note

- **Parent / sub-features:** parent COL-690, children COL-691.1 to COL-691.2
- **What it does:** States playback rules.
- **Rules and edge cases:**
  1. Playback never starts on its own.
  2. Notes play one at a time; starting one stops another.
  3. Playback works offline once cached.
  4. Speed choices are 0.75, 1 and 1.25 (proposal).
  5. A failed audio shows an error and the card stays usable.
  6. A test asserts the one-at-a-time rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a play control and speed menu.
- **Repo placement:** `packages/core/src/voice/play.ts` (new).
- **Dependencies:** COL-690
- **Acceptance:**
  - [ ] No autoplay.
  - [ ] One at a time.
  - [ ] Errors do not block.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No playback exists.
- **Arabic and RTL:** The seek bar fills from the start side.

### COL-692 Who can hear a note

- **Parent / sub-features:** parent COL-690, children COL-692.1 to COL-692.2
- **What it does:** States visibility.
- **Rules and edge cases:**
  1. A note is visible to everyone with read access to the deck.
  2. A member can delete their own note; editors can delete any.
  3. A note on a shared deck copy stays with the original only.
  4. Guests cannot hear notes.
  5. A deck share link never carries notes unless the owner chooses.
  6. A test asserts the copy and link exclusions.
- **Data:** none.
- **API and events:** none.
- **UI:** a delete action.
- **Repo placement:** `packages/core/src/voice/visibility.ts` (new).
- **Dependencies:** COL-690, COL-165
- **Acceptance:**
  - [ ] Read access plays.
  - [ ] Copies carry none.
  - [ ] Links carry none by default.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No visibility rule exists.
- **Arabic and RTL:** None.

### COL-693 Transcripts

- **Parent / sub-features:** parent COL-690, children COL-693.1 to COL-693.2
- **What it does:** States optional text for a note.
- **Rules and edge cases:**
  1. A transcript is created only when the member turns it on for that note.
  2. Transcripts are produced with free or local tools only.
  3. A transcript is editable by the author.
  4. Transcripts are searchable (COL-430).
  5. A failed transcript leaves the note unchanged.
  6. A test asserts the opt-in and the failure path.
- **Data:** a transcript field.
- **API and events:** none.
- **UI:** a transcript toggle.
- **Repo placement:** `packages/core/src/voice/transcript.ts` (new).
- **Dependencies:** COL-690, COL-430
- **Acceptance:**
  - [ ] Opt-in only.
  - [ ] Free or local tools only.
  - [ ] Failure is harmless.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No transcript exists.
- **Arabic and RTL:** Transcripts keep language and direction of the speech.

### COL-694 Safety and reports

- **Parent / sub-features:** parent COL-690, children COL-694.1 to COL-694.2
- **What it does:** States moderation.
- **Rules and edge cases:**
  1. A note can be reported through moderation (COL-250).
  2. A reported note is hidden from non-editors until reviewed.
  3. The author is told once when a note is hidden.
  4. Editors can restore a note.
  5. Content safety filtering applies to transcripts (`filterContentSafety`).
  6. A test asserts the hide on report.
- **Data:** none.
- **API and events:** none.
- **UI:** a report action.
- **Repo placement:** `packages/core/src/voice/safety.ts` (new).
- **Dependencies:** COL-690, COL-250
- **Acceptance:**
  - [ ] Reports hide notes.
  - [ ] Author told once.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `filterContentSafety` exists in `packages/core/src/online/index.ts` for text.
- **Arabic and RTL:** The notice is Arabic-ready.

### COL-695 Storage and retention

- **Parent / sub-features:** parent COL-690, children COL-695.1 to COL-695.2
- **What it does:** States limits and cleanup.
- **Rules and edge cases:**
  1. Notes count toward the workspace quota (COL-242).
  2. Deleting a card moves its notes to trash with it (HIS-194).
  3. Notes are never kept after final deletion.
  4. Owners see total audio size, not content.
  5. A workspace can switch voice notes off.
  6. A test asserts the quota count.
- **Data:** none.
- **API and events:** none.
- **UI:** a size figure in settings.
- **Repo placement:** `packages/core/src/voice/storage.ts` (new).
- **Dependencies:** COL-690, COL-242, HIS-194
- **Acceptance:**
  - [ ] Quota counts notes.
  - [ ] Off switch works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No voice storage rule exists.
- **Arabic and RTL:** None.
