# 11.129 Invitations to an event and who sees the replies

An event invite lists people and their replies. These entries say who sees the list and the answers.

### PRM-1282 An invite is not access to the workspace

- **Parent / sub-features:** children PRM-1283, PRM-1284, PRM-1285, PRM-1289
- **What it does:** An invitee sees the event and their own reply, and gains no right to anything else.
- **Rules and edge cases:**
  - 1. An invite to an address outside the workspace sends a link with a random token of at least 128 bits.
  - 2. The token opens the event page only.
  - 3. A test asserts that the token opens no other item.
  - 4. An invitee sees the title, time, place, and the host's name.
  - 5. The description is shown only if the host chooses.
  - 6. A member invitee sees the event in their own view as an item they may read.
  - 7. The limits say that an invite link can be forwarded.
- **Data:** an invite row with a token hash.
- **API and events:** invite sent event.
- **UI:** The invite page.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1283, PRM-1284, PRM-1285, PRM-1289
- **Acceptance:**
  - [ ] The token has 128 bits.
  - [ ] It opens one event.
  - [ ] The scope test exists.
  - [ ] Four facts show.
  - [ ] The description is optional.
  - [ ] Members see it as an item.
  - [ ] The forward limit is stated.
- **Test plan:** a token test, a scope test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no event module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1283 Who sees the guest list

- **Parent / sub-features:** parent PRM-1282
- **What it does:** The host chooses whether guests see each other, see counts only, or see nothing.
- **Rules and edge cases:**
  - 1. The default is that guests see counts only.
  - 2. With names shown, a guest sees names and replies.
  - 3. A test asserts that counts only shows no names.
  - 4. The host always sees every name and reply.
  - 5. A guest who hides their name from other guests is shown as a guest.
  - 6. A change applies at once.
  - 7. The limits say that a reply seen once is known.
- **Data:** a guest list setting.
- **API and events:** guest list setting changed event.
- **UI:** The setting.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282
- **Acceptance:**
  - [ ] The default is counts only.
  - [ ] Names can be shown.
  - [ ] The counts test exists.
  - [ ] The host sees all.
  - [ ] Hidden names are masked.
  - [ ] Changes are immediate.
  - [ ] The known limit is stated.
- **Test plan:** a setting test, a mask test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1284 Replies and notes

- **Parent / sub-features:** parent PRM-1282
- **What it does:** A reply is yes, no, or maybe with an optional note, and the note goes to the host only.
- **Rules and edge cases:**
  - 1. A note is private to the host by default.
  - 2. A reply can be changed until the event.
  - 3. A test asserts that other guests never get a note.
  - 4. A reply after the event is refused.
  - 5. The host can send a message to all guests, and it is a message from the host.
  - 6. The limits say that a reply changes what the host plans.
- **Data:** a reply row.
- **API and events:** reply recorded event.
- **UI:** The reply buttons.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282
- **Acceptance:**
  - [ ] Replies have three values.
  - [ ] Notes go to the host.
  - [ ] The note test exists.
  - [ ] Late replies are refused.
  - [ ] Host messages are labelled.
  - [ ] The plan limit is stated.
- **Test plan:** a reply test, a late test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1285 A calendar entry for the invitee

- **Parent / sub-features:** parent PRM-1282
- **What it does:** Adding an event to a calendar app sends the details the host allows and nothing more.
- **Rules and edge cases:**
  - 1. The file holds title, time, place, and a link.
  - 2. The file holds no guest list.
  - 3. A test asserts that the file has no guest names.
  - 4. The link holds the invite token.
  - 5. A change by the host updates the file only through the feed (PRM-1090).
  - 6. The limits say that a file is a copy.
- **Data:** none.
- **API and events:** calendar file made event.
- **UI:** The add button.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282, PRM-1090
- **Acceptance:**
  - [ ] The file has four facts.
  - [ ] No guest list is in it.
  - [ ] The test exists.
  - [ ] The link holds the token.
  - [ ] Updates use the feed.
  - [ ] The copy limit is stated.
- **Test plan:** a file test, a feed test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1286 Cancelling and moving

- **Parent / sub-features:** parent PRM-1282
- **What it does:** A cancel or a move tells every guest, and old links show the new state.
- **Rules and edge cases:**
  - 1. A move changes the time and tells guests with a fixed message.
  - 2. A cancel shows a cancelled page on every link.
  - 3. A test asserts that an old link shows the cancelled state.
  - 4. A moved event keeps replies and asks guests to confirm.
  - 5. The host can hide the reason.
  - 6. The limits say that a guest may not read the message.
- **Data:** a state on the event.
- **API and events:** event cancelled event.
- **UI:** The cancelled page.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282
- **Acceptance:**
  - [ ] Moves tell guests.
  - [ ] Cancels show on links.
  - [ ] The test exists.
  - [ ] Replies stay.
  - [ ] Reasons can be hidden.
  - [ ] The read limit is stated.
- **Test plan:** a move test, a cancel test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1287 Plus ones

- **Parent / sub-features:** parent PRM-1282
- **What it does:** A guest can bring named people only if the host allows, and each added person is a guest with their own token.
- **Rules and edge cases:**
  - 1. The setting is off by default.
  - 2. A plus one is named and counts in the totals.
  - 3. A test asserts that a plus one cannot add another person.
  - 4. The host sees who added whom.
  - 5. A removed guest removes their plus ones.
  - 6. The limits say that a name can be false.
- **Data:** a plus one row.
- **API and events:** plus one added event.
- **UI:** The plus one form.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282
- **Acceptance:**
  - [ ] The setting is off by default.
  - [ ] Plus ones are named.
  - [ ] The test exists.
  - [ ] The host sees the link.
  - [ ] Removal cascades.
  - [ ] The false name limit is stated.
- **Test plan:** a plus one test, a cascade test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1288 Reading the replies later

- **Parent / sub-features:** parent PRM-1282
- **What it does:** After the event, replies are kept for 90 days, our number, and then only counts remain.
- **Rules and edge cases:**
  - 1. Names and replies are removed at 90 days.
  - 2. Counts stay.
  - 3. A test asserts that names are gone at 90 days.
  - 4. A hold keeps them.
  - 5. The host can erase earlier.
  - 6. The limits say that exports already made stay.
- **Data:** a purge time.
- **API and events:** replies purged event.
- **UI:** The retention line.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282, PRM-1130
- **Acceptance:**
  - [ ] Names go at 90 days.
  - [ ] Counts stay.
  - [ ] The test exists.
  - [ ] Holds apply.
  - [ ] Early erase works.
  - [ ] The export limit is stated.
- **Test plan:** a purge test, a hold test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1289 What this cannot promise

- **Parent / sub-features:** parent PRM-1282
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. An invite cannot stop forwarding.
  - 2. An invite cannot prove who replied.
  - 3. An invite cannot hide the host from a guest.
  - 4. An invite cannot recall a calendar file.
  - 5. An invite cannot make a guest read a message.
  - 6. An invite cannot recall an export of replies.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/events.ts` (new).
- **Dependencies:** PRM-1282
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
