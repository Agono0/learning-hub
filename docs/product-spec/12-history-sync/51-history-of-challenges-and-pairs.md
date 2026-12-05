# 12.51 History of challenges and pairs

**Status:** reachable - `packages/core/src/buddies/pairing.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `sessionRegionChallenges` (`packages/db/src/schema.ts:5627`) and the skip list entry for it (`packages/db/src/sync.ts:284`), the buddy family (`buddyPairings` `:4856`, `buddyShare` `:4874`, `buddyPeerChecks` `:4889`) with `packages/db/src/repos/study-buddies.ts` and `packages/core/src/buddies/pairing.ts`, and the sync lists (`sync.ts:81`-`:82`, `:99`-`:127`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-670 challenges and COL-680 pairs sync, restore and age.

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
- **Baseline:** [ ] There is no challenge to sync. The only `*challenge*` table is `sessionRegionChallenges` (`packages/db/src/schema.ts:5627`), a region check issued to a study session on this device, and merge skips it by name with that reason (`packages/db/src/sync.ts:284`). Nothing stores a challenge, an answer keyed by challenge, card and member, or a window to close, so rules 1 to 5 have no row to act on (control: `export const \w*([Cc]hallenge|[Pp]air)\w* = table` over `schema.ts` finds this one and the buddy pairings, never a social challenge table).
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
- **Baseline:** [ ] No challenge record exists: there is no challenge row, so no creator totals, no participant totals and no per-answer rows exist to keep for 1 year or 90 days. What is skipped rather than kept is the session region check above (`packages/db/src/sync.ts:284`).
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
- **Baseline:** [ ] No restore exists, because there is no challenge data in any table. A backup exports every present table except the device-local set (`packages/db/src/backup.ts:89`) and none of them holds a challenge, so there is no restored or skipped count to state.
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
- **Baseline:** [~] A pairing row keeps its formed and ended times, and nothing else. `buddyPairings` (`packages/db/src/schema.ts:4856`) holds `courseId`, `inviter`, `invitee`, `state` (`invited`, `active`, `ended`), `endedBy`, `createdAt` and `lastActiveAt`; `inviteBuddy` (`packages/db/src/repos/study-buddies.ts:48`), `acceptBuddy` (`:70`) and `endBuddy` (`:82`) move it through those states, with the rules in `packages/core/src/buddies/pairing.ts`. Not kept: nudge counts per day (no nudge column or table), and the row is named in neither sync list (`packages/db/src/sync.ts:81`-`:82`, `:99`-`:127`), so it merges as an ordinary mutable row. A 30-day rule does exist one table over, for checks rather than pairings: `purgeBuddyChecks` (`packages/db/src/repos/study-buddies.ts:242`) deletes `buddyPeerChecks` rows 30 days after they close.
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
- **Baseline:** [ ] There is no pair chat. The closest row is a structured check, `buddyPeerChecks` (`packages/db/src/schema.ts:4889`: `pairingId`, `sender`, `body`, `createdAt`, `verdict`, `comment`, `closedAt`), written by `sendBuddyCheck` (`packages/db/src/repos/study-buddies.ts:163`) and answered by `replyBuddyCheck` (`:199`), listed by `listBuddyChecks` (`:220`). One body per check with a verdict is not a message stream: there is no ordering, dedupe, queue or history cap for it, so rules 1 to 5 have no machinery to describe.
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
- **Baseline:** [ ] Neither family reaches an export or a workspace audit. No challenge data exists to export, and no export or account module in `packages/core/src` names buddy data: a case-insensitive `buddy` grep over `packages/core/src` returns only `buddies/pairing.ts` and two i18n catalogues, and none of them is an export path (control: the same grep over `packages/db/src/repos` finds `study-buddies.ts`, so the pattern does find the family where it lives).
- **Arabic and RTL:** The note is Arabic-ready.
