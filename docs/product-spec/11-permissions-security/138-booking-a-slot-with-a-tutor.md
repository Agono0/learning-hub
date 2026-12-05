# 11.138 Booking a slot with a tutor

A tutor offers slots and learners book them. These entries say who sees the slots and the bookings.

### PRM-1354 Slots are visible by audience

- **Parent / sub-features:** children PRM-1355, PRM-1356, PRM-1357, PRM-1361
- **What it does:** A tutor's slots are visible to the people the tutor chooses, and a booking is visible to the tutor and the learner.
- **Rules and edge cases:**
  - 1. A slot has a time, a length, and an audience.
  - 2. A booked slot shows as taken to others without a name.
  - 3. A test asserts that a taken slot shows no learner name.
  - 4. A learner sees their own bookings.
  - 5. The tutor sees every booking.
  - 6. A guest can book only if the tutor allows.
  - 7. The limits say that a taken mark shows that someone booked.
- **Data:** a slot row and a booking row.
- **API and events:** slot booked event.
- **UI:** The slot picker.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1355, PRM-1356, PRM-1357, PRM-1361
- **Acceptance:**
  - [ ] Slots have audiences.
  - [ ] Taken slots hide names.
  - [ ] The name test exists.
  - [ ] Learners see their bookings.
  - [ ] The tutor sees all.
  - [ ] Guests need permission.
  - [ ] The taken limit is stated.
- **Test plan:** a slot test, a name test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no booking module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1355 A booking note

- **Parent / sub-features:** parent PRM-1354
- **What it does:** A learner can add a note to a booking, and only the tutor reads it.
- **Rules and edge cases:**
  - 1. A note is up to 300 characters, our number.
  - 2. A note is plain text.
  - 3. A test asserts that other learners never see notes.
  - 4. A note can hold private data, so the screen warns.
  - 5. Notes follow the retention line.
  - 6. The limits say that a note can be forwarded by the tutor.
- **Data:** a note per booking.
- **API and events:** booking note event.
- **UI:** The note field.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354
- **Acceptance:**
  - [ ] Notes are capped.
  - [ ] Notes are plain text.
  - [ ] The test exists.
  - [ ] A warning shows.
  - [ ] Retention applies.
  - [ ] The forward limit is stated.
- **Test plan:** a note test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Notes follow text direction.

### PRM-1356 Cancelling and no shows

- **Parent / sub-features:** parent PRM-1354
- **What it does:** A booking can be cancelled up to a set time, and a no show is recorded for the tutor only.
- **Rules and edge cases:**
  - 1. The default cancel window is 2 hours, our number.
  - 2. A late cancel is marked.
  - 3. A test asserts that a no show mark is not visible to other learners.
  - 4. A learner sees their own marks.
  - 5. A tutor can clear a mark.
  - 6. The limits say that a mark can feel like a penalty.
- **Data:** a state per booking.
- **API and events:** booking cancelled event.
- **UI:** The cancel button.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354
- **Acceptance:**
  - [ ] The window is 2 hours.
  - [ ] Late cancels are marked.
  - [ ] The test exists.
  - [ ] Learners see their marks.
  - [ ] Tutors can clear.
  - [ ] The penalty limit is stated.
- **Test plan:** a cancel test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1357 Shared calendar of a team of tutors

- **Parent / sub-features:** parent PRM-1354
- **What it does:** A team calendar shows slots without learner names to the team, and names only to the tutor who owns the slot.
- **Rules and edge cases:**
  - 1. The team sees times and tutors.
  - 2. Names show only to the slot's owner.
  - 3. A test asserts that a teammate payload has no learner name.
  - 4. A manager sees counts and no names.
  - 5. A change of owner moves the booking with a note.
  - 6. The limits say that a team can infer a learner from a time.
- **Data:** a team calendar view.
- **API and events:** team view opened event.
- **UI:** The team calendar.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354
- **Acceptance:**
  - [ ] The team sees times.
  - [ ] Names show to the owner only.
  - [ ] The test exists.
  - [ ] Managers see counts.
  - [ ] Owner changes carry a note.
  - [ ] The infer limit is stated.
- **Test plan:** a team test, a manager test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1358 Video links

- **Parent / sub-features:** parent PRM-1354
- **What it does:** A booking holds a meeting link that only the two people can open.
- **Rules and edge cases:**
  - 1. The link is a random value of at least 128 bits.
  - 2. The link opens at 10 minutes before the slot and closes after.
  - 3. A test asserts that the link fails outside that time.
  - 4. A link is not shown in the team calendar.
  - 5. A link is replaced when the slot is moved.
  - 6. The limits say that a link can be forwarded.
- **Data:** a link hash.
- **API and events:** link opened event.
- **UI:** The join button.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354, PRM-1357
- **Acceptance:**
  - [ ] The link has 128 bits.
  - [ ] It opens in a window.
  - [ ] The time test exists.
  - [ ] It is hidden from the team.
  - [ ] It is replaced on a move.
  - [ ] The forward limit is stated.
- **Test plan:** a link test, a window test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1359 Reminders to both

- **Parent / sub-features:** parent PRM-1354
- **What it does:** A reminder shows the time and the tutor's name to the learner and the learner's first name to the tutor.
- **Rules and edge cases:**
  - 1. A reminder sends fixed text and a time.
  - 2. A reminder is sent 1 day and 1 hour before, our numbers.
  - 3. A test asserts that the reminder has no note text.
  - 4. A learner can turn them off.
  - 5. A tutor can turn off their own.
  - 6. The limits say that a reminder on a shared screen shows the names.
- **Data:** a reminder setting.
- **API and events:** reminder sent event.
- **UI:** The reminder.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354
- **Acceptance:**
  - [ ] Reminders have fixed text.
  - [ ] Two times exist.
  - [ ] The test exists.
  - [ ] Learners can turn off.
  - [ ] Tutors can turn off.
  - [ ] The screen limit is stated.
- **Test plan:** a reminder test, a setting test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1360 Records of sessions

- **Parent / sub-features:** parent PRM-1354
- **What it does:** After a session the tutor can add a private note, and the learner sees only a summary the tutor chooses to share.
- **Rules and edge cases:**
  - 1. A private note is the tutor's.
  - 2. A shared summary shows to the learner.
  - 3. A test asserts that a private note is absent from the learner payload.
  - 4. Notes follow the progress rules (PRM-1226).
  - 5. A note on a young learner is visible to a staff owner if the workspace sets it.
  - 6. The limits say that the tutor can describe the learner to others.
- **Data:** a note and a summary.
- **API and events:** session note event.
- **UI:** The note editor.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354, PRM-1226
- **Acceptance:**
  - [ ] Private notes exist.
  - [ ] A summary can be shared.
  - [ ] The test exists.
  - [ ] Progress rules apply.
  - [ ] Staff owners can see notes for young learners.
  - [ ] The describe limit is stated.
- **Test plan:** a note test, a summary test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1361 What this cannot promise

- **Parent / sub-features:** parent PRM-1354
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A booking cannot hide that a slot was taken.
  - 2. A booking cannot stop a link being forwarded.
  - 3. A booking cannot stop a team inferring a learner from a time.
  - 4. A booking cannot stop a tutor describing a learner.
  - 5. A booking cannot hide names on a shared screen.
  - 6. A booking cannot make a mark feel neutral.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/office-hours.ts` (new).
- **Dependencies:** PRM-1354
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
