# 11.127 Reminders about items other people can see

A reminder can show private plans in a shared item. These entries say who sees a reminder.

### PRM-1266 A reminder belongs to a person

- **Parent / sub-features:** children PRM-1267, PRM-1268, PRM-1269, PRM-1273
- **What it does:** A reminder set by a person is visible to that person only, even on a shared item.
- **Rules and edge cases:**
  - 1. A reminder shows an item title and a time to its owner.
  - 2. Other readers of the item do not see it.
  - 3. A test asserts that a reminder is absent from another reader's payload.
  - 4. A reminder stops when the owner loses access to the item.
  - 5. A reminder on a deleted item is removed.
  - 6. A reminder text of up to 140 characters is stored and shown only to the owner.
  - 7. The limits say that a notification on a shared screen shows the text.
- **Data:** a reminder row per person.
- **API and events:** reminder set event.
- **UI:** The reminder button.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1267, PRM-1268, PRM-1269, PRM-1273
- **Acceptance:**
  - [ ] Reminders are personal.
  - [ ] Others do not see them.
  - [ ] The payload test exists.
  - [ ] Lost access ends them.
  - [ ] Deleted items remove them.
  - [ ] The text is capped.
  - [ ] The screen limit is stated.
- **Test plan:** a payload test, an access test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no reminder module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1267 Reminding someone else

- **Parent / sub-features:** parent PRM-1266
- **What it does:** A person can remind another person about an item only if both can read it, and the other person can mute it.
- **Rules and edge cases:**
  - 1. The target must be able to read the item.
  - 2. The target sees who asked and the text.
  - 3. A test asserts that a remind of someone without access is refused.
  - 4. The target can mute reminders from that person.
  - 5. A person may send 10 reminders a day, our number.
  - 6. The limits say that a reminder can feel like pressure.
- **Data:** a reminder with an asker.
- **API and events:** reminder sent event.
- **UI:** The remind menu.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266
- **Acceptance:**
  - [ ] Targets must read the item.
  - [ ] The asker is shown.
  - [ ] The refusal test exists.
  - [ ] Mute is possible.
  - [ ] The rate is 10 a day.
  - [ ] The pressure limit is stated.
- **Test plan:** an access test, a mute test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1268 Due dates on shared items

- **Parent / sub-features:** parent PRM-1266
- **What it does:** A due date on a shared item is visible to those who read the item, and a person's own plan on it is not.
- **Rules and edge cases:**
  - 1. A due date is an item field.
  - 2. A personal plan date is separate and private.
  - 3. A test asserts that a plan date is not in the item payload.
  - 4. A due date change is noted in history.
  - 5. A calendar feed shows the due date only for items the owner may read (PRM-1090).
  - 6. The limits say that a due date tells people when work is expected.
- **Data:** a due field and a plan field.
- **API and events:** due changed event.
- **UI:** The date field.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266, PRM-1090
- **Acceptance:**
  - [ ] Due dates are item fields.
  - [ ] Plan dates are private.
  - [ ] The test exists.
  - [ ] Changes are noted.
  - [ ] Feeds follow reading rights.
  - [ ] The expectation limit is stated.
- **Test plan:** a field test, a feed test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1269 Notifications at a time

- **Parent / sub-features:** parent PRM-1266
- **What it does:** A reminder notification shows the item title unless the person hides titles on the lock screen.
- **Rules and edge cases:**
  - 1. The setting hides titles by default for items marked private.
  - 2. A hidden title shows a fixed label.
  - 3. A test asserts that a private item notice has the fixed label.
  - 4. The setting is per device.
  - 5. A vault item never has a notice with a title (ENC-1028 covers surfaces).
  - 6. The limits say that a label shows that a reminder fired.
- **Data:** a device setting.
- **API and events:** none.
- **UI:** The notification.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266, ENC-1028
- **Acceptance:**
  - [ ] Private titles are hidden by default.
  - [ ] A label shows.
  - [ ] The test exists.
  - [ ] The setting is per device.
  - [ ] Vault items follow the surface rule.
  - [ ] The fired limit is stated.
- **Test plan:** a notice test, a device test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1270 Recurring reminders

- **Parent / sub-features:** parent PRM-1266
- **What it does:** A recurring reminder follows the person and stops when access ends.
- **Rules and edge cases:**
  - 1. A recurrence is stored on the reminder.
  - 2. The next time is computed on the server in the person's zone.
  - 3. A test asserts that an access loss stops the series.
  - 4. A person can end a series at any time.
  - 5. A series has a cap of 365 occurrences, our number.
  - 6. The limits say that a time zone change can move a reminder.
- **Data:** a recurrence rule.
- **API and events:** series ended event.
- **UI:** The recurrence picker.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266
- **Acceptance:**
  - [ ] The rule is stored.
  - [ ] Times use the person's zone.
  - [ ] The test exists.
  - [ ] A person can end a series.
  - [ ] The cap is 365.
  - [ ] The zone limit is stated.
- **Test plan:** a series test, a zone test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1271 Snooze and done

- **Parent / sub-features:** parent PRM-1266
- **What it does:** Done and snooze states are personal and do not change the item for others.
- **Rules and edge cases:**
  - 1. A done state belongs to the person.
  - 2. A snooze lasts up to 7 days, our number.
  - 3. A test asserts that done on a reminder does not change the item.
  - 4. An item marked done by the owner is a separate state.
  - 5. A personal done is not in the history of the item.
  - 6. The limits say that a person can lose track of reminders.
- **Data:** a state per reminder.
- **API and events:** reminder done event.
- **UI:** The snooze menu.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266
- **Acceptance:**
  - [ ] Done is personal.
  - [ ] Snooze is capped at 7 days.
  - [ ] The test exists.
  - [ ] Item done is separate.
  - [ ] History skips it.
  - [ ] The track limit is stated.
- **Test plan:** a state test, a history test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1272 Reminders after a role change

- **Parent / sub-features:** parent PRM-1266
- **What it does:** A reminder on an item stays only if the person still reads the item.
- **Rules and edge cases:**
  - 1. A role change from editor to viewer keeps the reminder.
  - 2. A role change to no access removes it.
  - 3. A test asserts that a reminder is removed at the end of access.
  - 4. The owner is told of the count removed.
  - 5. A reminder is not moved to another person.
  - 6. The limits say that a removal is silent for the item's other readers.
- **Data:** none.
- **API and events:** reminders removed event.
- **UI:** The count note.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266, PRM-410
- **Acceptance:**
  - [ ] Viewers keep reminders.
  - [ ] No access removes them.
  - [ ] The test exists.
  - [ ] The owner sees a count.
  - [ ] Reminders are not moved.
  - [ ] The silent limit is stated.
- **Test plan:** a role test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1273 What this cannot promise

- **Parent / sub-features:** parent PRM-1266
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A reminder cannot hide that it fired from a nearby screen.
  - 2. A reminder cannot stop pressure.
  - 3. A reminder cannot hide a due date from readers.
  - 4. A reminder cannot be sure of the person's zone.
  - 5. A reminder cannot track every plan.
  - 6. A reminder cannot recall a notice.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/reminders.ts` (new).
- **Dependencies:** PRM-1266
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
