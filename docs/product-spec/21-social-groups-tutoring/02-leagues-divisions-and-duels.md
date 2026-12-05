# 21.2 Leagues, divisions, rounds and duels

**Status:** reachable - `apps/web/app/leagues/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `SOC`, range 2xx. The league engine, the duel scoring, the invite model, the authority reducer and the plausibility flags all exist in `packages/core/src/leagues/` and are quoted with their real constants. The authority and signed modules carry their own note that they are inactive groundwork; nothing here claims a running server.

### SOC-201 Division and round model

- **Parent / sub-features:** area 21 leagues. Children SOC-202 (scoring), SOC-203 (promotion), SOC-204 (seasons).
- **What it does:** A league is a set of players split into five divisions, bronze through diamond. Time is cut into rounds of a week by default, each round resets round points into season totals and moves the top and bottom of each division.
- **Rules and edge cases:**
  - 1. Divisions are exactly bronze, silver, gold, platinum, diamond, in that order (`DIVISION_ORDER`).
  - 2. A round is 1 to 28 days, default 7, and a season is 2 to 52 rounds, default 10.
  - 3. Round boundaries are computed in UTC from the season start date, so every device closes the round at the same instant regardless of local time (`roundEndsAt`).
  - 4. Standings inside a division sort by round points, then season points, then handle, so a tie is always broken deterministically.
  - 5. A new player joins at bronze with zero points and zero season points.
  - 6. Joining twice with the same handle is a no-op, not an error, so a retried join is safe.
  - 7. A round with no activity still closes and advances the counter. Nothing is skipped because it was quiet.
  - 8. The current round ends at the season start plus the round count times the round length, and the UI shows that instant in the viewer's time zone while the boundary stays UTC.
- **Data:** the league document is validated by `LeagueSchema` in `packages/core/src/leagues/engine.ts` (`lh-leagues/v1`): id, title, seasonStart, roundLengthDays, currentRound, season, seasonLengthRounds, players, promotionSlots, relegationSlots, scoring. Persistence shape (`proposal`): one `leagues` row with a JSON document plus a `league_players` table for queries.
- **API and events:** `GET /api/leagues/:id`, `POST /api/leagues/:id/rounds/close`. Events: round.closed, standings.changed.
- **UI:** leagues page `apps/web/app/leagues/page.tsx` (exists) with a division ladder and a round countdown.
- **Repo placement:** `packages/core/src/leagues/engine.ts` (exists), `packages/core/src/leagues/index.ts` (exists), handler `apps/web/src/server/handlers/leagues` (exists).
- **Dependencies:** SOC-202, area 8 XP, CAL-004 for display only.
- **Acceptance:**
  - [ ] Standings order by points, then season points, then handle.
  - [ ] A round boundary is identical on two devices in different time zones.
  - [ ] A duplicate join leaves the player list unchanged.
  - [ ] A quiet round still advances the round counter.
- **Test plan:** unit tests with fixed dates around a round boundary and across a DST change; handler test for duplicate join; UI test for the countdown.
- **Sources:** repo verified; the engine is our own module. League progression in a study product is compared at idea level with `../research/habitica-inventory-g1.md` (AGPL, ideas only, nothing executed).
- **Baseline:** `[x]` engine and schema exist. Persistence of a league document is `unknown`: confirm the table before writing to it.
- **Arabic and RTL:** Division names are translated; the ladder reads top to bottom in both directions and its arrows mirror. Round dates use the viewer's calendar and numerals.

### SOC-202 What earns league points

- **Parent / sub-features:** SOC-201. Children SOC-203.
- **What it does:** Points come from three kinds of activity: reviews, focus minutes and duels. The weights live in the league document, so a league can be tuned without a code change, and every award is one event with a handle and a count.
- **Rules and edge cases:**
  - 1. Default weights are 1 point per review, 1 point per focus minute, 25 per duel win and 10 per duel draw.
  - 2. An award event is one of reviews, focus or duel, and it carries the handle and the count. There is no generic add-points event.
  - 3. Points are integers and never negative. A correction is a separate compensating event, not a subtraction from the original.
  - 4. A review event awards for cards actually graded in the round window. A card graded twice in the window counts once per grade, and the client cannot send an arbitrary count above the review log.
  - 5. Focus minutes come from tracked sessions, so a session corrected later (PLN-133) adjusts the award in the round it belongs to.
  - 6. A duel awards the winner and, on a draw, both sides the draw weight.
  - 7. Awards for a handle not in the league are rejected, so a typo cannot create a phantom player.
  - 8. Round points reset at close; season points never reset inside a season.
- **Data:** `scoring` in the league document; `league_events` (`new`): id, leagueId, round, handle, kind, count, points, at.
- **API and events:** awards are written by the review, focus and duel paths; the league never polls. Event: points.awarded.
- **UI:** points breakdown on a player card, showing reviews, focus minutes and duels separately.
- **Repo placement:** `packages/core/src/leagues/engine.ts` (`awardPoints`, exists), callers in `packages/core/src/review.ts` and `packages/core/src/focus-timer.ts` (`unknown`: confirm the award call sites exist).
- **Dependencies:** SOC-201, area 10 review, area 8 focus.
- **Acceptance:**
  - [ ] A review award cannot exceed the number of graded cards in the window.
  - [ ] A duel draw awards both sides the draw weight.
  - [ ] An award for an unknown handle is rejected.
  - [ ] Round points reach zero after a close and season points do not.
- **Test plan:** unit tests per event kind; handler test for the over-count refusal; manual check that a corrected session adjusts the award.
- **Sources:** repo verified; weights are the module's own defaults and are not taken from any vendor.
- **Baseline:** `[x]` `awardPoints` and the three event kinds exist.
- **Arabic and RTL:** Point totals use locale digits; the breakdown table mirrors and its unit words are translated with correct plurals.

### SOC-203 Promotion and relegation at round close

- **Parent / sub-features:** SOC-201. Children SOC-204.
- **What it does:** Closing a round promotes the top players of each division except diamond and relegates the bottom except bronze. A player with zero points never promotes, even when alone at the top, so an empty division does not mint promotions.
- **Rules and edge cases:**
  - 1. Promotion slots and relegation slots are 1 to 10 each, default 3, stored on the league.
  - 2. Only players with at least one point in the round are promoted.
  - 3. A player promoted in a round is never also relegated in the same round.
  - 4. Diamond has no promotion target and bronze has no relegation target, and the close skips them instead of erroring.
  - 5. An empty division is skipped and produces no winner.
  - 6. The round winner of each division is recorded, and a winner is not required to be promoted when they are already in diamond.
  - 7. The close returns three lists: promoted, relegated and round winners, and the UI shows them before the new round starts.
  - 8. Closing a round twice with the same document is idempotent on the round counter only if the caller passes the already closed document; a stale document close is rejected by the authority path (SOC-208).
- **Data:** no new fields; `RoundResult` in `packages/core/src/leagues/engine.ts`.
- **API and events:** `POST /api/leagues/:id/rounds/close`. Events: player.promoted, player.relegated, round.won.
- **UI:** round close sheet listing the three groups with division badges.
- **Repo placement:** `packages/core/src/leagues/engine.ts` (`closeRound`, exists).
- **Dependencies:** SOC-201, SOC-202.
- **Acceptance:**
  - [ ] A division of one player with zero points promotes nobody and still records the winner.
  - [ ] A promoted player never appears in the relegated list of the same round.
  - [ ] Diamond close produces no promotion entries.
  - [ ] The close returns all three lists in one response.
- **Test plan:** unit tests per division edge case, including a one-player division; handler test for the response shape.
- **Sources:** repo verified; the zero-point rule is stated in the module comment and enforced in `closeRound`.
- **Baseline:** `[x]` implemented in `closeRound`.
- **Arabic and RTL:** Division badges are translated labels, not colour alone; the lists use locale digits and mirror.

### SOC-204 Season close and what survives it

- **Parent / sub-features:** SOC-203.
- **What it does:** At the end of a season the leader of the highest non-empty division becomes champion, the final table is archived, and everyone returns to bronze with zeroed season points. Career figures survive.
- **Rules and edge cases:**
  - 1. The champion is the leader of the highest division that has players, and the highest division outranks lower ones regardless of points.
  - 2. Ties inside a division break by season points, then handle.
  - 3. On close, season points reset to zero and every player returns to bronze.
  - 4. Rounds won, duels won and duels lost persist across seasons as career figures.
  - 5. The archived final table is stored with the season number and is readable later.
  - 6. A season cannot close before its round count is reached (`isSeasonComplete`).
  - 7. An empty league closes with a null champion and still archives an empty table, so the season counter advances.
  - 8. A player who joined mid-season resets with everyone else. There is no partial credit carried forward.
- **Data:** `league_seasons` (`new`): id, leagueId, season, champion, finalStandings JSON, closedAt. Migration 040 or later.
- **API and events:** `POST /api/leagues/:id/seasons/close`. Events: season.closed, champion.crowned.
- **UI:** season summary page with the champion, the final table and a career tab.
- **Repo placement:** `packages/core/src/leagues/engine.ts` (`closeSeason`, `isSeasonComplete`, `leagueLeader`, exist).
- **Dependencies:** SOC-203.
- **Acceptance:**
  - [ ] The champion comes from the highest non-empty division.
  - [ ] After close every player is bronze with zero season points.
  - [ ] Career duel and round figures are unchanged by the close.
  - [ ] Closing before the last round is refused.
- **Test plan:** unit tests with a two-division fixture and an empty league; handler test for the early close refusal; UI test for the summary.
- **Sources:** repo verified; the reset rule and the career-stats rule are stated in the module comment for `closeSeason`.
- **Baseline:** `[x]` implemented; no archive table exists yet, so persistence is `[ ]`.
- **Arabic and RTL:** The champion card uses `dir=auto` for the handle; the season number uses locale digits.

### SOC-205 Duels: one card at a time, with a scoring rule

- **Parent / sub-features:** area 21 leagues. Children SOC-206 (tournaments), SOC-207 (head to head).
- **What it does:** Two players answer the same cards at the same time. A correct answer scores 100 plus up to 50 for speed under two seconds, and the higher total wins. A duel is decided by the module, not by either client.
- **Rules and edge cases:**
  - 1. Round score is 100 for a correct answer plus a speed bonus that reaches 50 at or under 2000 ms, per `calculateDuelRoundScore` in `packages/core/src/guilds/index.ts`.
  - 2. A wrong answer scores zero for that card. There is no negative score.
  - 3. Both sides receive the same cards in the same order, and the order is part of the duel record.
  - 4. A side that does not answer inside the per-card time limit forfeits that card and the duel continues.
  - 5. A disconnect is not an automatic loss until the forfeit timer expires, and the result names the cause.
  - 6. Elo is computed by `calculateElo` and only changes on a decided duel.
  - 7. A duel is scored on activity between consenting members. The module says plainly that it cannot prove a human answered unaided, and the UI repeats that in one line on the result screen.
  - 8. Duels never change a card's review schedule, so a duel cannot be used to skip reviews.
- **Data:** `duels` (`new`): id, leagueId, aHandle, bHandle, cardIds, startedAt, decidedAt, scoreA, scoreB, result, cause. Migration 040 or later.
- **API and events:** `POST /api/leagues/:id/duels`, `POST /api/duels/:id/answer`, `POST /api/duels/:id/forfeit`. Events: duel.started, duel.decided, duel.forfeited.
- **UI:** duel screen with one card, a shared timer and the result sheet with the two scores.
- **Repo placement:** `packages/core/src/leagues/duels.ts` (exists), `packages/core/src/guilds/index.ts` (`calculateDuelRoundScore`, `calculateElo`, exist), handler `apps/web/src/server/handlers/leagues` (exists).
- **Dependencies:** SOC-201, area 10 cards.
- **Acceptance:**
  - [ ] A correct answer at 500 ms scores 150 and at 2500 ms scores 100.
  - [ ] A wrong answer scores zero and no negative.
  - [ ] Both sides receive the identical card order.
  - [ ] A duel changes no card due date.
  - [ ] The result screen states that unaided answering cannot be proven.
- **Test plan:** unit tests at the speed boundary values; handler tests for forfeit and disconnect; UI test for the result line.
- **Sources:** repo verified; the scoring and Elo functions exist. The honest limit is the module's own statement, restated.
- **Baseline:** `[x]` scoring, Elo and duel decision exist in `packages/core/src/leagues/duels.ts`; no duel table or screen.
- **Arabic and RTL:** The card follows card direction; scores and timers stay LTR numeric; the versus marker is a neutral glyph that mirrors.

### SOC-206 Tournaments inside a league

- **Parent / sub-features:** SOC-205.
- **What it does:** A league can run a short tournament: a bracket of duels inside one round, with a fixed entry list, seeded by season points, and a single winner.
- **Rules and edge cases:**
  - 1. A tournament has 4, 8 or 16 entries (`proposal`), and the bracket size is fixed at creation so later joins cannot unbalance it.
  - 2. Seeding is by season points, then handle. A bye is given to the top seeds when the entry count is not a power of two.
  - 3. Each match is one duel with the SOC-205 scoring. A tied match replays once with a fresh card set, and a second tie goes to the higher seed.
  - 4. A player who forfeits a match is out and their opponent advances.
  - 5. A tournament must finish inside its round, and an unfinished match at the round boundary is decided by the rules above, never left open.
  - 6. Tournament duels award league points at the normal duel weight, and the winner earns one extra award defined by the league, not a separate currency.
  - 7. The bracket is visible to all members, including matches between others.
  - 8. A tournament cannot be edited after its first match starts. Cancelling keeps the completed results.
- **Data:** `tournaments` (`new`): id, leagueId, size, seedOrder JSON, state, createdAt. `tournament_matches` (`new`): id, tournamentId, round, slot, aHandle, bHandle, duelId, winner.
- **API and events:** `POST /api/leagues/:id/tournaments`, `POST /api/tournaments/:id/matches/:id/result`. Events: tournament.created, match.decided, tournament.finished.
- **UI:** bracket view on the league page with the current match highlighted.
- **Repo placement:** `packages/core/src/leagues/tournaments.ts` (exists), handler `apps/web/src/server/handlers/leagues` (exists).
- **Dependencies:** SOC-205, SOC-203.
- **Acceptance:**
  - [ ] A 6 entry tournament gives byes to the top 2 seeds.
  - [ ] A tied match replays once and a second tie goes to the higher seed.
  - [ ] An unfinished match at the round boundary is decided, not left open.
  - [ ] Editing after the first match is refused.
- **Test plan:** unit tests over bracket generation for 4, 8 and 16; handler tests for replay and boundary; UI test for the bracket.
- **Sources:** repo verified; `packages/core/src/leagues/tournaments.ts` exists.
- **Baseline:** `[~]` a tournaments module exists; no table and no bracket UI.
- **Arabic and RTL:** Handles render with `dir=auto`; the bracket mirrors so the first round sits on the right in RTL, with connector lines drawn in the same direction.

### SOC-207 Head-to-head history between two players

- **Parent / sub-features:** SOC-205.
- **What it does:** Two players can see their shared record: wins, losses, draws, the last five results and the average margin. It is a small page, and it never exposes the other person's cards or answers.
- **Rules and edge cases:**
  - 1. The record counts only decided duels between the two handles.
  - 2. The last five results are shown with date, score and cause, with no card content.
  - 3. The average margin is the mean absolute difference in score, rounded to one decimal.
  - 4. A player can hide their own head-to-head page, and the other side then sees only the aggregate counts.
  - 5. A duel with a forfeit counts as a win and is marked as a forfeit in the list.
  - 6. The page never shows the opponent's review history, decks or study times.
  - 7. The record is computed from duel rows on read, so a deleted duel removes itself from both sides.
  - 8. A blocked player's head-to-head page is not reachable (SOC-505).
- **Data:** derived from `duels`; no new table.
- **API and events:** `GET /api/leagues/:id/head-to-head/:a/:b`. Events: none.
- **UI:** a card on the opponent's profile with the three counts and the recent list.
- **Repo placement:** `packages/core/src/leagues/headtohead.ts` (exists), handler `apps/web/src/server/handlers/leagues` (exists).
- **Dependencies:** SOC-205, SOC-505, SOC-601.
- **Acceptance:**
  - [ ] Only decided duels are counted.
  - [ ] A forfeit appears as a win marked as a forfeit.
  - [ ] Hiding the page leaves aggregate counts visible to the other side.
  - [ ] No card or deck content appears anywhere on the page.
- **Test plan:** unit tests on a fixture of six duels including one forfeit; handler test for the hidden state; UI test for the empty state.
- **Sources:** repo verified; `packages/core/src/leagues/headtohead.ts` exists.
- **Baseline:** `[~]` module exists; no page.
- **Arabic and RTL:** Numbers use locale digits; the result list aligns to the leading side and marks wins with a word, not a colour alone.

### SOC-208 Signed league updates and honest anti-cheat limits

- **Parent / sub-features:** area 21 leagues. Related SOC-205, SOC-501..506.
- **What it does:** When a league is hosted, every state change arrives as a signed envelope and is applied by an authority that owns the clock and the answer order. The app says what this proves and what it does not.
- **Rules and edge cases:**
  - 1. A mutation is signed by the member's device key, and the authority verifies the envelope before the reducer sees it (`verifyLeagueEnvelope` in `packages/core/src/leagues/signed.ts`).
  - 2. The authority controls who the actor is, when each duel side started and answered, the order of answers and when a round may close (`authority.ts` header).
  - 3. The authority cannot control whether a human answered unaided, and the module states this. The UI repeats it once on the league's rules page.
  - 4. Plausibility flags are advisory only: faster than reading, machine-regular timing, perfect and instant, all answers the same text. A flag says look, never cheated, and changes no score.
  - 5. A rejected envelope leaves the state untouched and returns a reason code, never a partial apply.
  - 6. A replayed envelope is refused by its timestamp and nonce, so a resend cannot double-award points.
  - 7. These modules are inactive groundwork today. A local league runs without a host and its scores are trust-based among members, and the UI says so.
  - 8. No anti-cheat claim appears in marketing copy. The only wording allowed is the module's own limitation statement.
- **Data:** signed envelopes and the authority state are documents; no new table proposed until hosting exists.
- **API and events:** `POST /api/leagues/:id/mutations` (`new`, hosted only). Events: mutation.rejected, flag.raised.
- **UI:** rules page with the limitation line; an organiser view listing flags with the word advisory.
- **Repo placement:** `packages/core/src/leagues/signed.ts`, `authority.ts`, `plausibility.ts`, `mutation-args.ts`, `signed-schemas.ts` (all exist).
- **Dependencies:** SOC-201, area 27 device keys.
- **Acceptance:**
  - [ ] A tampered envelope is rejected and the state is byte-identical after.
  - [ ] A replayed envelope is rejected by timestamp or nonce.
  - [ ] A plausibility flag changes no score and no standing.
  - [ ] The limitation sentence appears on the rules page of every league.
- **Test plan:** unit tests for signature verification and replay; property test that rejection never mutates state; UI test for the limitation line.
- **Sources:** repo verified. The limitation statements are the modules' own comments, restated, and are not softened.
- **Baseline:** `[x]` the modules exist and are marked inactive groundwork by their own comments. Hosting is `[ ]`.
- **Arabic and RTL:** The limitation sentence is a translated string; reason codes stay LTR and are shown with a translated explanation.
