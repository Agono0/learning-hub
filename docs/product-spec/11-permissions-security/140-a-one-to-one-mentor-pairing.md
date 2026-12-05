# 11.140 A one to one mentor pairing

A mentor and a mentee share some things and not others. These entries say what each can see.

### PRM-1370 A pairing is a small shared space

- **Parent / sub-features:** children PRM-1371, PRM-1372, PRM-1373, PRM-1377
- **What it does:** A mentor pairing creates a space where both people see what is placed there and nothing else of the other.
- **Rules and edge cases:**
  - 1. A pairing is made by an invite that both accept.
  - 2. Either person can end it at any time.
  - 3. A test asserts that the pairing space shows only placed items.
  - 4. Placing an item is the owner's act.
  - 5. The pairing shows each person's name and photo as their profile allows.
  - 6. A staff owner can see that a pairing exists and not its content.
  - 7. The limits say that a mentor can describe what they saw.
- **Data:** a pairing row.
- **API and events:** pairing started event.
- **UI:** The pairing page.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1371, PRM-1372, PRM-1373, PRM-1377
- **Acceptance:**
  - [ ] Both accept.
  - [ ] Either can end.
  - [ ] The placed items test exists.
  - [ ] Placing is the owner's act.
  - [ ] Profile fields follow settings.
  - [ ] Staff see existence only.
  - [ ] The describe limit is stated.
- **Test plan:** a pairing test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no mentoring module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1371 Notes by the mentor

- **Parent / sub-features:** parent PRM-1370
- **What it does:** A mentor can keep private notes about the mentee, and the mentee can ask what notes exist.
- **Rules and edge cases:**
  - 1. A private note is the mentor's.
  - 2. A summary of what notes exist is available to the mentee as a count and kinds.
  - 3. A test asserts that the mentee cannot read a note.
  - 4. A shared note is visible to both.
  - 5. A note on a young mentee is visible to a staff owner if the workspace sets it.
  - 6. The limits say that a count shows that notes exist.
- **Data:** a note visibility value.
- **API and events:** note shared event.
- **UI:** The notes panel.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370, PRM-1226
- **Acceptance:**
  - [ ] Private notes exist.
  - [ ] A summary shows counts.
  - [ ] The test exists.
  - [ ] Shared notes show to both.
  - [ ] Staff owners can see for young mentees.
  - [ ] The count limit is stated.
- **Test plan:** a note test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1372 Safeguards for a young mentee

- **Parent / sub-features:** parent PRM-1370
- **What it does:** A pairing with a young mentee needs a staff owner and shows a notice to the mentee on how to report.
- **Rules and edge cases:**
  - 1. The age line is set by the workspace.
  - 2. A staff owner is added at the start.
  - 3. A test asserts that a young pairing has a staff owner.
  - 4. The mentee sees a report button on the pairing page.
  - 5. A report goes to the staff owner and not the mentor.
  - 6. The limits say that the app does not check age.
- **Data:** a kind value.
- **API and events:** safeguard set event.
- **UI:** The report button.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370, PRM-1234
- **Acceptance:**
  - [ ] The age line is set.
  - [ ] A staff owner is added.
  - [ ] The test exists.
  - [ ] A report button shows.
  - [ ] Reports skip the mentor.
  - [ ] The age limit is stated.
- **Test plan:** a safeguard test, a report test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1373 Messages in a pairing

- **Parent / sub-features:** parent PRM-1370
- **What it does:** Messages are visible to both people and to the staff owner only when a report is made.
- **Rules and edge cases:**
  - 1. Messages are kept for the life of the pairing.
  - 2. A report opens the thread to the staff owner.
  - 3. A test asserts that staff cannot read messages without a report.
  - 4. Both people are told that a report gave access.
  - 5. Messages are deleted 30 days after the pairing ends, our number.
  - 6. The limits say that messages can be quoted outside.
- **Data:** a message row.
- **API and events:** thread opened by report event.
- **UI:** The thread.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370, PRM-1372
- **Acceptance:**
  - [ ] Messages last for the pairing.
  - [ ] Reports open the thread.
  - [ ] The test exists.
  - [ ] Both are told.
  - [ ] Deletion is at 30 days.
  - [ ] The quote limit is stated.
- **Test plan:** a thread test, a notice test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1374 Goals and progress

- **Parent / sub-features:** parent PRM-1370
- **What it does:** A shared goal list shows both people's updates, and a private progress note stays private to its author.
- **Rules and edge cases:**
  - 1. Goals are shared items in the pairing.
  - 2. A private note is not part of the pairing.
  - 3. A test asserts that a private note is not in the other's payload.
  - 4. Progress follows the progress rules when it comes from a course (PRM-1226).
  - 5. Completion marks name who marked.
  - 6. The limits say that a mark can be disputed.
- **Data:** a goal item.
- **API and events:** goal updated event.
- **UI:** The goal list.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370, PRM-1226
- **Acceptance:**
  - [ ] Goals are shared.
  - [ ] Private notes stay private.
  - [ ] The test exists.
  - [ ] Course progress follows rules.
  - [ ] Marks name the marker.
  - [ ] The dispute limit is stated.
- **Test plan:** a goal test, a private test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1375 Ending a pairing

- **Parent / sub-features:** parent PRM-1370
- **What it does:** Ending a pairing removes both people's access to the other's placed items and keeps each person's own items.
- **Rules and edge cases:**
  - 1. Access to placed items ends at once.
  - 2. Each person can export what they placed.
  - 3. A test asserts that access ends on end.
  - 4. The pairing record is kept as a short line.
  - 5. A new pairing needs new invites.
  - 6. The limits say that a person remembers what they saw.
- **Data:** an end time.
- **API and events:** pairing ended event.
- **UI:** The end dialog.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370
- **Acceptance:**
  - [ ] Access ends at once.
  - [ ] Exports are possible.
  - [ ] The test exists.
  - [ ] A short record stays.
  - [ ] New pairings need invites.
  - [ ] The memory limit is stated.
- **Test plan:** an end test, an export test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1376 Matching

- **Parent / sub-features:** parent PRM-1370
- **What it does:** A matching service suggests pairs from stated interests only, and a suggestion shows no private profile fields.
- **Rules and edge cases:**
  - 1. Matching uses fields people chose to share.
  - 2. A suggestion shows name, photo, and shared topics.
  - 3. A test asserts that no private field appears in a suggestion.
  - 4. A person can opt out of matching.
  - 5. Matching never pairs without both accepting.
  - 6. The limits say that a suggestion shows that a person opted in.
- **Data:** an opt in flag.
- **API and events:** match suggested event.
- **UI:** The suggestion card.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370, PRM-1154
- **Acceptance:**
  - [ ] Matching uses shared fields.
  - [ ] Suggestions show three facts.
  - [ ] The test exists.
  - [ ] Opt out works.
  - [ ] Both accept.
  - [ ] The opt in limit is stated.
- **Test plan:** a match test, an opt out test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1377 What this cannot promise

- **Parent / sub-features:** parent PRM-1370
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A pairing cannot stop a mentor describing a mentee.
  - 2. A pairing cannot make a count of notes hidden.
  - 3. A pairing cannot verify age.
  - 4. A pairing cannot stop quoting outside.
  - 5. A pairing cannot take back what was seen.
  - 6. A pairing cannot hide that a person opted in.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/mentoring.ts` (new).
- **Dependencies:** PRM-1370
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
