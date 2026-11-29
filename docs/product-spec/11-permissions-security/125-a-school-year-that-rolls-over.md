# 11.125 A school year that rolls over

At the end of a term, groups close and new ones start. These entries say what access carries over.

### PRM-1250 Groups close and their access ends

- **Parent / sub-features:** children PRM-1251, PRM-1252, PRM-1253, PRM-1257
- **What it does:** At the end of a term, a group closes and every grant tied to the group ends, and personal items stay.
- **Rules and edge cases:**
  - 1. A group has a start and an end date.
  - 2. At the end date, grants through the group end.
  - 3. A test asserts that no grant through a closed group remains.
  - 4. A learner keeps their own items.
  - 5. Items the group owned move to the group's owner for 90 days, our number, then are removed unless exported.
  - 6. The closing is announced 14 days before.
  - 7. The limits say that a person remembers what they saw.
- **Data:** an end date on the group.
- **API and events:** group closed event.
- **UI:** The group page.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1251, PRM-1252, PRM-1253, PRM-1257
- **Acceptance:**
  - [ ] Groups have dates.
  - [ ] Grants end at the date.
  - [ ] The test exists.
  - [ ] Learners keep items.
  - [ ] Group items wait 90 days.
  - [ ] The notice is 14 days before.
  - [ ] The memory limit is stated.
- **Test plan:** a close test, a move test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rollover module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1251 Carrying a roster forward

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A teacher can start a new group from last term's list, and each person is asked to confirm.
- **Rules and edge cases:**
  - 1. A new group copies names and not grades or notes.
  - 2. A person must accept before they have access.
  - 3. A test asserts that a copied roster grants nothing before accept.
  - 4. A person who left the workspace is dropped.
  - 5. The teacher sees who has not accepted.
  - 6. The limits say that a late accept leaves a gap.
- **Data:** a pending member list.
- **API and events:** roster carried event.
- **UI:** The roster step.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250, PRM-1030
- **Acceptance:**
  - [ ] Rosters carry names only.
  - [ ] Accept is required.
  - [ ] The test exists.
  - [ ] Left people are dropped.
  - [ ] Pending is shown.
  - [ ] The gap limit is stated.
- **Test plan:** a roster test, an accept test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1252 Handing items to the next teacher

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A teacher can hand shared items to a successor, and the successor's access starts at the handover.
- **Rules and edge cases:**
  - 1. A handover is a transfer of ownership with a note.
  - 2. The old teacher keeps read access for 30 days unless removed, our number.
  - 3. A test asserts that the successor sees no history before the handover unless allowed.
  - 4. A handover needs the successor to accept.
  - 5. A handover of items with learner data follows the progress rules (PRM-1226).
  - 6. The limits say that a handover can carry old assumptions.
- **Data:** a transfer row.
- **API and events:** handover event.
- **UI:** The handover dialog.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250, PRM-1226
- **Acceptance:**
  - [ ] Handover is a transfer.
  - [ ] The old teacher keeps 30 days.
  - [ ] The test exists.
  - [ ] The successor accepts.
  - [ ] Learner data rules apply.
  - [ ] The assumption limit is stated.
- **Test plan:** a handover test, an accept test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1253 Learner records after the term

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A learner's records move to their own account, and the school keeps the records the school must keep.
- **Rules and edge cases:**
  - 1. A learner can download their own record.
  - 2. The school keeps what it states in a retention line.
  - 3. A test asserts that a download has no private teacher notes.
  - 4. The retention line is shown to learners.
  - 5. The line is set by the workspace owner.
  - 6. The limits say that law decides what a school must keep.
- **Data:** a retention line.
- **API and events:** record downloaded event.
- **UI:** The record page.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250, PRM-1226
- **Acceptance:**
  - [ ] Learners can download.
  - [ ] The school's keep list is stated.
  - [ ] The notes test exists.
  - [ ] The line is shown.
  - [ ] The owner sets it.
  - [ ] The law limit is stated.
- **Test plan:** a download test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1254 Alumni access

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A learner who leaves can keep read access to the items shared with them if the owner allows.
- **Rules and edge cases:**
  - 1. The setting is per item and off by default.
  - 2. Alumni read is marked in the access list.
  - 3. A test asserts that alumni access does not include comment rights.
  - 4. The owner can end it at any time.
  - 5. An alumnus is a guest and follows guest rules (PRM-800).
  - 6. The limits say that alumni accounts can age out.
- **Data:** an alumni flag.
- **API and events:** alumni access set event.
- **UI:** The access list.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250, PRM-800
- **Acceptance:**
  - [ ] The default is off.
  - [ ] The list marks alumni.
  - [ ] The test exists.
  - [ ] Owners can end it.
  - [ ] Guest rules apply.
  - [ ] The aging limit is stated.
- **Test plan:** an alumni test, an end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1255 A workspace for a new year

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A new year can start a fresh workspace and import items by choice, never the whole members list.
- **Rules and edge cases:**
  - 1. Import of items is chosen per item.
  - 2. Members are invited again.
  - 3. A test asserts that no member is copied.
  - 4. Audience lists become empty in the copy.
  - 5. The old workspace stays for its retention.
  - 6. The limits say that a fresh start loses links.
- **Data:** none.
- **API and events:** year started event.
- **UI:** The import wizard.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250
- **Acceptance:**
  - [ ] Items are chosen.
  - [ ] Members are invited again.
  - [ ] The test exists.
  - [ ] Audiences start empty.
  - [ ] The old workspace stays.
  - [ ] The links limit is stated.
- **Test plan:** an import test, a member test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1256 Reports at year end

- **Parent / sub-features:** parent PRM-1250
- **What it does:** A year end report shows counts and not named learners unless the reader has the progress right.
- **Rules and edge cases:**
  - 1. A report shows group counts and averages for groups of five or more.
  - 2. A named view needs the progress right.
  - 3. A test asserts that a small group shows no average.
  - 4. The export is logged.
  - 5. A report is kept for the audit period.
  - 6. The limits say that small groups can still be guessed.
- **Data:** none.
- **API and events:** report viewed event.
- **UI:** The report page.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250, PRM-1226
- **Acceptance:**
  - [ ] Reports show counts.
  - [ ] Names need the right.
  - [ ] The test exists.
  - [ ] Exports are logged.
  - [ ] Reports are kept.
  - [ ] The guess limit is stated.
- **Test plan:** a size test, a right test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1257 What this cannot promise

- **Parent / sub-features:** parent PRM-1250
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A rollover cannot make people forget what they saw.
  - 2. A rollover cannot decide what the law requires.
  - 3. A rollover cannot keep every link.
  - 4. A rollover cannot confirm who accepts.
  - 5. A rollover cannot hide small groups fully.
  - 6. A rollover cannot recall exports.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/rollover.ts` (new).
- **Dependencies:** PRM-1250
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
