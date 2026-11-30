# 11.139 An exam where access is narrowed for a while

During an exam, most of the workspace should be closed to the person. These entries say what narrows and what comes back.

### PRM-1362 Exam mode narrows access for the test window

- **Parent / sub-features:** children PRM-1363, PRM-1364, PRM-1365, PRM-1369
- **What it does:** During an exam window, a person's access is limited to the exam and the items the exam allows.
- **Rules and edge cases:**
  - 1. The window has a start and an end set by staff.
  - 2. The grant for the exam is added and the rest is paused, not removed.
  - 3. A test asserts that a paused item cannot be read in the window.
  - 4. At the end the paused access returns.
  - 5. A person who loses connection keeps the window time.
  - 6. The person sees a banner that exam mode is on.
  - 7. The limits say that the app cannot stop a second device.
- **Data:** a pause set.
- **API and events:** exam mode started event.
- **UI:** The banner.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1363, PRM-1364, PRM-1365, PRM-1369
- **Acceptance:**
  - [ ] The window is set by staff.
  - [ ] Other access is paused.
  - [ ] The pause test exists.
  - [ ] Access returns.
  - [ ] Connection loss keeps the time.
  - [ ] The banner shows.
  - [ ] The second device limit is stated.
- **Test plan:** a pause test, a return test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no exam mode module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1363 Allowed items

- **Parent / sub-features:** parent PRM-1362
- **What it does:** Staff list the items a learner may open in the exam, and the list is shown to the learner before start.
- **Rules and edge cases:**
  - 1. The list is chosen per exam.
  - 2. An item outside the list shows a locked chip.
  - 3. A test asserts that a link to an unlisted item is locked.
  - 4. A listed item is read only unless staff say.
  - 5. The list is not changed after the start.
  - 6. The limits say that a listed item can be copied from.
- **Data:** an allowed list.
- **API and events:** allowed list set event.
- **UI:** The list view.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362, PRM-1106
- **Acceptance:**
  - [ ] The list is per exam.
  - [ ] Others are locked.
  - [ ] The test exists.
  - [ ] Listed items are read only.
  - [ ] The list is fixed at start.
  - [ ] The copy limit is stated.
- **Test plan:** a list test, a lock test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1364 Notifications in the window

- **Parent / sub-features:** parent PRM-1362
- **What it does:** Notifications from other items are held until the end of the window.
- **Rules and edge cases:**
  - 1. Held notices show a count at the end.
  - 2. The exam itself can notify the learner.
  - 3. A test asserts that no other notice is shown in the window.
  - 4. Urgent staff messages pass through if staff mark them.
  - 5. The hold is for the person's own screen.
  - 6. The limits say that another device can show notices.
- **Data:** a held list.
- **API and events:** notices held event.
- **UI:** The count.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362
- **Acceptance:**
  - [ ] Held notices show a count.
  - [ ] The exam can notify.
  - [ ] The test exists.
  - [ ] Staff messages can pass.
  - [ ] The hold is on this screen.
  - [ ] The device limit is stated.
- **Test plan:** a hold test, a pass test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1365 A learner who needs more time

- **Parent / sub-features:** parent PRM-1362
- **What it does:** Staff can give extra time to a person, and it is not shown to other learners.
- **Rules and edge cases:**
  - 1. Extra time is a number of minutes.
  - 2. It is visible to staff and the learner.
  - 3. A test asserts that other learners see no mark.
  - 4. The end time of the person shifts.
  - 5. An extra time record follows the retention line.
  - 6. The limits say that extra time can be inferred from the end time.
- **Data:** a time per person.
- **API and events:** extra time set event.
- **UI:** The time field.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362, PRM-1226
- **Acceptance:**
  - [ ] Extra time is minutes.
  - [ ] Two parties see it.
  - [ ] The test exists.
  - [ ] The end time shifts.
  - [ ] Records follow retention.
  - [ ] The infer limit is stated.
- **Test plan:** a time test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1366 Ending early or late

- **Parent / sub-features:** parent PRM-1362
- **What it does:** A learner can end early, and staff can extend the window for all or one.
- **Rules and edge cases:**
  - 1. An early end is final and is recorded.
  - 2. An extension is logged with a reason.
  - 3. A test asserts that an extension is recorded.
  - 4. The paused access returns at the end for that person.
  - 5. A staff extension after the end needs a second approval (PRM-1030).
  - 6. The limits say that an extension can be unfair.
- **Data:** an end record.
- **API and events:** exam ended event.
- **UI:** The end button.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362, PRM-1030
- **Acceptance:**
  - [ ] Early end is final.
  - [ ] Extensions are logged.
  - [ ] The test exists.
  - [ ] Access returns per person.
  - [ ] Late extensions need approval.
  - [ ] The fairness limit is stated.
- **Test plan:** an end test, an extension test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1367 Evidence after the exam

- **Parent / sub-features:** parent PRM-1362
- **What it does:** The record of what the learner opened is kept for staff for 90 days, our number, and shows items and times.
- **Rules and edge cases:**
  - 1. The record holds item ids and times.
  - 2. It holds no answers.
  - 3. A test asserts that no answer text is in the record.
  - 4. The learner can read their own record.
  - 5. A dispute can ask staff to keep it longer.
  - 6. The limits say that a record shows opening and not reading.
- **Data:** an access record.
- **API and events:** record kept event.
- **UI:** The record view.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362, PRM-1363
- **Acceptance:**
  - [ ] The record holds ids and times.
  - [ ] No answers are included.
  - [ ] The test exists.
  - [ ] The learner reads their own.
  - [ ] A dispute can extend it.
  - [ ] The reading limit is stated.
- **Test plan:** a record test, a dispute test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1368 Practice mode

- **Parent / sub-features:** parent PRM-1362
- **What it does:** A practice mode uses the same narrowing with no record and a banner that says it is practice.
- **Rules and edge cases:**
  - 1. Practice has no grade and no record.
  - 2. The banner says practice.
  - 3. A test asserts that no record is kept.
  - 4. A learner can run it any time.
  - 5. Staff can turn it off.
  - 6. The limits say that a practice is not an exam.
- **Data:** none.
- **API and events:** practice started event.
- **UI:** The banner.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362
- **Acceptance:**
  - [ ] Practice has no record.
  - [ ] The banner says practice.
  - [ ] The test exists.
  - [ ] Learners can run it.
  - [ ] Staff can turn it off.
  - [ ] The limit is stated.
- **Test plan:** a record test, a banner test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1369 What this cannot promise

- **Parent / sub-features:** parent PRM-1362
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. Exam mode cannot stop a second device.
  - 2. Exam mode cannot stop copying from a listed item.
  - 3. Exam mode cannot hide extra time fully.
  - 4. Exam mode cannot show reading from opening.
  - 5. Exam mode cannot make an extension fair.
  - 6. Exam mode cannot stop notices on another device.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/exam-mode.ts` (new).
- **Dependencies:** PRM-1362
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
