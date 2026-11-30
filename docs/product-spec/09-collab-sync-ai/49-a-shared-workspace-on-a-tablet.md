# 09.49 A shared workspace on a tablet

Repo facts checked at commit 37105ab against `apps/web/src/server/handlers/push/route.ts`, `apps/web/public/sw.js`, COL-190 to COL-195 (bounds per surface, presence, long threads, many pages, memory, slow surfaces), COL-082 (rooms and live sessions), COL-470 (a shared workspace on a second device). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A tablet sits between a phone and a laptop: a large screen with touch, often shared physically with another person, sometimes mounted in a room. The shared surfaces have not been stated for it. These entries state them.

### COL-520 Two people reading one tablet

- **Parent / sub-features:** parent COL-190, children COL-520.1 to COL-520.3
- **What it does:** States what happens when two people look at one signed-in tablet.
- **Rules and edge cases:**
  1. Presence shows one member, because one session is open.
  2. A comment typed by the second person is attributed to the signed-in member, and nothing warns about that.
  3. A guest link opened in a private tab on the same tablet is a separate session with no member identity.
  4. Signing out on the tablet ends both the member session and any guest link opened in a normal tab.
  5. A room session started from the tablet shows the signed-in member only (COL-082).
  6. A test asserts the single presence row and the attribution.
- **Data:** none.
- **API and events:** none.
- **UI:** the account menu states the signed-in member on every screen.
- **Repo placement:** `packages/core/src/surfaces/tablet-sharing.ts` (new).
- **Dependencies:** COL-190, COL-470, COL-082.
- **Acceptance:**
  - [ ] Presence shows one member.
  - [ ] Comments are attributed to the signed-in member.
  - [ ] A guest link is a separate session.
  - [ ] Sign-out ends both.
- **Test plan:** unit tests per rule; a guest-tab test.
- **Sources:** none external.
- **Baseline:** [ ] No rule exists for one tablet used by two people.
- **Arabic and RTL:** The account label is Arabic-ready.

### COL-521 Touch editing on a shared page

- **Parent / sub-features:** parent COL-520, children COL-521.1 to COL-521.2
- **What it does:** States which editing actions exist on touch and which need a pointer.
- **Rules and edge cases:**
  1. Selecting text, moving a block and opening a comment work by touch.
  2. Dragging a block between two pages needs a long press and states the drop target before dropping.
  3. A resize handle appears only on a selected block, so a stray touch does not resize.
  4. Undo and redo are reachable without a keyboard.
  5. A pinch gesture zooms the page and never changes the text size setting.
  6. A test asserts the long-press drag and the pinch behaviour.
- **Data:** none.
- **API and events:** none.
- **UI:** touch handles and a long-press drag.
- **Repo placement:** `apps/web/src/components/editor/touch.ts` (new).
- **Dependencies:** COL-520, COL-190.
- **Acceptance:**
  - [ ] Select, move and comment work by touch.
  - [ ] Cross-page drag needs a long press.
  - [ ] Resize handles appear only when selected.
  - [ ] Pinch zooms without changing text size.
- **Test plan:** interaction tests per rule; a pinch test.
- **Sources:** none external.
- **Baseline:** [ ] Touch editing behaviour is not stated.
- **Arabic and RTL:** Handles follow the page direction.

### COL-522 A tablet mounted in a room

- **Parent / sub-features:** parent COL-520, children COL-522.1 to COL-522.2
- **What it does:** States how a shared workspace behaves on a tablet left open and signed in, for example in a study room.
- **Rules and edge cases:**
  1. A session idle for 8 hours on a shared tablet locks to a PIN or signs out, whichever the member chose (proposal).
  2. The lock screen shows the workspace name and nothing about content.
  3. A locked session stops receiving pushes with content and keeps them in the log.
  4. A room session running when the lock starts continues for others and drops the tablet.
  5. Unlocking resumes the same page and does not create a new presence row.
  6. A test asserts the lock after 8 hours and the content-free lock screen.
- **Data:** none.
- **API and events:** session lock path; no new event.
- **UI:** a lock screen with the workspace name.
- **Repo placement:** `packages/core/src/surfaces/tablet-lock.ts` (new).
- **Dependencies:** COL-520, COL-082, COL-095.
- **Acceptance:**
  - [ ] An 8-hour idle session locks.
  - [ ] The lock screen shows no content.
  - [ ] Pushes stop carrying content.
  - [ ] Unlocking resumes the same page.
- **Test plan:** unit tests per rule; a room-session test.
- **Sources:** none external; the 8-hour window is our proposal.
- **Baseline:** [ ] No idle lock exists for a shared device.
- **Arabic and RTL:** The lock screen is Arabic-ready.

### COL-523 A wide screen with a long thread

- **Parent / sub-features:** parent COL-520, children COL-523.1 to COL-523.2
- **What it does:** States how the comment panel uses a wide screen and what it does at the tablet width.
- **Rules and edge cases:**
  1. Above 1,024 points wide the comment panel sits beside the page and does not cover text (COL-192).
  2. Between 768 and 1,024 points the panel slides over the page and closes on a tap outside.
  3. A thread longer than 200 comments pages in the panel, not by scrolling the page.
  4. The panel remembers its width per member per device.
  5. Resizing the panel never resizes the page text.
  6. A test asserts the three width behaviours and the per-device width.
- **Data:** none.
- **API and events:** none.
- **UI:** a side panel with a drag width handle.
- **Repo placement:** `apps/web/src/components/comments/panel-width.ts` (new).
- **Dependencies:** COL-520, COL-192, COL-190.
- **Acceptance:**
  - [ ] The panel sits beside the page above 1,024 points.
  - [ ] It overlays between 768 and 1,024.
  - [ ] Long threads page inside the panel.
  - [ ] Width is remembered per device.
- **Test plan:** layout tests at three widths; a width-persistence test.
- **Sources:** none external; the 200-comment page size is our proposal.
- **Baseline:** [~] A comment panel exists; its width behaviour is not stated.
- **Arabic and RTL:** The panel sits on the page's start side in RTL.

### COL-524 A tablet going to sleep mid-edit

- **Parent / sub-features:** parent COL-520, children COL-524.1 to COL-524.2
- **What it does:** States what happens to an unsaved edit when the tablet sleeps.
- **Rules and edge cases:**
  1. An unsaved edit is kept locally when the tablet sleeps and restored on wake (COL-471).
  2. A wake after more than 7 days drops the draft and states it was dropped (proposal).
  3. A restored draft is marked as a draft and is not saved until the member saves.
  4. A draft made while offline drains its queue on wake if the connection returned.
  5. A draft is never restored into a different page than the one it was typed on.
  6. A test asserts the restore and the page binding.
- **Data:** none.
- **API and events:** none.
- **UI:** a draft banner after wake.
- **Repo placement:** `packages/core/src/surfaces/tablet-sleep.ts` (new).
- **Dependencies:** COL-520, COL-471, HIS-282.
- **Acceptance:**
  - [ ] Drafts survive sleep.
  - [ ] A 7-day-old draft is dropped with a notice.
  - [ ] A restored draft is not auto-saved.
  - [ ] A draft never moves pages.
- **Test plan:** unit tests per rule; a long-sleep test.
- **Sources:** none external; the 7-day drop is our proposal.
- **Baseline:** [ ] Sleep behaviour for drafts is not stated.
- **Arabic and RTL:** The draft banner is Arabic-ready.

### COL-525 A tablet as the room display

- **Parent / sub-features:** parent COL-520, children COL-525.1 to COL-525.2
- **What it does:** States what a tablet shows when it is the display for a live session and members join from their own devices.
- **Rules and edge cases:**
  1. The tablet shows the presenter's slide and the participant count.
  2. Participant names appear only when the presenter turns them on (COL-133).
  3. A participant's device shows the slide and their own controls, not the presenter's.
  4. The tablet never shows a participant's personal notes.
  5. A session on a tablet holds the same participant cap as any room (COL-082).
  6. A test asserts the name toggle and the notes exclusion.
- **Data:** none.
- **API and events:** none.
- **UI:** a display mode with a participant count.
- **Repo placement:** `packages/core/src/surfaces/room-display.ts` (new).
- **Dependencies:** COL-520, COL-082, COL-133.
- **Acceptance:**
  - [ ] The tablet shows slide and count.
  - [ ] Names follow the presenter toggle.
  - [ ] Participant controls stay on their devices.
  - [ ] Personal notes never appear.
- **Test plan:** unit tests per rule; a notes-exclusion test.
- **Sources:** none external.
- **Baseline:** [ ] No display mode exists for a room tablet.
- **Arabic and RTL:** The display follows the slide's own direction.
