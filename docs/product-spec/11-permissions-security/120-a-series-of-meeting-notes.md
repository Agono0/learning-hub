# 11.120 A series of meeting notes

A recurring meeting makes many items that share people. These entries say how access carries across the series.

### PRM-1210 The series has an audience and each note inherits it

- **Parent / sub-features:** children PRM-1211, PRM-1212, PRM-1213, PRM-1217
- **What it does:** A new note in a series takes the series audience at the time it is made.
- **Rules and edge cases:**
  - 1. The series audience is a list of people and groups.
  - 2. A new note copies the audience and not a live link to it.
  - 3. A change to the series applies to future notes only unless the owner chooses to apply it to old ones.
  - 4. A test asserts that adding a person to the series does not open old notes by default.
  - 5. The owner sees a count of old notes before applying a change to them.
  - 6. A removed person loses access to old notes only if the owner applies it.
  - 7. The limits say that a person who was in the series knows what was said.
- **Data:** a series row with an audience list.
- **API and events:** series audience changed event.
- **UI:** The series settings.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1211, PRM-1212, PRM-1213, PRM-1217
- **Acceptance:**
  - [ ] A new note copies the audience.
  - [ ] Changes apply to future notes.
  - [ ] The old note test exists.
  - [ ] A count shows before apply.
  - [ ] Removal can reach old notes.
  - [ ] The memory limit is stated.
- **Test plan:** an audience test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no series module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1211 One occasion with extra people

- **Parent / sub-features:** parent PRM-1210
- **What it does:** A single meeting can add a guest without changing the series.
- **Rules and edge cases:**
  - 1. An added person is on that note only.
  - 2. The series list stays the same.
  - 3. A test asserts that the next note has no extra guest.
  - 4. A guest follows the guest rules (PRM-800).
  - 5. A note shows who is an extra.
  - 6. The limits say that a person can forward the notes.
- **Data:** an extra list per note.
- **API and events:** extra added event.
- **UI:** The people chip.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210, PRM-800
- **Acceptance:**
  - [ ] Extras are per note.
  - [ ] The series is unchanged.
  - [ ] The test exists.
  - [ ] Guests follow rules.
  - [ ] Extras are marked.
  - [ ] The forward limit is stated.
- **Test plan:** an extra test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1212 Private lines inside a note

- **Parent / sub-features:** parent PRM-1210
- **What it does:** A note can hold a private section for the person who wrote it.
- **Rules and edge cases:**
  - 1. A private section is visible to its author only.
  - 2. A private section stays private when the note is copied into the next one.
  - 3. A test asserts that the next note does not carry another person's private section.
  - 4. A private section is not in search or exports of others.
  - 5. The author is told that it stays private.
  - 6. The limits say that a private section can hold something that should have been shared.
- **Data:** a section audience.
- **API and events:** none.
- **UI:** The private mark.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210
- **Acceptance:**
  - [ ] Private sections show to the author.
  - [ ] Copies do not carry them.
  - [ ] The test exists.
  - [ ] Search and exports skip them.
  - [ ] The author is told.
  - [ ] The shared limit is stated.
- **Test plan:** a copy test, a search test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1213 Action items that leave the note

- **Parent / sub-features:** parent PRM-1210
- **What it does:** An action item can be assigned to a person who then sees only the item and the line around it.
- **Rules and edge cases:**
  - 1. An assignee sees the item text and the title of the note if allowed.
  - 2. An assignee does not see the rest of the note.
  - 3. A test asserts that an assignee cannot read other lines.
  - 4. The note title can be hidden from assignees by a setting.
  - 5. The assignee's view shows the owner.
  - 6. The limits say that an item can carry sensitive words.
- **Data:** an item share row.
- **API and events:** action assigned event.
- **UI:** The task view.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210
- **Acceptance:**
  - [ ] Assignees see the item.
  - [ ] They do not see the note.
  - [ ] The line test exists.
  - [ ] The title can be hidden.
  - [ ] The owner shows.
  - [ ] The words limit is stated.
- **Test plan:** an item test, a title test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1214 Ending a series

- **Parent / sub-features:** parent PRM-1210
- **What it does:** Ending a series keeps the notes and stops new ones from being made.
- **Rules and edge cases:**
  - 1. The series is archived and the notes keep their own audiences.
  - 2. A test asserts that no note is made after the end.
  - 3. The series owner can reopen it.
  - 4. People removed from the series keep the access they had to each note unless the owner changes it.
  - 5. The end is shown in the series header.
  - 6. The limits say that ended is not hidden.
- **Data:** an ended time.
- **API and events:** series ended event.
- **UI:** The series header.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210
- **Acceptance:**
  - [ ] Notes stay.
  - [ ] No new notes appear.
  - [ ] The test exists.
  - [ ] Access stays by default.
  - [ ] The header shows the end.
  - [ ] The hidden limit is stated.
- **Test plan:** an end test, an access test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1215 Joining late

- **Parent / sub-features:** parent PRM-1210
- **What it does:** A person added to a series can ask to see earlier notes, and the owner answers for each.
- **Rules and edge cases:**
  - 1. An ask lists the notes by date and not by title.
  - 2. The owner answers yes or no for each or for all.
  - 3. A test asserts that titles are hidden in the ask.
  - 4. An approval is a normal share and follows approval rules (PRM-1030).
  - 5. The ask lapses after 30 days, our number.
  - 6. The limits say that a no does not stop the person from hearing about the notes.
- **Data:** an ask row.
- **API and events:** earlier notes asked event.
- **UI:** The ask screen.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210, PRM-1030
- **Acceptance:**
  - [ ] The ask lists dates.
  - [ ] The owner answers.
  - [ ] The title test exists.
  - [ ] Approvals follow rules.
  - [ ] The ask lapses at 30 days.
  - [ ] The hearing limit is stated.
- **Test plan:** an ask test, a lapse test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1216 A series shared with another workspace

- **Parent / sub-features:** parent PRM-1210
- **What it does:** A partner workspace can join a series and sees only the notes made from the join date.
- **Rules and edge cases:**
  - 1. The partner list is shown on the series.
  - 2. Old notes are closed to the partner by default.
  - 3. A test asserts that the partner cannot read notes before the join date.
  - 4. The partner's people follow guest rules.
  - 5. The partner can be removed in one step.
  - 6. The limits say that notes made while joined stay with the partner.
- **Data:** a partner list.
- **API and events:** partner joined event.
- **UI:** The partner list.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210, PRM-800
- **Acceptance:**
  - [ ] Partners are listed.
  - [ ] Old notes are closed.
  - [ ] The test exists.
  - [ ] Guests follow rules.
  - [ ] Removal is one step.
  - [ ] The stay limit is stated.
- **Test plan:** a join test, a removal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1217 What this cannot promise

- **Parent / sub-features:** parent PRM-1210
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A series cannot make people forget what was said.
  - 2. A series cannot hide that a series exists from its members.
  - 3. A series cannot control forwards.
  - 4. A series cannot keep a private section from being wrong.
  - 5. A series cannot recall notes held by a partner.
  - 6. A series cannot make one note represent the whole meeting.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/series.ts` (new).
- **Dependencies:** PRM-1210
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
