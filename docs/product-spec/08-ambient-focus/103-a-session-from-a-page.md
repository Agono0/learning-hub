# 08.103 Ambient focus: a session started from a page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and the designer routes under `apps/web/app/`. A page's blocks are DSG-7000; starting by voice is AMB-9300.

### AMB-10200 Starting a session from a page

- **Parent / sub-features:** child of AMB-2000, children AMB-10200.1 (the control), AMB-10200.2 (the length), AMB-10200.3 (limits)
- **What it does:** Lets a user start a session while looking at a page, without leaving the page.
- **Rules and edge cases:**
  - 1. The page header offers one control to start a session, and the session runs while the page stays on screen.
  - 2. The session starts at the app's own length, and the control offers no length choice beyond one press and hold.
  - 3. The app never opens the session screen over the page, and the session's time shows in the page's header.
  - 4. The app never starts a session from a block's words and never reads a length out of a page.
  - 5. A session started from a page is recorded as any session is, with the page's name kept in its note where the user writes one.
  - 6. Where a page is shared with the user and not theirs, the control is absent, since a session belongs to the reader's own app.
  - 7. The app never starts a session for a reader on the owner's behalf.
- **Data:** session.
- **API and events:** none.
- **UI:** the page header.
- **Repo placement:** designer routes, session state.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Control in the page header.
  - [ ] Page stays on screen.
  - [ ] Time in the header.
  - [ ] Recorded as any session.
  - [ ] Absent on a shared page.
- **Test plan:** device check of a session from a page, check the record afterwards.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions and the designer's page header offers no session control.
- **Arabic and RTL:** The header mirrors and the time reads in the device's digits.

### AMB-10201 A page edited during a session

- **Parent / sub-features:** child of AMB-10200, children AMB-10201.1 (editing), AMB-10201.2 (the chime), AMB-10201.3 (limits)
- **What it does:** Keeps a session running while the user writes on the page it started from.
- **Rules and edge cases:**
  - 1. A user can edit the page during a session, and the session keeps running with its time in the header.
  - 2. The app never pauses a session because the user typed and never restarts its clock on an edit.
  - 3. The end chime plays while the page is open, and the app never opens the session screen to say the session ended.
  - 4. The end sentence, where it is spoken, plays over the page as it would over the session screen.
  - 5. A session that ends while the page is being scrolled says nothing on screen beyond the header's change.
  - 6. The app never blocks an edit because a session runs and never dims the page.
  - 7. A session stopped from the page's header ends as any session does, on the rule in AMB-9202.
- **Data:** session.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes, session state.
- **Dependencies:** AMB-10200.
- **Acceptance:**
  - [ ] Editing does not pause.
  - [ ] Clock never restarts.
  - [ ] Chime plays over the page.
  - [ ] No session screen opens.
  - [ ] Editing never blocked.
- **Test plan:** device check of an edit during a session, unit (clock through an edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no session runs from a page today.
- **Arabic and RTL:** Direction follows the page.

### AMB-10202 A page closed during a session

- **Parent / sub-features:** child of AMB-10200, children AMB-10202.1 (leaving), AMB-10202.2 (the record), AMB-10202.3 (limits)
- **What it does:** Decides whether closing the page ends the session.
- **Rules and edge cases:**
  - 1. Closing the page does not end the session, and the app shows the session on its own screen after the page goes.
  - 2. The app never ends a session because a page was closed and never asks whether to end it.
  - 3. A session keeps its time across the page closing, since its start is what the clock reads from.
  - 4. A user who closes the page and leaves the app keeps the session running, on the rule in AMB-9701 for a session in the background.
  - 5. The record names the page the session started from, where the user wrote a note, and never otherwise.
  - 6. The app never reopens the page when the session ends.
  - 7. The app never keeps a page open in the background to hold a session.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-10200.
- **Acceptance:**
  - [ ] Closing does not end it.
  - [ ] Time kept.
  - [ ] Runs in the background.
  - [ ] Page not reopened.
  - [ ] No question asked.
- **Test plan:** device check of closing the page mid session, check the record.
- **Sources:** our design.
- **Baseline:** `[ ]` no session runs from a page today.
- **Arabic and RTL:** Direction independent.

### AMB-10203 A page that holds a session's note

- **Parent / sub-features:** child of AMB-10200, children AMB-10203.1 (the note), AMB-10203.2 (the page's words), AMB-10203.3 (limits)
- **What it does:** Keeps a session's note on the session, even when the session started from a page with words of its own.
- **Rules and edge cases:**
  - 1. A session started from a page takes a note as any session does, on the rule in AMB-9500, and the note never lands on the page.
  - 2. The app never copies a page's words into a session's note and never fills a note from the page.
  - 3. A page's blocks never show a session's time, its note or its scene.
  - 4. The app never writes a session's time into the page it started from, and the header's time goes when the session ends.
  - 5. Where a user wants a session's time on the page, the app offers no way to put it there.
  - 6. The app never links a page's block to a session and never marks a block as worked on.
  - 7. The app never counts the sessions a page started and never shows that count anywhere.
- **Data:** session, page.
- **API and events:** none.
- **UI:** the record view, the page grid.
- **Repo placement:** session record.
- **Dependencies:** AMB-10200.
- **Acceptance:**
  - [ ] Note stays on the session.
  - [ ] No page words in a note.
  - [ ] Nothing of the session on the page.
  - [ ] No link between a block and a session.
  - [ ] No count of sessions per page.
- **Test plan:** unit (note after a page session), check the page's blocks.
- **Sources:** our design.
- **Baseline:** `[ ]` no session note exists and no session starts from a page.
- **Arabic and RTL:** Direction independent.

### AMB-10204 What a page session does not become

- **Parent / sub-features:** child of AMB-10200, children AMB-10204.1 (no timer block), AMB-10204.2 (no sharing), AMB-10204.3 (limits)
- **What it does:** Keeps the app from growing a timer block or a page that runs someone else's session.
- **Rules and edge cases:**
  - 1. A page holds no timer block and no block that counts time, and the app offers no such block kind.
  - 2. A design from the marketplace never starts a session and never carries a length, on the rule in AMB-9903.
  - 3. A reader of a shared page never starts a session on the owner's app, and no session belongs to a page's owner.
  - 4. The app never shows a page's readers how long the owner worked on it.
  - 5. The app never counts a session as an edit to the page and never writes a session into the page's history.
  - 6. No copy calls a page a workspace or a study board.
  - 7. The help states in one sentence that a session can start from a page and belongs to the person who started it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10200.
- **Acceptance:**
  - [ ] No timer block.
  - [ ] No session from a design.
  - [ ] Sessions belong to a person.
  - [ ] No time shown to readers.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no timer block kind exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no timer block kind and no page session exist.
- **Arabic and RTL:** The sentence is translated.
