# 11.135 Attendance and check in records

A class or event may record who came. These entries say who sees the record and how it is corrected.

### PRM-1330 A record is made by staff and read by the person

- **Parent / sub-features:** children PRM-1331, PRM-1332, PRM-1333, PRM-1337
- **What it does:** A check in is made by a leader or by the person, and the person can always read their own record.
- **Rules and edge cases:**
  - 1. A record holds the person, the session, the time, and the mark.
  - 2. The mark is present, late, or absent.
  - 3. A leader of the group can write marks for the group's sessions only.
  - 4. A test asserts that a leader of another group cannot write a mark.
  - 5. A person reads their own marks and not other people's.
  - 6. A mark made by the person is labelled self check in.
  - 7. The limits say that a mark is a statement and not proof.
- **Data:** an attendance row.
- **API and events:** check in recorded event.
- **UI:** The attendance list.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1331, PRM-1332, PRM-1333, PRM-1337
- **Acceptance:**
  - [ ] A record has four facts.
  - [ ] Three marks exist.
  - [ ] Leaders write for their group.
  - [ ] The other group test exists.
  - [ ] People read their own.
  - [ ] Self marks are labelled.
  - [ ] The statement limit is stated.
- **Test plan:** a write test, a read test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no attendance module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1331 Check in by code

- **Parent / sub-features:** parent PRM-1330
- **What it does:** A session can show a code that people type to check in, and the code changes every 30 seconds.
- **Rules and edge cases:**
  - 1. A code has 6 digits, our number.
  - 2. A code is valid for its window and one grace window.
  - 3. A test asserts that an old code is refused.
  - 4. Checking in needs the person to be signed in and in the group.
  - 5. A code shown on a shared screen can be copied by a person far away.
  - 6. The limits say that a code cannot prove presence.
- **Data:** a code seed per session.
- **API and events:** code used event.
- **UI:** The code screen.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330
- **Acceptance:**
  - [ ] Codes have 6 digits.
  - [ ] Windows are two.
  - [ ] The old code test exists.
  - [ ] Sign in and membership are needed.
  - [ ] The copy risk is stated.
  - [ ] The presence limit is stated.
- **Test plan:** a code test, a window test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Digits show in the app locale.

### PRM-1332 Corrections

- **Parent / sub-features:** parent PRM-1330
- **What it does:** A mark can be corrected by a leader, and the earlier mark stays in the record with the time.
- **Rules and edge cases:**
  - 1. A correction needs a reason line.
  - 2. The earlier mark stays visible to staff.
  - 3. A test asserts that a correction keeps the old mark.
  - 4. The person is told of the change.
  - 5. A correction after the term closes needs a second approval (PRM-1030).
  - 6. The limits say that a person may have used the old mark.
- **Data:** a correction row.
- **API and events:** mark corrected event.
- **UI:** The correction dialog.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330, PRM-1030
- **Acceptance:**
  - [ ] Corrections need a reason.
  - [ ] Old marks stay.
  - [ ] The test exists.
  - [ ] The person is told.
  - [ ] Closed terms need approval.
  - [ ] The use limit is stated.
- **Test plan:** a correction test, an approval test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1333 Absence notes

- **Parent / sub-features:** parent PRM-1330
- **What it does:** A person or guardian can add a note to an absence, and the note is visible to staff only.
- **Rules and edge cases:**
  - 1. A note is plain text of up to 300 characters, our number.
  - 2. A note from a guardian is labelled so.
  - 3. A test asserts that other learners never see notes.
  - 4. A note can hold health information, so the screen warns.
  - 5. Notes follow the retention line.
  - 6. The limits say that a note can hold private data.
- **Data:** a note per absence.
- **API and events:** note added event.
- **UI:** The note field.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330, PRM-1226
- **Acceptance:**
  - [ ] Notes are capped.
  - [ ] Guardian notes are labelled.
  - [ ] The other learner test exists.
  - [ ] A warning shows.
  - [ ] Retention applies.
  - [ ] The private data limit is stated.
- **Test plan:** a note test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Notes follow text direction.

### PRM-1334 Patterns and alerts

- **Parent / sub-features:** parent PRM-1330
- **What it does:** The service can show a leader a count of missed sessions and never ranks people.
- **Rules and edge cases:**
  - 1. A count over a set number shows for the leader.
  - 2. The default is 3, our number.
  - 3. A test asserts that no ranking is made.
  - 4. An alert goes to the leader and not to others.
  - 5. A learner sees their own count.
  - 6. The limits say that a count does not explain a cause.
- **Data:** a count per person.
- **API and events:** absence alert event.
- **UI:** The alert.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330, PRM-1332
- **Acceptance:**
  - [ ] A count shows after 3.
  - [ ] No ranking exists.
  - [ ] The test exists.
  - [ ] Only the leader is told.
  - [ ] Learners see their count.
  - [ ] The cause limit is stated.
- **Test plan:** a count test, a rank test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1335 Export of attendance

- **Parent / sub-features:** parent PRM-1330
- **What it does:** An export needs the export grant and holds names and marks for the leader's group only.
- **Rules and edge cases:**
  - 1. The export follows the print rule (PRM-1122).
  - 2. The export holds no notes by default.
  - 3. A test asserts that notes are absent unless chosen.
  - 4. An export is logged with the group and count.
  - 5. A large export is a file.
  - 6. The limits say that a sheet is outside the product.
- **Data:** none.
- **API and events:** attendance exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330, PRM-1122
- **Acceptance:**
  - [ ] The export follows print rules.
  - [ ] Notes are optional.
  - [ ] The test exists.
  - [ ] The log has two facts.
  - [ ] Large exports are files.
  - [ ] The sheet limit is stated.
- **Test plan:** an export test, a note test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1336 Records when a person leaves

- **Parent / sub-features:** parent PRM-1330
- **What it does:** A person who leaves a group keeps their own record, and the group keeps counts after 90 days.
- **Rules and edge cases:**
  - 1. The person's record stays in their account.
  - 2. Group names are removed from counts at 90 days.
  - 3. A test asserts that names are removed at 90 days.
  - 4. A leader loses the view at once.
  - 5. A request to erase goes through requests (PRM-1130).
  - 6. The limits say that a leader may remember.
- **Data:** none.
- **API and events:** member left event.
- **UI:** The retention line.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330, PRM-1130
- **Acceptance:**
  - [ ] The record stays.
  - [ ] Names leave counts at 90 days.
  - [ ] The test exists.
  - [ ] The leader view ends.
  - [ ] Erasure uses requests.
  - [ ] The memory limit is stated.
- **Test plan:** a leave test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1337 What this cannot promise

- **Parent / sub-features:** parent PRM-1330
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A check in cannot prove presence.
  - 2. A check in cannot stop a copied code.
  - 3. A check in cannot undo what was used.
  - 4. A check in cannot keep notes free of private data.
  - 5. A check in cannot explain a cause.
  - 6. A check in cannot control an exported sheet.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/attendance.ts` (new).
- **Dependencies:** PRM-1330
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
