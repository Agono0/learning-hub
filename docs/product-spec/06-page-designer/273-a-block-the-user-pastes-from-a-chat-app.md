# 06.273 Page designer: a block the user pastes from a chat app

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pasting content into a page is DSG-4300, a block that holds a list of links is DSG-14000, and the block's own text lives in `packages/db/src/repos/canvas.ts`.

### DSG-27300 A block the user pastes from a chat app

- **Parent / sub-features:** child of DSG-4300, children DSG-27300.1 (the paste), DSG-27300.2 (the user), DSG-27300.3 (limits)
- **What it does:** Pastes a message's own words into a block as plain text, and never brings the chat app's own formatting.
- **Rules and edge cases:**
  - 1. A pasted message lands as plain text in the block, on the rule in DSG-4300.
  - 2. The app never brings a chat app's own colours or bubbles into the page, on the rule in DSG-27304.
  - 3. A user who pastes a message sees the words land at the cursor, on the rule in DSG-27300.
  - 4. The app never keeps the sender's name inside the pasted words, on the rule in DSG-27304.
  - 5. A pasted message with line breaks keeps its own lines, on the rule in DSG-27300.
  - 6. The app never turns a pasted message into a block of its own, on the rule in DSG-27304.
  - 7. A user who pastes into an empty block gets one block with the words, on the rule in DSG-27300.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: paste from a chat app.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Plain text.
  - [ ] No chat formatting.
  - [ ] Lands at the cursor.
  - [ ] No sender name.
  - [ ] Line breaks kept.
- **Test plan:** unit (paste path), manual script (paste a message with two paragraphs from a chat app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a paste from a chat app.
- **Arabic and RTL:** A pasted message keeps the direction it was written in, and the block's own direction decides where it sits.

### DSG-27301 A pasted message with an emoji in it

- **Parent / sub-features:** child of DSG-27300, children DSG-27301.1 (the emoji), DSG-27301.2 (the user), DSG-27301.3 (limits)
- **What it does:** Keeps an emoji from a pasted message as the character it is, and never turns it into an image or drops it.
- **Rules and edge cases:**
  - 1. A pasted emoji stays in the text as a character, on the rule in DSG-27300.
  - 2. The app never replaces a pasted emoji with a picture, on the rule in DSG-27304.
  - 3. A user who pastes a line of emoji sees all of them kept, on the rule in DSG-27301.
  - 4. The app never drops an emoji its own font does not draw, on the rule in DSG-27301.
  - 5. A user who pastes an emoji into a heading sees it kept there, on the rule in DSG-27300.
  - 6. The app never changes the block's own line height for an emoji, on the rule in DSG-27304.
  - 7. A user who pastes an emoji a guest's phone cannot draw sees the plain character there, on the rule in DSG-27301.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: emoji pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27300.
- **Acceptance:**
  - [ ] Emoji kept as a character.
  - [ ] No picture swap.
  - [ ] Nothing dropped.
  - [ ] Line height kept.
  - [ ] Plain character for a guest.
- **Test plan:** unit (emoji path), manual script (paste a line of emoji and read it on another phone).
- **Sources:** our design.
- **Baseline:** no rule covers a pasted message with an emoji in it at commit 37105ab.
- **Arabic and RTL:** An emoji inside a right to left line keeps its own place in the line and is not moved to the other end.

### DSG-27302 A paste that brings a link with it

- **Parent / sub-features:** child of DSG-27300, children DSG-27302.1 (the link), DSG-27302.2 (the user), DSG-27302.3 (limits)
- **What it does:** Keeps a link inside a pasted message as the words the user copied, and never fetches the page behind it.
- **Rules and edge cases:**
  - 1. A link in a pasted message stays as its own words, on the rule in DSG-27300.
  - 2. The app never fetches the page behind a pasted link, on the rule in DSG-27304.
  - 3. A user who pastes a message with a link sees the link as text until they make it a link, on the rule in DSG-27302.
  - 4. The app never adds a preview picture for a pasted link, on the rule in DSG-27304.
  - 5. A user who makes a pasted link a real link sees it work in the page, on the rule in DSG-14000.
  - 6. The app never counts a pasted link as a block link, on the rule in DSG-27302.
  - 7. A user who pastes a link with a tracking tail keeps the tail until they remove it, on the rule in DSG-27302.
- **Data:** the block's own text and its links.
- **API and events:** none.
- **UI:** the block editor; states: link pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27300.
- **Acceptance:**
  - [ ] Link stays text.
  - [ ] Nothing fetched.
  - [ ] No preview picture.
  - [ ] Made link works.
  - [ ] Tracking tail kept until removed.
- **Test plan:** unit (link path), manual script (paste a message with a link and check the page loads nothing).
- **Sources:** our design.
- **Baseline:** no rule covers a paste that brings a link with it at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27303 A paste of several messages at once

- **Parent / sub-features:** child of DSG-27300, children DSG-27303.1 (the several), DSG-27303.2 (the user), DSG-27303.3 (limits)
- **What it does:** Pastes several messages into one block in the order the user selected them, and never interleaves them with the other side of the conversation.
- **Rules and edge cases:**
  - 1. Several pasted messages land in one block in the order selected, on the rule in DSG-27300.
  - 2. The app never adds the other person's own replies to a paste the user did not select, on the rule in DSG-27304.
  - 3. A user who pastes several messages sees them separated by their own line breaks, on the rule in DSG-27303.
  - 4. The app never adds a time or a date to a pasted message, on the rule in DSG-27304.
  - 5. A user who pastes messages from two people sees only the ones they chose, on the rule in DSG-27303.
  - 6. The app never reorders pasted messages, on the rule in DSG-27303.
  - 7. A user who pastes a long run of messages sees the block grow rather than split, on the rule in DSG-27300.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: several messages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27300.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Nothing unselected.
  - [ ] Line breaks separate.
  - [ ] No times added.
  - [ ] One block.
- **Test plan:** unit (several path), manual script (paste four selected messages into one block).
- **Sources:** our design.
- **Baseline:** no rule covers a paste of several messages at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27304 What a paste from a chat app never changes

- **Parent / sub-features:** child of DSG-27300, children DSG-27304.1 (the limits), DSG-27304.2 (the user), DSG-27304.3 (limits)
- **What it does:** Keeps a paste an insert of words, and never a change to the block's kind, the chat app, or the person who wrote the message.
- **Rules and edge cases:**
  - 1. A paste never changes the block's own kind or its settings, on the rule in DSG-4300.
  - 2. A paste never changes the chat app or marks a message read, on the rule in DSG-27304.
  - 3. A paste never changes the page's own layout or the block's place, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. A paste never changes another block's own text, on the rule in DSG-27300.
  - 5. A paste never sends anything back to the person who wrote the message.
  - 6. A paste never changes the page's own history beyond one entry, on the rule in DSG-27304.
  - 7. A paste never changes what the user's own clipboard holds, on the rule in DSG-27303.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any paste.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27300.
- **Acceptance:**
  - [ ] Kind kept.
  - [ ] Chat app untouched.
  - [ ] Layout kept.
  - [ ] Nothing sent back.
  - [ ] Clipboard kept.
- **Test plan:** unit (no stored change beyond the text), manual script (paste a message and read the chat app).
- **Sources:** our design.
- **Baseline:** no rule covers what a paste from a chat app never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
