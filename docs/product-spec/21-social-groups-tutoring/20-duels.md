# 21.20 A duel between two learners

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1401..1408 (events without a ranking of people) and SOC-1601..1608. Grounded in `packages/db/src/schema.ts` (`reviewDuels` with `player1Alias`, `player2Alias`, `winnerAlias`, `player1Score`, `player2Score`, `completedAt` and `review_duels_completed_idx`; `guildMembers.alias`; `seasonalProgress.claimedRewards`), `packages/core/src/leagues/invites.ts` (invite lifetime from 60 seconds to 7 days, 20 uses, 5 active, a 7-day tombstone, 1000 stored, digest only) and `packages/core/src/leagues/plausibility.ts` (advisory only; it cannot control unaided human answering). A duel here is two people answering the same cards at the same time; it awards no money, no currency and no rank. There is no wager, no entry fee and no prize pool anywhere in this file, because the product has none.

### SOC-2001 Two people, the same cards, one stated result

- **Parent / sub-features:** SOC-1403, area 21. Children SOC-2002 (scoring), SOC-2003 (no ranking).
- **What it does:** Two learners can review the same set of cards at the same time, and the result is a score pair recorded once when both finish.
- **Rules and edge cases:**
  - 1. A duel is created from an invite with the lifetime and use limits in `leagues/invites.ts`, so an unused invite expires rather than sitting open.
  - 2. Both players answer the same cards in the same order, drawn from one deck at the start rather than two separate sessions.
  - 3. A duel has a stated card count from a fixed set (`proposal`: 10, 20, 40) and a stated time limit per card.
  - 4. A player is shown by their alias, taken from the group or the league alias they already use, and never by an account name.
  - 5. The result row holds both scores and the winner alias, and `winnerAlias` is null when the scores are equal rather than picking a side.
  - 6. The row is written once, at completion, and `completedAt` is the only completion time.
  - 7. An abandoned duel is not written as a result, and a duel where one side never joined expires with no row.
  - 8. A test completes a duel with equal scores and asserts a row with a null winner, and a test abandons one and asserts no row.
- **Data:** `review_duels` (exists): player aliases, scores, winner alias, completed_at.
- **API and events:** `POST /api/duels`, `POST /api/duels/:id/finish`. Events: `duel.finished` (`new`).
- **UI:** the invite, the duel screen and the result.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`) over `packages/core/src/leagues/invites.ts` (exists).
- **Dependencies:** SOC-1403, SOC-1406.
- **Acceptance:**
  - [ ] Both players get the same cards in the same order.
  - [ ] Aliases only, never account names.
  - [ ] Equal scores mean a null winner.
  - [ ] An abandoned duel writes no row.
- **Test plan:** the equal-score test; an abandoned test; a same-cards test.
- **Sources:** `packages/db/src/schema.ts` (`reviewDuels`), `packages/core/src/leagues/invites.ts`.
- **Baseline:** `[~]` the table exists; no creation or finish path exists.
- **Arabic and RTL:** The duel screen mirrors and the score pair reads in the user's numerals.

### SOC-2002 A score built from answers, not from speed alone

- **Parent / sub-features:** SOC-2001. Children SOC-2004 (an absent opponent).
- **What it does:** The score reflects whether the answer was right, and time is a tie-breaker rather than the thing that wins.
- **Rules and edge cases:**
  - 1. A correct answer scores and a wrong answer does not, and the score is the count of correct answers, so two people can compare it without a formula.
  - 2. Time is recorded per card and used only to order equal scores, and the file states that the tie-break is time and nothing else.
  - 3. A card answered after the time limit is recorded as wrong for the duel and keeps its own review outcome, so a duel does not damage a person's schedule.
  - 4. The review outcome from a duel is written to the same review history as a solo review, per PLN-101, and is not a second, separate history.
  - 5. A person who rates a card differently from what the answer shows keeps their own rating, and the duel score uses correctness only.
  - 6. No score is scaled by the other player's score, and there is no head-to-head rating that changes over time.
  - 7. A duel score never appears in a course mark, a certificate decision or a league position.
  - 8. A test answers 7 of 10 correctly with slow times and asserts a score of 7, and a test asserts a wrong answer after the limit writes a review outcome and a duel miss.
- **Data:** `review_duels.player1Score` and `player2Score` (exist).
- **API and events:** none.
- **UI:** the per-card result and the final pair.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`).
- **Dependencies:** SOC-2001, PLN-101.
- **Acceptance:**
  - [ ] Score equals correct answers.
  - [ ] Time only breaks ties.
  - [ ] A duel answer writes one review outcome, not two.
  - [ ] No rating that drifts over time exists.
- **Test plan:** the seven-of-ten test; a tie-break test; a review-outcome test.
- **Sources:** `packages/db/src/schema.ts` (`reviewDuels`), PLN-101.
- **Baseline:** `[ ]` no scoring path.
- **Arabic and RTL:** The per-card result mirrors; a time reads in seconds with the unit named.

### SOC-2003 A duel result that does not become a ranking

- **Parent / sub-features:** SOC-2001, SOC-1406.
- **What it does:** A duel produces one result between two people, and the app builds no ladder, no rating and no leaderboard from it.
- **Rules and edge cases:**
  - 1. There is no duel rating, no elo change and no win-rate shown on a profile.
  - 2. A group or a league can show that a duel happened between two aliases, and cannot sort its members by duel results.
  - 3. A person's duel history is visible to them and to the person they dueled, and not to a group.
  - 4. No screen ranks people by wins, and the words "top", "best" and "rank" do not appear beside a duel result.
  - 5. A duel result does not affect a guild's milestone or bonus, which come from the fixed thresholds in `guilds/index.ts`.
  - 6. A season's reward claim is not affected by duel results, and `claimedRewards` is unchanged by them.
  - 7. A teacher or a group leader cannot see a member's duel history, per SOC-1806.
  - 8. A test asserts no route returns a duel ranking, and a test asserts a guild's milestone figure is identical with and without duels.
- **Data:** none.
- **API and events:** none.
- **UI:** the result and the personal history.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`).
- **Dependencies:** SOC-2001, SOC-1406, SOC-1806.
- **Acceptance:**
  - [ ] No rating or ladder exists.
  - [ ] A group cannot sort by duel results.
  - [ ] A leader cannot see a member's duels.
  - [ ] Guild figures are unaffected.
- **Test plan:** the no-ranking-route test; a guild-unaffected test; a leader-visibility test.
- **Sources:** `packages/core/src/guilds/index.ts` (the fixed milestones and bonuses), SOC-1806.
- **Baseline:** `[~]` the schema supports results; no ranking exists, which is the point.
- **Arabic and RTL:** The history list mirrors and states the result as a sentence.

### SOC-2004 A duel where the other person does not turn up

- **Parent / sub-features:** SOC-2002, SOC-2001.
- **What it does:** A duel that nobody finishes leaves no result, and the person who waited is told what happened without being scored against an absent opponent.
- **Rules and edge cases:**
  - 1. A duel starts only when both players have joined, and a player who joins alone sees a waiting state with the invite's expiry.
  - 2. When the invite expires, the waiting player is told the duel did not start, and no result row is written.
  - 3. A player who disconnects mid-duel has a stated grace (`proposal`: 60 seconds) to return, and the duel pauses for both.
  - 4. A player who does not return within the grace ends the duel as abandoned, and the remaining player is told plainly that no result was recorded.
  - 5. An abandoned duel does not count as a loss, and no history entry implies one.
  - 6. A repeated pattern of abandoned duels is not published as a statistic about a person.
  - 7. The invite limits mean a person cannot hold many open duels, per SOC-1602's five-active rule for invites.
  - 8. A test disconnects one player, waits past the grace and asserts no result row and a plain message to the other.
- **Data:** none beyond `review_duels`.
- **API and events:** the duel lifecycle. Events: `duel.abandoned` (`new`).
- **UI:** the waiting state and the abandoned message.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`).
- **Dependencies:** SOC-2001, SOC-2002.
- **Acceptance:**
  - [ ] A duel starts only with both present.
  - [ ] An expired invite writes no result.
  - [ ] The grace is stated and pauses both.
  - [ ] An abandoned duel is not a loss.
- **Test plan:** the grace-expiry test; an expired-invite test; a no-loss test.
- **Sources:** `packages/core/src/leagues/invites.ts` (lifetime and active limits).
- **Baseline:** `[ ]` no lifecycle.
- **Arabic and RTL:** The waiting state mirrors and the expiry time is shown in the reader's zone.

### SOC-2005 What the app can and cannot tell about how someone answered

- **Parent / sub-features:** SOC-2004, SOC-1403.
- **What it does:** The file states that the plausibility check is advisory and cannot detect a person answering with help, so a duel result is not a claim about honesty.
- **Rules and edge cases:**
  - 1. `plausibility.ts` produces an advisory signal, and the file states that it cannot control unaided human answering.
  - 2. The signal never disqualifies a result, never changes a score and never notifies the other player.
  - 3. A result screen carries no accusation and no suspicion marker.
  - 4. A person answering unusually fast is shown their own time, and nothing is inferred publicly from it.
  - 5. The app does not use a webcam, a screen recording or a keystroke analysis to check a duel, and no such capture exists.
  - 6. A reported concern about a duel goes to the support path in REL-1507 and leaves a record, per SOC-1504's pattern.
  - 7. The file states that a duel is a shared study session with a score, not an assessment, and no certificate or mark depends on it.
  - 8. A test asserts the plausibility signal has no write path to a score or to a notification, and a test asserts no capture API is referenced in the duel module.
- **Data:** none.
- **API and events:** none.
- **UI:** the result screen's own time.
- **Repo placement:** `packages/core/src/leagues/plausibility.ts` (exists) plus `packages/core/src/duels/index.ts` (`new`).
- **Dependencies:** SOC-2004, SOC-1403.
- **Acceptance:**
  - [ ] The signal is advisory and changes nothing.
  - [ ] No accusation appears anywhere.
  - [ ] No capture is used.
  - [ ] A duel never feeds a mark or certificate.
- **Test plan:** the no-write-path test; a no-capture-reference test; a support-record test.
- **Sources:** `packages/core/src/leagues/plausibility.ts` (the advisory note).
- **Baseline:** `[~]` the plausibility module exists; the duel statement does not.
- **Arabic and RTL:** The result screen mirrors; the statement is written in both languages.

### SOC-2006 What a duel record keeps, and for how long

- **Parent / sub-features:** SOC-2005, SOC-1807.
- **What it does:** A finished duel leaves a small record with aliases and scores, and it is kept for a stated period and then deleted.
- **Rules and edge cases:**
  - 1. The record holds the two aliases, the two scores, the winner alias and the completion time, and nothing else.
  - 2. It holds no card ids, no per-card answers and no message content.
  - 3. It is kept for a stated period (`proposal`: 180 days) and then deleted, per REL-604, and the deletion is a job rather than a manual step.
  - 4. A person can see their own duel history for the retention period and can delete an entry themselves, per REL-1901's partial-scope rule.
  - 5. A deleted entry removes the row rather than anonymising it, because there is no aggregate that needs it.
  - 6. A group's closure does not delete duel rows, and a person's account deletion does, through the registry in REL-1902.
  - 7. The record is not readable by a group leader or a teacher, per SOC-2003.
  - 8. A test advances a fake clock past the retention period and asserts the row is gone, and a test deletes one entry and asserts the other person's history is unchanged.
- **Data:** `review_duels` (exists) plus a retention job (`new`).
- **API and events:** `DELETE /api/duels/:id`. Events: `duel.expired` (`new`).
- **UI:** the personal history with a delete action.
- **Repo placement:** `packages/core/src/duels/history.ts` (`new`).
- **Dependencies:** SOC-2005, REL-604, REL-1902.
- **Acceptance:**
  - [ ] The record holds only the stated fields.
  - [ ] The retention period is enforced by a job.
  - [ ] A person can delete their own entry.
  - [ ] Deleting one side leaves the other's history intact.
- **Test plan:** the retention test; a self-delete test; a two-sided-isolation test.
- **Sources:** `packages/db/src/schema.ts` (`reviewDuels` columns), REL-604.
- **Baseline:** `[~]` the table exists; no retention job and no delete path.
- **Arabic and RTL:** The history mirrors and the date uses the reader's format with the zone named.

### SOC-2007 A duel between two time zones

- **Parent / sub-features:** SOC-2006, PLN-270.
- **What it does:** Two people in different zones can agree a duel time, and the invite states the time in each person's own zone.
- **Rules and edge cases:**
  - 1. A duel invite carries an absolute start time, and each person sees it in their own zone with the zone named, per PLN-270.
  - 2. A person whose local time is in their own quiet hours is warned once and can still accept, because a duel is a choice they made.
  - 3. The invite expiry is an absolute time and does not shift with a zone change.
  - 4. A person who changes zone between accepting and starting sees the new local time and the duel starts at the same instant.
  - 5. A duel that crosses a daylight-saving change starts at the absolute time, and the file states that the local clock may read differently from what was agreed.
  - 6. A waiting state shows the remaining time as a duration, not a clock time, so it reads the same for both people.
  - 7. A duel that would start inside a person's do-not-disturb preset is not blocked, per rule 2, and the notification for it is still held until the preset ends.
  - 8. A test sets one player to Africa/Cairo and one to Europe/London and asserts both see the same instant in their own zone.
- **Data:** none beyond the invite and the duel row.
- **API and events:** the invite path. Events: none.
- **UI:** the invite with both local times.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`) over `packages/core/src/leagues/invites.ts` (exists).
- **Dependencies:** SOC-2006, PLN-270.
- **Acceptance:**
  - [ ] Both sides see their own zone and the same instant.
  - [ ] The expiry is absolute.
  - [ ] A zone change keeps the instant.
  - [ ] Remaining time is a duration.
- **Test plan:** the two-zone test; a DST-crossing test; a zone-change test.
- **Sources:** `packages/core/src/leagues/invites.ts` (absolute expiry), PLN-270.
- **Baseline:** `[ ]` no invite carries a start time today.
- **Arabic and RTL:** The invite mirrors and each time names its zone rather than relying on an offset alone.

### SOC-2008 What a duel is not, in this release

- **Parent / sub-features:** SOC-2007.
- **What it does:** The file lists the forms of competition the product does not offer, so nobody builds on a ladder, a wager or a prize that does not exist.
- **Rules and edge cases:**
  - 1. There is no tournament, no bracket and no multi-round event, and a duel is exactly two people.
  - 2. There is no wager, stake, entry fee or prize, and no currency of any kind is attached to a duel.
  - 3. There is no team duel, and a group cannot enter a duel as a side.
  - 4. There is no matchmaking, and a duel starts from an invite between people who already know each other's alias.
  - 5. There is no spectator mode, and a third person cannot watch a duel in progress.
  - 6. There is no replay of a duel, because per-card answers are not stored, per SOC-2006.
  - 7. There is no penalty for declining an invite, and a decline is not counted anywhere.
  - 8. A test asserts no route accepts a stake, a fee or a tournament id, and a test asserts the words "wager", "prize" and "bet" do not appear in the duel screens.
- **Data:** none.
- **API and events:** none.
- **UI:** the invite and the result.
- **Repo placement:** `packages/core/src/duels/index.ts` (`new`).
- **Dependencies:** SOC-2007.
- **Acceptance:**
  - [ ] Two people only, by invite.
  - [ ] No money, stake or prize anywhere.
  - [ ] No spectators and no replay.
  - [ ] Declining is not counted.
- **Test plan:** the no-stake-route test; a forbidden-wording test; a decline-not-counted test.
- **Sources:** `packages/db/src/schema.ts` (`reviewDuels` has no money column), our design.
- **Baseline:** `[~]` the table has no money column, which is the finding; the absences are not stated in the product.
- **Arabic and RTL:** The invite and result screens mirror and carry no currency symbol.
