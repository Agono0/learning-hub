# 11.123 A study room people join and leave

A study room is a small shared space with a short life. These entries say who is in it and what it can reach.

### PRM-1234 A room has its own audience

- **Parent / sub-features:** children PRM-1235, PRM-1236, PRM-1237, PRM-1241
- **What it does:** A study room holds items shared into it, and being in the room grants access only to those items.
- **Rules and edge cases:**
  - 1. Joining a room grants read on items placed in it and nothing else in the workspace.
  - 2. Leaving a room removes that access at once.
  - 3. A test asserts that a room member cannot read an item the owner did not place in the room.
  - 4. The item owner chooses whether the room can edit.
  - 5. A room has a size cap of 30 people, our number.
  - 6. A room shows its member names to members.
  - 7. The limits say that a member can copy what they read.
- **Data:** a room row and a member list.
- **API and events:** room joined event.
- **UI:** The room page.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1235, PRM-1236, PRM-1237, PRM-1241
- **Acceptance:**
  - [ ] Joining grants room items only.
  - [ ] Leaving ends access.
  - [ ] The unplaced item test exists.
  - [ ] The owner sets editing.
  - [ ] The cap is 30.
  - [ ] Names show to members.
  - [ ] The copy limit is stated.
- **Test plan:** a join test, a leave test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no room module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1235 Joining by code

- **Parent / sub-features:** parent PRM-1234
- **What it does:** A room can be joined by a short code, and the code is a weak key that the owner can end.
- **Rules and edge cases:**
  - 1. A code has 8 characters from a set without look alike letters.
  - 2. A code lasts 24 hours by default, our number.
  - 3. A test asserts that an expired code is refused.
  - 4. A code can be limited to a number of uses.
  - 5. The room owner can approve each joiner.
  - 6. A guess limit of 10 tries an hour per device applies.
  - 7. The limits say that anyone with the code can ask to join.
- **Data:** a code hash.
- **API and events:** room code used event.
- **UI:** The code panel.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234
- **Acceptance:**
  - [ ] Codes have 8 characters.
  - [ ] They last 24 hours.
  - [ ] The expiry test exists.
  - [ ] Uses can be limited.
  - [ ] Approval is possible.
  - [ ] Guesses are limited.
  - [ ] The holder limit is stated.
- **Test plan:** a code test, a guess test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The code uses Latin characters and the screen is Arabic.

### PRM-1236 Names in a room

- **Parent / sub-features:** parent PRM-1234
- **What it does:** A person can use a room name that differs from their profile name, and owners can see the profile name.
- **Rules and edge cases:**
  - 1. A room name is chosen on join.
  - 2. Owners see both names.
  - 3. A test asserts that members see the room name only.
  - 4. A name is limited to 40 characters, our number.
  - 5. An owner can reject a name.
  - 6. The limits say that a room name can mislead.
- **Data:** a room name per member.
- **API and events:** room name set event.
- **UI:** The name field.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234, PRM-1154
- **Acceptance:**
  - [ ] Room names exist.
  - [ ] Owners see both.
  - [ ] The test exists.
  - [ ] The cap is 40.
  - [ ] Owners can reject.
  - [ ] The mislead limit is stated.
- **Test plan:** a name test, a reject test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Names follow text direction.

### PRM-1237 A room that ends

- **Parent / sub-features:** parent PRM-1234
- **What it does:** A room closes at its end time and members lose access to room items unless the owner keeps them.
- **Rules and edge cases:**
  - 1. The end time is set by the owner and can be extended.
  - 2. Closing removes member access.
  - 3. A test asserts that access ends at close.
  - 4. The owner can export the room's notes before close.
  - 5. Items stay with their owners.
  - 6. The limits say that members keep what they copied.
- **Data:** an end time.
- **API and events:** room closed event.
- **UI:** The countdown.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234
- **Acceptance:**
  - [ ] The end can be set.
  - [ ] Closing removes access.
  - [ ] The test exists.
  - [ ] Export is offered.
  - [ ] Items stay with owners.
  - [ ] The copy limit is stated.
- **Test plan:** a close test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1238 Chat in a room

- **Parent / sub-features:** parent PRM-1234
- **What it does:** Room chat is visible to members and kept for the life of the room.
- **Rules and edge cases:**
  - 1. Chat is deleted 30 days after close, our number.
  - 2. A member can delete their own message.
  - 3. A test asserts that a non member cannot read chat.
  - 4. A mention of a person outside the room does not notify them.
  - 5. The owner can mute a member.
  - 6. The limits say that messages can be quoted outside.
- **Data:** a message row.
- **API and events:** room message event.
- **UI:** The chat panel.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234
- **Acceptance:**
  - [ ] Chat lasts for the room.
  - [ ] Members delete their own.
  - [ ] The non member test exists.
  - [ ] Outside mentions do not notify.
  - [ ] Mute exists.
  - [ ] The quote limit is stated.
- **Test plan:** a chat test, a mention test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1239 Reporting a person in a room

- **Parent / sub-features:** parent PRM-1234
- **What it does:** A member can report another member, and the owner and staff are told without the room hearing.
- **Rules and edge cases:**
  - 1. A report names the person and a reason.
  - 2. The reporter is not shown to the reported person.
  - 3. A test asserts that a report is not in the room's payload.
  - 4. An owner can remove the person at once.
  - 5. A report is kept for the audit period (PRM-1130).
  - 6. The limits say that a reporter can be guessed.
- **Data:** a report row.
- **API and events:** room report event.
- **UI:** The report button.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234, PRM-1130
- **Acceptance:**
  - [ ] Reports name a person.
  - [ ] Reporters are hidden.
  - [ ] The payload test exists.
  - [ ] Owners can remove people.
  - [ ] Reports are kept.
  - [ ] The guess limit is stated.
- **Test plan:** a report test, a hide test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1240 Rooms for under age learners

- **Parent / sub-features:** parent PRM-1234
- **What it does:** A room with learners under a set age needs an adult owner and cannot take codes.
- **Rules and edge cases:**
  - 1. The workspace sets the age line and it is not guessed by the app.
  - 2. A room marked for young learners needs a staff owner.
  - 3. A test asserts that code joining is off for such rooms.
  - 4. Chat in such rooms can be set to staff review.
  - 5. The limits say that the app does not verify age.
  - 6. A room marked young hides member names from outside the room.
- **Data:** a room kind.
- **API and events:** room kind set event.
- **UI:** The kind switch.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234
- **Acceptance:**
  - [ ] The age line is set by the workspace.
  - [ ] Staff own such rooms.
  - [ ] The code test exists.
  - [ ] Chat review exists.
  - [ ] The verify limit is stated.
  - [ ] Names are hidden outside.
- **Test plan:** a kind test, a code test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1241 What this cannot promise

- **Parent / sub-features:** parent PRM-1234
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A room cannot stop a member copying notes.
  - 2. A room cannot verify who joined with a code.
  - 3. A room cannot verify an age.
  - 4. A room cannot recall a quoted message.
  - 5. A room cannot hide that a room exists from its members.
  - 6. A room cannot guarantee a report stays hidden.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/rooms.ts` (new).
- **Dependencies:** PRM-1234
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
