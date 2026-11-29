# 12.51 History of challenges and pairs

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-670 challenges and COL-680 pairs sync, restore and age.

### HIS-570 Challenge answers offline

- **Parent / sub-features:** parent HIS-000, children HIS-570.1 to HIS-570.2
- **What it does:** States merge of answers across devices.
- **Rules and edge cases:**
  1. An answer is keyed by challenge, card and member.
  2. Two devices answering the same card keep the earlier one.
  3. An answer after the window closes is dropped and counted.
  4. The member sees the drop count once.
  5. Sync never changes another member's answers.
  6. A test asserts earlier wins and the late drop.
- **Data:** none beyond COL-672.
- **API and events:** sync path.
- **UI:** a drop count line.
- **Repo placement:** `packages/core/src/sync/challenge-answers.ts` (new).
- **Dependencies:** COL-672, HIS-034
- **Acceptance:**
  - [ ] Earlier wins.
  - [ ] Late answers drop.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No challenge sync exists.
- **Arabic and RTL:** The line is Arabic-ready.

### HIS-571 Challenge records

- **Parent / sub-features:** parent HIS-570, children HIS-571.1 to HIS-571.2
- **What it does:** States what is kept.
- **Rules and edge cases:**
  1. The creator keeps totals for 1 year (proposal).
  2. Participants keep their own totals for 90 days (proposal).
  3. Answers of leavers are removed at leave.
  4. A deleted deck keeps totals without card text.
  5. The record is private to participants.
  6. A test asserts the two retention periods.
- **Data:** challenge history rows.
- **API and events:** none.
- **UI:** a history list.
- **Repo placement:** `packages/core/src/history/challenges.ts` (new).
- **Dependencies:** HIS-570
- **Acceptance:**
  - [ ] Two periods hold.
  - [ ] Card text is dropped on delete.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No challenge record exists.
- **Arabic and RTL:** Dates follow the calendar setting.

### HIS-572 Restoring challenge data

- **Parent / sub-features:** parent HIS-570, children HIS-572.1 to HIS-572.2
- **What it does:** States backup behavior.
- **Rules and edge cases:**
  1. A member backup carries that member's own answers only.
  2. Restoring into an ended challenge is skipped and counted.
  3. A challenge that no longer exists is skipped and counted.
  4. Restored answers lose to newer ones.
  5. The summary states restored and skipped counts.
  6. A test asserts the skip rules.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/challenges.ts` (new).
- **Dependencies:** HIS-570, HIS-050
- **Acceptance:**
  - [ ] Own only.
  - [ ] Skips counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No restore exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-573 Pair state history

- **Parent / sub-features:** parent HIS-570, children HIS-573.1 to HIS-573.2
- **What it does:** States what is recorded for pairs.
- **Rules and edge cases:**
  1. Only formed and ended times are kept, for each partner.
  2. Nudge counts are kept per day, not nudge texts.
  3. Records are private to the member.
  4. Kept for 30 days after the pair ends (proposal).
  5. Account deletion removes them (HIS-430).
  6. A test asserts that no message text is kept.
- **Data:** pair history rows.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/pairs.ts` (new).
- **Dependencies:** HIS-570, HIS-430
- **Acceptance:**
  - [ ] Times and counts only.
  - [ ] 30-day retention.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pair history exists.
- **Arabic and RTL:** None.

### HIS-574 Pair chat and offline

- **Parent / sub-features:** parent HIS-570, children HIS-574.1 to HIS-574.2
- **What it does:** States chat sync.
- **Rules and edge cases:**
  1. Messages queue offline and send in order.
  2. A message to an ended pair is dropped and counted.
  3. Ordering uses server time on arrival.
  4. Duplicates are dropped by message id.
  5. The 200-message history cap applies after merge.
  6. A test asserts order and duplicate drop.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a queued mark.
- **Repo placement:** `packages/core/src/sync/pair-chat.ts` (new).
- **Dependencies:** COL-683, HIS-034
- **Acceptance:**
  - [ ] Order holds.
  - [ ] Duplicates drop.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No pair chat sync exists.
- **Arabic and RTL:** None.

### HIS-575 Both in export and audit

- **Parent / sub-features:** parent HIS-570, children HIS-575.1 to HIS-575.2
- **What it does:** States what appears in exports and audits.
- **Rules and edge cases:**
  1. A member export includes their own challenge totals and pair dates.
  2. It never includes the partner's data or message text of others.
  3. The workspace audit shows challenge counts, not people.
  4. Pair data is absent from workspace audits.
  5. Exports state what was left out.
  6. A test asserts the partner exclusion.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/challenge-export.ts` (new).
- **Dependencies:** HIS-570, HIS-414
- **Acceptance:**
  - [ ] Own data only.
  - [ ] Audits show counts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
