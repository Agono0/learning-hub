# 21.32 League achievements

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/achievements.ts` (168 lines; ids and evaluation read): a closed catalog of 16 badges (first-blood, duel-veteran, duel-champion, elo-climber, elo-master, elo-grandmaster, silver-climb, gold-climb, platinum-climb, diamond-climb, round-winner, season-contender, season-champion, tournament-champion, points-century, points-millennium); `evaluateLeagueAchievements(ctx)` at line 134 earns them from duels won (1, 5, 10), Elo (1200, 1500, 2000), division (silver to diamond), rounds won (1, 3), seasons championed (1), tournaments won (1) and season points (100, 1000); `newlyEarnedAchievements(ctx, alreadyEarned)` at line 162 returns only new ids in catalog order; the module is pure and persistence and notification live in the db layer. A finding: several badges depend on Elo and division, which the spec treats as pairing numbers, so the spec limits how those badges show.

### SOC-2449 A closed catalog of sixteen badges

- **Parent / sub-features:** SOC-2419 area 21.
- **What it does:** The set of league badges is fixed and listed.
- **Rules and edge cases:**
  - 1. 1. The catalog has 16 entries, each with an id, a title and a description.
  - 2. 2. The ids are stable and never reused.
  - 3. 3. A new badge is a spec change with a new id.
  - 4. 4. `getLeagueAchievement(id)` returns the definition or null.
  - 5. 5. A badge has no money value and cannot be bought.
  - 6. 6. Titles and descriptions have Arabic text as a proposal.
  - 7. 7. The catalog page lists every badge, earned or not.
  - 8. 8. A test asserts 16 entries with unique ids and non-empty titles.
- **Data:** earned badges in the db layer.
- **API and events:** none.
- **UI:** a badge page.
- **Repo placement:** `packages/core/src/leagues/achievements.ts:33`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] Ids are unique and stable.
  - [ ] No badge is for sale.
- **Test plan:** a sixteen-entry test; a unique-id test; a lookup test.
- **Sources:** `packages/core/src/leagues/achievements.ts:33` and `:121`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Titles are English in code, Arabic titles are a gap.

### SOC-2450 How a badge is earned

- **Parent / sub-features:** SOC-2449.
- **What it does:** Each badge has one threshold that is shown to the learner.
- **Rules and edge cases:**
  - 1. 1. Duel wins: 1, 5 and 10 give first-blood, duel-veteran and duel-champion.
  - 2. 2. Elo: 1200, 1500 and 2000 give elo-climber, elo-master and elo-grandmaster.
  - 3. 3. Division: silver, gold, platinum and diamond give the climb badges.
  - 4. 4. Rounds won: 1 and 3 give round-winner and season-contender.
  - 5. 5. One championed season gives season-champion and one tournament win gives tournament-champion.
  - 6. 6. Season points: 100 and 1000 give points-century and points-millennium.
  - 7. 7. A threshold is greater than or equal, so the exact value earns it.
  - 8. 8. A test sets each threshold exactly and one below and asserts earned and not earned.
- **Data:** the evaluation context.
- **API and events:** none.
- **UI:** a threshold line per badge.
- **Repo placement:** `packages/core/src/leagues/achievements.ts:134`.
- **Dependencies:** SOC-2449.
- **Acceptance:**
  - [ ] Each threshold is exact.
  - [ ] The learner sees the threshold.
- **Test plan:** a threshold table test; a one-below test; a context test.
- **Sources:** `packages/core/src/leagues/achievements.ts:134` to `:158`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Thresholds use the user's numerals.

### SOC-2451 Only the new ones are announced

- **Parent / sub-features:** SOC-2449.
- **What it does:** A learner is told once about a newly earned badge.
- **Rules and edge cases:**
  - 1. 1. `newlyEarnedAchievements` returns ids earned now and not recorded before.
  - 2. 2. The order is the catalog order.
  - 3. 3. The caller records the new ids and then shows them.
  - 4. 4. A badge shown once is not shown again.
  - 5. 5. A badge never disappears if the context later drops below the threshold.
  - 6. 6. Several new badges are shown as one message with a list.
  - 7. 7. A badge message is calm and not a notification, `proposal`.
  - 8. 8. A test earns two badges at once and asserts one message and recorded ids.
- **Data:** a recorded earned list in the db layer.
- **API and events:** none. Events: `league.badge.earned` (`new`).
- **UI:** a badge card in the result screen.
- **Repo placement:** `packages/core/src/leagues/achievements.ts:162`.
- **Dependencies:** SOC-2449.
- **Acceptance:**
  - [ ] A badge is shown once.
  - [ ] A badge is never lost.
- **Test plan:** a two-at-once test; a no-loss test; a recorded test.
- **Sources:** `packages/core/src/leagues/achievements.ts:162`.
- **Baseline:** `[x]` the function exists, UI `[unverified]`.
- **Arabic and RTL:** The card mirrors.

### SOC-2452 Badges that rest on Elo and division

- **Parent / sub-features:** SOC-2449.
- **What it does:** Elo and division badges are shown without a number or a position.
- **Rules and edge cases:**
  - 1. 1. Elo and division are pairing aids, per SOC-2433.
  - 2. 2. A badge for them shows the title only.
  - 3. 3. The actual rating is not shown on a badge.
  - 4. 4. A learner can hide Elo and division badges.
  - 5. 5. A shared badge never includes a number.
  - 6. 6. No screen sorts learners by badge count.
  - 7. 7. Hidden badges still count for recording but are not shown.
  - 8. 8. A test hides a badge and asserts it is absent from every view while recorded.
- **Data:** a hide flag per badge `[unverified]`.
- **API and events:** none.
- **UI:** a hide action.
- **Repo placement:** `packages/core/src/leagues/achievements.ts:50`.
- **Dependencies:** SOC-2449, SOC-2433.
- **Acceptance:**
  - [ ] No number is shown on a badge.
  - [ ] Hide works everywhere.
- **Test plan:** a no-number test; a hide test; a no-sort test.
- **Sources:** `packages/core/src/leagues/achievements.ts:50` to `:84`.
- **Baseline:** `[ ]` hide flag not found.
- **Arabic and RTL:** The action is bilingual.

### SOC-2453 Pure evaluation, persistence elsewhere

- **Parent / sub-features:** SOC-2449.
- **What it does:** The evaluator is pure and a bad context cannot earn a badge.
- **Rules and edge cases:**
  - 1. 1. The evaluator reads a context and returns ids with no side effects.
  - 2. 2. A missing tier ranks as 0 and earns no climb badge.
  - 3. 3. Negative or NaN numbers earn nothing, `proposal` check.
  - 4. 4. The context is gathered by the db layer from players, season archives and tournaments.
  - 5. 5. A context from a remote league carries a self-reported mark, `proposal`.
  - 6. 6. Persistence and notification are in the db layer.
  - 7. 7. The evaluator never reads the clock.
  - 8. 8. A test passes NaN and a missing tier and asserts no badge.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/leagues/achievements.ts:134`.
- **Dependencies:** SOC-2449.
- **Acceptance:**
  - [ ] Bad input earns nothing.
  - [ ] The evaluator is pure.
- **Test plan:** a NaN test; a missing-tier test; a purity test.
- **Sources:** `packages/core/src/leagues/achievements.ts:1` to `:6`.
- **Baseline:** `[x]` pure by header, bad input rule `[unverified]`.
- **Arabic and RTL:** Not applicable.

### SOC-2454 Badges and remote leagues

- **Parent / sub-features:** SOC-2449.
- **What it does:** A badge earned in a remote league says where it was earned.
- **Rules and edge cases:**
  - 1. 1. A remote result comes from signed actions and is self-reported.
  - 2. 2. A badge from it carries a remote mark.
  - 3. 3. A remote badge is never described as verified.
  - 4. 4. A learner can choose not to count remote results.
  - 5. 5. A badge earned locally and one earned remotely are shown apart.
  - 6. 6. A remote badge needs no reward.
  - 7. 7. The mark is text, not colour alone.
  - 8. 8. A test earns a badge from a remote context and asserts the mark.
- **Data:** a source mark on the earned record `[unverified]`.
- **API and events:** none.
- **UI:** a source mark.
- **Repo placement:** `packages/core/src/leagues/achievements.ts`.
- **Dependencies:** SOC-2449, SOC-2442.
- **Acceptance:**
  - [ ] The source is shown.
  - [ ] Remote is not verified.
- **Test plan:** a mark test; a choose-out test; a separation test.
- **Sources:** `packages/core/src/leagues/remote-client.ts:18`.
- **Baseline:** `[ ]` no source mark found.
- **Arabic and RTL:** The mark is bilingual.
