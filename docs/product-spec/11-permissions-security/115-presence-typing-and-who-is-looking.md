# 11.115 Presence, typing, and who is looking

Showing who is here helps people work, and it also shows who is watching. These entries say what presence reveals.

### PRM-1170 Presence is shown to people who can read the same item

- **Parent / sub-features:** children PRM-1171, PRM-1172, PRM-1173, PRM-1177
- **What it does:** A person's presence on an item is visible to others who can read it, and never to people who cannot.
- **Rules and edge cases:**
  - 1. Presence shows a name or avatar on the item and no history.
  - 2. Presence ends within 30 seconds of the last signal, our number.
  - 3. A person with presence off is not shown and cannot see others, since sharing goes both ways.
  - 4. A test asserts that presence data is not sent to a reader without access.
  - 5. A guest's presence follows the share setting.
  - 6. A viewer role is shown as present.
  - 7. The limits say that presence shows who is reading right now.
- **Data:** a short lived presence record.
- **API and events:** presence changed event, not logged.
- **UI:** The avatar stack.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1171, PRM-1172, PRM-1173, PRM-1177
- **Acceptance:**
  - [ ] Presence follows read.
  - [ ] It ends within 30 seconds.
  - [ ] Both ways holds.
  - [ ] The access test exists.
  - [ ] Guests follow the share.
  - [ ] Viewers appear.
  - [ ] The now limit is stated.
- **Test plan:** a presence test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no presence module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1171 A person can turn presence off

- **Parent / sub-features:** parent PRM-1170
- **What it does:** Presence is on by default, and a person can switch it off for themselves, and a workspace can require it on for some roles.
- **Rules and edge cases:**
  - 1. A switch is per person and applies on every device.
  - 2. A workspace can require presence for a named role such as tutor.
  - 3. A test asserts that a required role cannot switch off.
  - 4. A person who switches off sees a note that they also cannot see others.
  - 5. The switch applies within 5 seconds, our number.
  - 6. The limits say that a required role is told to the person.
- **Data:** the presence switch.
- **API and events:** presence switch event.
- **UI:** The switch.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170
- **Acceptance:**
  - [ ] The switch is per person.
  - [ ] Required roles are possible.
  - [ ] The required test exists.
  - [ ] The both ways note is shown.
  - [ ] The switch applies in 5 seconds.
  - [ ] The told limit is stated.
- **Test plan:** a switch test, a role test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1172 Typing indicators

- **Parent / sub-features:** parent PRM-1170
- **What it does:** A typing mark shows only in comments and chats, and not in the body of a shared item.
- **Rules and edge cases:**
  - 1. The mark shows for 5 seconds after the last key.
  - 2. The mark carries no text.
  - 3. A test asserts that no typed character is sent in the mark.
  - 4. A mark in a comment shows to the comment's audience only.
  - 5. The mark is off in vault items.
  - 6. The limits say that a mark shows hesitation.
- **Data:** a short lived mark.
- **API and events:** none.
- **UI:** The typing mark.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170, ENC-560
- **Acceptance:**
  - [ ] The mark lasts 5 seconds.
  - [ ] No text is sent.
  - [ ] The test exists.
  - [ ] Comment audiences hold.
  - [ ] Vault items have no mark.
  - [ ] The hesitation limit is stated.
- **Test plan:** a mark test, an audience test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1173 Cursors and selections

- **Parent / sub-features:** parent PRM-1170
- **What it does:** A live cursor shows only inside items the viewer can edit or read, and a selection shows no text to others.
- **Rules and edge cases:**
  - 1. A cursor shows a position and a colour and no text.
  - 2. A selection shows its extent and no content.
  - 3. A test asserts that a selection payload has no characters.
  - 4. A viewer sees cursors of editors only if the item allows it.
  - 5. A cursor stops at the edge of a section the viewer cannot read.
  - 6. The limits say that a cursor shows what a person is looking at.
- **Data:** a cursor record.
- **API and events:** none.
- **UI:** The cursor flag.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170
- **Acceptance:**
  - [ ] Cursors show position only.
  - [ ] Selections show extent only.
  - [ ] The test exists.
  - [ ] Viewers follow a setting.
  - [ ] Cursors stop at hidden sections.
  - [ ] The look limit is stated.
- **Test plan:** a cursor test, a section test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1174 Last seen

- **Parent / sub-features:** parent PRM-1170
- **What it does:** A last seen time is off by default and shows only to those the person chooses.
- **Rules and edge cases:**
  - 1. The default is not shown to anyone.
  - 2. A person can show it to colleagues, to a list, or to all members.
  - 3. A test asserts that the default sends no last seen time.
  - 4. A last seen is rounded to the hour.
  - 5. A removed person's last seen is cleared.
  - 6. The limits say that read receipts are a separate setting and off.
- **Data:** a last seen field and an audience.
- **API and events:** none.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170
- **Acceptance:**
  - [ ] The default is hidden.
  - [ ] Three audiences exist.
  - [ ] The test exists.
  - [ ] Times round to the hour.
  - [ ] Removal clears it.
  - [ ] The receipts limit is stated.
- **Test plan:** a default test, a round test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1175 Presence for a tutor

- **Parent / sub-features:** parent PRM-1170
- **What it does:** A tutor can see which students are in a shared item during a session, and only in that session.
- **Rules and edge cases:**
  - 1. The tutor presence view needs the group role and the session open.
  - 2. It shows names and not history.
  - 3. A test asserts that the view is empty outside a session.
  - 4. Students see a notice that the tutor can see presence.
  - 5. The notice is shown at the start of the session.
  - 6. The limits say that the notice cannot be a consent for other uses.
- **Data:** the session state.
- **API and events:** tutor view event.
- **UI:** The tutor view.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170
- **Acceptance:**
  - [ ] The view needs a role.
  - [ ] It shows no history.
  - [ ] The empty test exists.
  - [ ] Students are told.
  - [ ] The notice is at start.
  - [ ] The consent limit is stated.
- **Test plan:** a session test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1176 Presence in a shared page

- **Parent / sub-features:** parent PRM-1170
- **What it does:** On a shared page, anonymous readers are counted and not named.
- **Rules and edge cases:**
  - 1. A page shows a count of readers and no names.
  - 2. The count can be hidden by the owner.
  - 3. A test asserts that no anonymous identity is sent.
  - 4. A count under three shows as a few, our number.
  - 5. A signed in reader is shown by name only to members.
  - 6. The limits say that a count can show interest.
- **Data:** a counter.
- **API and events:** none.
- **UI:** The reader count.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170, PRM-800
- **Acceptance:**
  - [ ] Readers are counted.
  - [ ] Hiding is possible.
  - [ ] The test exists.
  - [ ] Small counts show a few.
  - [ ] Names are for members.
  - [ ] The interest limit is stated.
- **Test plan:** a count test, a hide test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1177 What this cannot promise

- **Parent / sub-features:** parent PRM-1170
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Presence cannot hide that a person is looking when it is on.
  - 2. Presence cannot be exact to the second.
  - 3. Presence cannot stop a person from guessing from edits.
  - 4. Presence cannot protect a person who is required to show.
  - 5. Presence cannot hide a cursor from an editor on the same line.
  - 6. Presence cannot be undone for people who saw it.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/presence.ts` (new).
- **Dependencies:** PRM-1170
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
