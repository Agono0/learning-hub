# 09.178 Same item across devices

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading computeRecordNaturalKey in packages/db/src/sync.ts in full. Folder 26 owns the merge engine; these entries state what a member sees.

### COL-1810 Same deck, note or bullet across devices

- **Parent / sub-features:** parent COL-1700, children COL-1810.1 to COL-1810.2
- **What it does:** States when two devices agree that a deck, note, bullet or note link is one item.
- **Rules and edge cases:**
  1. A deck is the same deck when the name is the same.
  2. A note is the same note when the title is the same.
  3. A note link is the same link when the from note and the to note are the same.
  4. A note bullet is the same bullet when the note, the position and the text are all the same.
  5. Editing a bullet text or moving it makes it a different bullet for matching.
  6. Renaming a deck or a note on one device means the old and the new name are two different items to the merge.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case of the key function.', '[x] the rename rule follows from the name based keys.']
- **Arabic and RTL:** [x] computeRecordNaturalKey read in full at 37105ab.

### COL-1811 Same card across devices

- **Parent / sub-features:** parent COL-1700, children COL-1811.1 to COL-1811.2
- **What it does:** States the card key.
- **Rules and edge cases:**
  1. A card with a source key is the same card when the deck and the source key are the same.
  2. A card without a source key is the same card when the deck, the type and the content are the same.
  3. Editing the content of a card without a source key makes it a different card for matching.
  4. The deck part of the key is the deck id after remapping, so decks are matched first.
  5. Two cards with equal keys on one device are treated as ambiguous and matched by id (HIS-902).
  6. Review history of a card is keyed by the card, the time and the grade (COL-1820).
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] both card keys are in the function.', '[x] the ambiguity path is read in mergeBackup.']
- **Arabic and RTL:** [x] cards case and ambiguity code read.

### COL-1812 Same course, unit, lesson or skill across devices

- **Parent / sub-features:** parent COL-1700, children COL-1812.1 to COL-1812.2
- **What it does:** States the curriculum keys.
- **Rules and edge cases:**
  1. A course with a slug is matched by slug; without one, by title.
  2. A track is matched by title.
  3. A unit is matched by its course and its slug, or its course and its title when it has no slug.
  4. A lesson is matched by its unit and its slug, or its unit and its title.
  5. A skill is matched by slug, or by track and name when it has no slug.
  6. A skill edge is matched by its from skill and its to skill.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case of the key function.', '[x] slugless rows fall back to titles.']
- **Arabic and RTL:** [x] function read in full.

### COL-1813 Same progress row across devices

- **Parent / sub-features:** parent COL-1700, children COL-1813.1 to COL-1813.2
- **What it does:** States the progress keys.
- **Rules and edge cases:**
  1. Mastery is one row per skill.
  2. Lesson progress is one row per lesson.
  3. A certificate is one row per course.
  4. A project stage row is matched by course, project slug and stage slug.
  5. An exam date is matched by title and date.
  6. Two devices that both finished a lesson therefore end with one lesson progress row, not two.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] one row per lesson holds for the key.']
- **Arabic and RTL:** [x] function read in full.

### COL-1814 Same task item across devices

- **Parent / sub-features:** parent COL-1700, children COL-1814.1 to COL-1814.2
- **What it does:** States the task keys.
- **Rules and edge cases:**
  1. A task item, a project, a section, a repeat config and a view are each matched by their creation time.
  2. A task tag is matched by its name.
  3. A tag link is matched by the task and the tag.
  4. A reminder, a time log and an attachment are matched by their task and creation time.
  5. An archive tier is one row per task.
  6. A counter is matched by creation time and a counter log by counter and day.
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] each rule is one case.', '[x] creation time keys are in the task block.']
- **Arabic and RTL:** [x] task block of the function read.

### COL-1815 Keys that survive a rename and keys that do not

- **Parent / sub-features:** parent COL-1700, children COL-1815.1 to COL-1815.2
- **What it does:** States which tables match through a rename.
- **Rules and edge cases:**
  1. Tables whose key holds only creation time or parent ids survive a rename: tasks, study plans, mindmaps and quick captures.
  2. Tables whose key holds a name or a title do not: decks, notes, tracks, tags and quotes.
  3. The code comment says the newer keys avoid names so that a rename keeps its twin and its tombstone.
  4. A rename on a name keyed table is a delete plus an add for the merge.
  5. Moving the key onto immutable fields for older tables is proposed, with a migration of tombstones.
  6. Two rows created in the same millisecond share a key and are matched by content (HIS-902).
- **Data:** natural key.
- **API and events:** merge of a backup file.
- **UI:** none.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** LSYN-006
- **Acceptance:**
  - [ ] Rules match computeRecordNaturalKey.
  - [ ] Cases listed are covered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the comment and the cases agree.', '[x] the same millisecond rule is in mergeBackup.']
- **Arabic and RTL:** [x] the comment block read.
