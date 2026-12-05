# 09.17 Accessibility in shared surfaces

Repo facts checked at commit 37105ab against `apps/web/src/` (shared surfaces are new work, so no live-region or focus handling exists yet), `apps/worker/src/study-room.ts` (room frames carry no announcement semantics) and COL-009 (presence and cursor accessibility). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A shared surface is harder to make accessible than a solo one because content changes without the reader acting. These entries state how a remote change, a presence change and a live room are announced, and what is never announced.

### COL-200 Announcing a remote edit

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-200.1 to COL-200.3
- **What it does:** States when a screen reader hears about another member's edit, since an announcement per keystroke would make the page unusable.
- **Rules and edge cases:**
  1. A remote edit is announced only when it lands in the block the learner is currently focused in, and only when that block's text changed.
  2. The announcement is one short sentence naming the member and the kind of change, for example "Sara edited this paragraph".
  3. Announcements are rate limited to one per 5 seconds (proposal) per page, and a burst is summarised as "several edits by Sara".
  4. An edit outside the focused block is not announced; it is available in the history view.
  5. The learner can turn announcements off in settings, and the setting is per account and persists.
  6. A conflict announcement is never merged with an edit announcement, because the learner must act on it.
  7. Presence changes are announced only on explicit request, through the participant list, never automatically.
  8. A comment arriving on the open thread is announced once, not per reply, and only when the thread is focused.
  9. The live region used for announcements is polite, not assertive, so a learner is never interrupted mid-word.
  10. A test asserts that 20 rapid remote edits produce at most one announcement per window and never more than one per block focus.
- **Data:** no new table; a settings key for announcements.
- **API and events:** announcements emitted by the editor on remote apply.
- **UI:** polite live region; a settings toggle with a description of what it does.
- **Repo placement:** editor in `apps/web/src/`, settings in `apps/web/src/`.
- **Dependencies:** COL-009, HIS-140, COL-002.
- **Acceptance:**
  - [ ] 20 rapid edits produce at most one announcement per window in a test.
  - [ ] An edit outside the focused block is not announced.
  - [ ] Turning announcements off stops all of them.
  - [ ] The live region is polite.
- **Test plan:** announcement tests with a simulated remote burst; a settings persistence test.
- **Sources:** none external. The 5 second window is a proposal.
- **Baseline:** [ ] No live region or announcement policy exists.
- **Arabic and RTL:** Announcements are written in Arabic for `ar` with the member name inserted, not concatenated in English word order.

### COL-201 Focus that survives a remote change

- **Parent / sub-features:** parent COL-200, children COL-201.1 to COL-201.3
- **What it does:** States what happens to the learner's caret and selection when the page changes underneath them, because a moved caret is the most damaging accessibility failure in a shared editor.
- **Rules and edge cases:**
  1. A remote edit in a different block never moves the learner's caret or selection.
  2. A remote edit in the same block adjusts the caret by the inserted or deleted length so it stays on the same character, and never moves it to the start of the block.
  3. A remote deletion that removes the caret's position moves the caret to the nearest surviving position and states that the block changed.
  4. A remote change that reorders blocks keeps the caret in its block by id, not by index.
  5. A remote change while the learner has a selection preserves the selection if both ends still exist, and collapses it to the nearer end if not, with one announcement.
  6. Keyboard focus never leaves the editor because of a remote change.
  7. A dialog open over the page keeps focus; a remote change does not steal it.
  8. Undo after a remote change affects only the learner's own operations, and the caret follows the undone operation.
  9. A test simulates a remote insertion before the caret and asserts the caret still sits on the same character.
  10. A test simulates a remote block reorder and asserts focus follows the block id.
- **Data:** no new table.
- **API and events:** caret adjustment on remote apply.
- **UI:** no visible change beyond the announced note.
- **Repo placement:** editor in `apps/web/src/`.
- **Dependencies:** COL-200, COL-002, COL-012.
- **Acceptance:**
  - [ ] Caret stays on the same character after an insertion before it.
  - [ ] Focus follows the block id across a reorder.
  - [ ] A dialog keeps focus during a remote change.
  - [ ] Undo moves the caret with the undone operation.
- **Test plan:** editor tests with simulated remote operations; a focus test with an open dialog.
- **Sources:** none external.
- **Baseline:** [ ] No co-editing exists, so no caret adjustment exists.
- **Arabic and RTL:** Caret arithmetic works on the logical string, so combining marks and bidi controls do not shift the position; announcements are localized.

### COL-202 A room read aloud

- **Parent / sub-features:** parent COL-200, children COL-202.1 to COL-202.3
- **What it does:** States how a live room behaves for a learner using a screen reader, where the timer, chat and presence all change without input.
- **Rules and edge cases:**
  1. The timer is not announced every second. It is announced at start, at pause, at phase change, and 60 seconds before the end (proposal).
  2. The timer has a text equivalent that can be read on demand at any time, and it is reachable by keyboard before the chat.
  3. Chat messages are announced politely as they arrive, with the sender's name, and a burst is summarised rather than read one by one.
  4. A member joining or leaving is not announced; presence is available on request from the participant list.
  5. The chat input is a labelled text area, and sending is a keyboard action that does not require the mouse.
  6. The room's controls are reachable in one tab order: timer controls, chat history, chat input, participant list.
  7. A masked word in a chat message is announced as "masked" rather than read as asterisks (COL-085).
  8. The room's announcements stop when the learner leaves the room, with no residual live region.
  9. A test asserts the timer is not announced on every tick and is announced at the stated points.
  10. A test asserts the tab order contains every control exactly once.
- **Data:** no new table.
- **API and events:** room frames mapped to announcements.
- **UI:** keyboard-reachable controls; polite live region for chat.
- **Repo placement:** room view in `apps/web/src/`, frames in `apps/worker/src/study-room.ts` unchanged.
- **Dependencies:** COL-083, COL-084, COL-085, COL-200.
- **Acceptance:**
  - [ ] The timer is not announced per tick, asserted over a 60 second simulated run.
  - [ ] A burst of chat messages is summarised.
  - [ ] Masked words are announced as masked.
  - [ ] Tab order contains each control once.
- **Test plan:** accessibility tests with a simulated frame stream; a tab order test.
- **Sources:** none external. The 60 second warning is a proposal.
- **Baseline:** [ ] Room frames carry no announcement semantics.
- **Arabic and RTL:** The timer reads as a localized time string; chat announcements name the sender with the name first in Arabic word order.

### COL-203 Reduced motion and calm mode in shared surfaces

- **Parent / sub-features:** parent COL-200, children COL-203.1 to COL-203.3
- **What it does:** States what motion is removed when the learner asks for it, since shared surfaces are full of small animations that are decorative rather than informative.
- **Rules and edge cases:**
  1. With reduced motion on, cursors appear and disappear without a travel animation, and presence dots do not pulse.
  2. Comment arrivals do not slide; the thread updates in place with the announcement instead.
  3. The timer's progress ring becomes a text and a bar with no animated fill.
  4. The "new edits" pill does not bounce and does not auto-dismiss.
  5. No animation is required to understand a state: every animated state has a static equivalent that is already shown.
  6. The setting follows the system preference by default and can be overridden per account.
  7. Reduced motion never removes a state change, only its animation.
  8. A test asserts that with reduced motion on, no transition longer than 100 ms runs on a remote edit.
  9. A test asserts every animated indicator still renders a static equivalent.
  10. The setting is described in one line in settings, without jargon.
- **Data:** settings key `reduced_motion` (`system`, `on`, `off`).
- **API and events:** none.
- **UI:** no travel animations, no pulses, static equivalents.
- **Repo placement:** theme and motion module in `apps/web/src/`.
- **Dependencies:** COL-200, COL-201.
- **Acceptance:**
  - [ ] No transition over 100 ms on a remote edit with reduced motion on.
  - [ ] Every animated indicator has a static equivalent in a test.
  - [ ] The system preference is honoured by default.
  - [ ] The setting line is plain language.
- **Test plan:** motion tests with a timer; a visual check of each indicator in both modes.
- **Sources:** none external.
- **Baseline:** [ ] No motion setting exists.
- **Arabic and RTL:** The setting is a three-option control with localized labels; nothing in the layout depends on motion direction.

### COL-204 Keyboard-only collaboration

- **Parent / sub-features:** parent COL-200, children COL-204.1 to COL-204.3
- **What it does:** States that every collaboration action is reachable and completable from the keyboard, since a shared page that needs a mouse excludes people from the work.
- **Rules and edge cases:**
  1. Every action in this area has a keyboard path: comment, resolve, assign, share, invite, accept, decline, duplicate, restore, undo.
  2. Shortcuts are listed in one help sheet, use platform conventions where they exist, and never override a browser or system shortcut.
  3. A shortcut never fires while focus is in a text field, except for the save and send shortcuts which are stated.
  4. Focus order follows reading order and does not jump when a remote change arrives (COL-201).
  5. Menus open on Enter or Space, close on Escape, and return focus to the trigger.
  6. A modal traps focus, and its first focusable element is the least destructive action.
  7. Every shortcut has a discoverable equivalent in a menu, so a learner who does not know the shortcut is not blocked.
  8. A test walks each action through its keyboard path.
  9. A test asserts no shortcut is bound to a single character without a modifier while focus is in the editor.
  10. The help sheet is reachable from the page and from settings, and states the platform differences.
- **Data:** no new table.
- **API and events:** none.
- **UI:** menus, shortcuts, help sheet.
- **Repo placement:** `apps/web/src/` shell and menus.
- **Dependencies:** COL-200, COL-201, COL-024, COL-035.
- **Acceptance:**
  - [ ] Every listed action completes by keyboard in a test.
  - [ ] Escape returns focus to the trigger.
  - [ ] No unmodified single-key shortcut exists in the editor.
  - [ ] The help sheet lists every shortcut.
- **Test plan:** keyboard walkthrough tests per action; a shortcut binding test.
- **Sources:** none external.
- **Baseline:** [ ] No collaboration actions exist yet.
- **Arabic and RTL:** The help sheet shows shortcuts in Latin and descriptions localized; the sheet is a table that mirrors as a list in narrow widths rather than reversing columns.

### COL-205 Text alternatives for people and state

- **Parent / sub-features:** parent COL-200, children COL-205.1 to COL-205.3
- **What it does:** States what a non-visual reader is told about people and states, since a coloured dot is not information.
- **Rules and edge cases:**
  1. Every presence state has a text label, not only a colour: active, idle, away, offline, viewing only.
  2. Every role chip has a text label and its capability summary as an accessible description.
  3. Every avatar has an alternative text that is the member's display name, or empty when the name is already adjacent, so it is not read twice.
  4. An attachment has an accessible name of its file name plus its type and size.
  5. A masked chat word is announced as masked, per COL-202.
  6. A resolve state is stated in the thread header in words, not only by an icon.
  7. Colour is never the only carrier of a state anywhere in this area, and a test asserts a text label exists for each state enum value.
  8. Contrast of state colours meets the stated ratio in both themes, checked by a test over the palette.
  9. An emoji in a member's display name is read as part of the name, not as a separate image.
  10. The list of states and their labels is one constant used by both the UI and the test.
- **Data:** state label constants.
- **API and events:** none.
- **UI:** text labels beside every state indicator.
- **Repo placement:** shared components in `apps/web/src/`.
- **Dependencies:** COL-083, COL-031, COL-085, COL-202.
- **Acceptance:**
  - [ ] Every state enum value has a text label in a test.
  - [ ] No avatar name is read twice in a test.
  - [ ] Contrast passes the stated ratio in both themes.
  - [ ] Attachment names include type and size.
- **Test plan:** label coverage test; contrast test over the palette.
- **Sources:** none external.
- **Baseline:** [ ] No shared components exist with state labels.
- **Arabic and RTL:** Labels are localized and the state chip places its text after the indicator in reading order; the chip does not mirror into a misleading position.
