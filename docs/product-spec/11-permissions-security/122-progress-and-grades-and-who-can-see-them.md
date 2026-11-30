# 11.122 Progress and grades and who can see them

Learning data is personal. These entries say who sees a learner progress and how a group view is limited.

### PRM-1226 A learner owns their progress

- **Parent / sub-features:** children PRM-1227, PRM-1228, PRM-1229, PRM-1233
- **What it does:** A learner can always see their own progress, and others see it only by a stated grant.
- **Rules and edge cases:**
  - 1. Progress covers completion, scores, time spent, and notes by a teacher.
  - 2. A learner reads all of their own progress except private teacher notes marked as such.
  - 3. A tutor sees progress only for learners in groups the tutor leads.
  - 4. A test asserts that a tutor of another group cannot read a learner's progress.
  - 5. A workspace owner sees counts and not a person's scores by default.
  - 6. A grant to a parent or guardian is made by the learner or by the account holder.
  - 7. The limits say that a score shown to a person is known to them.
- **Data:** a progress row per learner and item.
- **API and events:** progress viewed event.
- **UI:** The progress page.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1227, PRM-1228, PRM-1229, PRM-1233
- **Acceptance:**
  - [ ] Progress has four kinds.
  - [ ] Learners read their own.
  - [ ] Tutors are limited to groups.
  - [ ] The other group test exists.
  - [ ] Owners see counts.
  - [ ] Guardian grants are explicit.
  - [ ] The known limit is stated.
- **Test plan:** a role test, a group test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no progress module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1227 Comparing with other learners

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A learner can see a rank or average only if the group shows it, and a small group shows none.
- **Rules and edge cases:**
  - 1. The setting is per group and off by default.
  - 2. An average is shown only for groups of at least five learners, our number.
  - 3. A test asserts that a group of four shows no average.
  - 4. A rank shows only the learner's own place and not names.
  - 5. A learner can hide their score from the group view.
  - 6. The limits say that a learner can tell others a score.
- **Data:** a group display setting.
- **API and events:** group display changed event.
- **UI:** The group view.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226
- **Acceptance:**
  - [ ] The setting is off by default.
  - [ ] The minimum is five.
  - [ ] The small group test exists.
  - [ ] Ranks show no names.
  - [ ] Learners can hide scores.
  - [ ] The tell limit is stated.
- **Test plan:** a size test, a hide test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1228 Teacher notes

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A teacher note is private to staff unless the teacher shares it, and the learner is told that notes exist when they are shared.
- **Rules and edge cases:**
  - 1. A note has a visibility of staff or shared.
  - 2. Staff means the group's tutors and owners.
  - 3. A test asserts that a staff note is absent from a learner payload.
  - 4. A shared note is shown with the teacher's name.
  - 5. A change from shared to staff hides it again.
  - 6. The limits say that a staff note may be requested through a data request (PRM-1130 covers the record).
- **Data:** a visibility value.
- **API and events:** note shared event.
- **UI:** The note editor.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226
- **Acceptance:**
  - [ ] Two values exist.
  - [ ] Staff are defined.
  - [ ] The payload test exists.
  - [ ] Shared notes name the teacher.
  - [ ] Changes hide notes.
  - [ ] The request limit is stated.
- **Test plan:** a payload test, a flip test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1229 Showing progress to a guardian

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A guardian sees progress only for the learner they were linked to, and the link can be ended by the learner or the account holder.
- **Rules and edge cases:**
  - 1. A link is made by an invite that the learner or account holder accepts.
  - 2. A guardian sees completion and scores and not private notes.
  - 3. A test asserts that a guardian cannot see another learner.
  - 4. The link can be ended at any time.
  - 5. The learner is told who holds a link.
  - 6. The limits say that the law of the place may require access in other forms.
- **Data:** a link row.
- **API and events:** guardian linked event.
- **UI:** The link list.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226
- **Acceptance:**
  - [ ] Links need acceptance.
  - [ ] Guardians see two kinds.
  - [ ] The other learner test exists.
  - [ ] Links can end.
  - [ ] The learner is told.
  - [ ] The law limit is stated.
- **Test plan:** a link test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1230 Exports of grades

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A grade export is a bulk action with its own grant and a log.
- **Rules and edge cases:**
  - 1. The grant is separate and held by staff only.
  - 2. An export lists the learners the exporter may read.
  - 3. A test asserts that an export has no learner from another group.
  - 4. An export is logged with the group and count.
  - 5. A learner may ask for their own data through the data request path.
  - 6. The limits say that an exported sheet is outside the product.
- **Data:** none.
- **API and events:** grades exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226, PRM-1130
- **Acceptance:**
  - [ ] The grant is separate.
  - [ ] The list follows reading rights.
  - [ ] The other group test exists.
  - [ ] The log has two facts.
  - [ ] Learners can ask.
  - [ ] The sheet limit is stated.
- **Test plan:** an export test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1231 Corrections

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A correction to a grade is a new entry that keeps the old one, and the learner sees both.
- **Rules and edge cases:**
  - 1. A correction records who and when.
  - 2. The old grade stays in the record.
  - 3. A test asserts that the old grade is still readable by staff.
  - 4. The learner sees the new grade and a note that it changed.
  - 5. A correction after a group closes needs a second approval (PRM-1030).
  - 6. The limits say that a record shows a change and not a reason.
- **Data:** a correction row.
- **API and events:** grade corrected event.
- **UI:** The grade history.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226, PRM-1030
- **Acceptance:**
  - [ ] Corrections record who.
  - [ ] Old grades stay.
  - [ ] The test exists.
  - [ ] Learners see the change.
  - [ ] Closed groups need approval.
  - [ ] The reason limit is stated.
- **Test plan:** a record test, an approval test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1232 Leaving a group

- **Parent / sub-features:** parent PRM-1226
- **What it does:** A learner who leaves a group keeps their own progress, and staff lose view of it.
- **Rules and edge cases:**
  - 1. Leaving ends the tutor's view at once.
  - 2. The learner keeps the progress in their own account.
  - 3. A test asserts that a tutor cannot read progress after the learner leaves.
  - 4. The group keeps counts without names after 30 days, our number.
  - 5. A learner can ask the tutor to keep a record for a reference.
  - 6. The limits say that a tutor remembers what they saw.
- **Data:** none.
- **API and events:** member left event.
- **UI:** The leave dialog.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226
- **Acceptance:**
  - [ ] The tutor view ends.
  - [ ] The learner keeps progress.
  - [ ] The test exists.
  - [ ] Counts lose names at 30 days.
  - [ ] A reference can be asked.
  - [ ] The memory limit is stated.
- **Test plan:** a leave test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1233 What this cannot promise

- **Parent / sub-features:** parent PRM-1226
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A progress view cannot make a score private from the person who saw it.
  - 2. A progress view cannot stop a learner from sharing their own score.
  - 3. A progress view cannot decide what the law requires.
  - 4. A progress view cannot hide a small group's average fully.
  - 5. A progress view cannot recall an export.
  - 6. A progress view cannot show a reason for a grade.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/progress.ts` (new).
- **Dependencies:** PRM-1226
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
