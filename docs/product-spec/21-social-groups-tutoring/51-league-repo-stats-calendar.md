# 21.51 League repo: duel stats and round calendar

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/db/src/repos/leagues.ts` lines 960 to 1100 (duel stats body, round calendar types and the start of the round preview). The scoring function `scoreDuelSide`, the rest of the preview and the tests were not read or run. Findings: the stats table is sorted by win rate with a handle name tie break, so it is a ranking; a draw resets a streak the same as a loss; the calendar uses UTC midnight so a learner in Cairo sees the round turn at 02:00 local time in winter, a derived finding; the stats read every completed duel on each call.

### SOC-2565 Duel stats accumulation

- **Parent / sub-features:** SOC-202
- **What it does:** Stats are built by walking completed duels in the order they finished.
- **Rules and edge cases:**
  - 1. An unknown league slug returns null.
  - 2. Only complete duels of the league are read, ordered by completed time.
  - 3. Each duel updates both sides in one pass.
  - 4. Played goes up by one per side and accuracy is added to a running sum.
  - 5. Correct answer time is added only when at least one answer was correct.
  - 6. A win adds one to wins and one to the streak and updates the best streak.
  - 7. A loss or a draw sets the current streak to zero.
  - 8. A test asserts the streaks across win, draw, win.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:960` to `:1040`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:960` to `:1040`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2566 Duel stats result and order

- **Parent / sub-features:** SOC-202
- **What it does:** The table gives means and a fixed sort order.
- **Rules and edge cases:**
  - 1. Win rate is wins over played, and zero if nothing played.
  - 2. Average accuracy is the accuracy sum over played.
  - 3. Average correct time is the sum over the count of correct answers, or null.
  - 4. Rows are sorted by win rate, then wins, then average accuracy, then handle name.
  - 5. The handle name tie break means two equal players always show in the same order.
  - 6. This order is a ranking of people, so the surface needs the no ranking decision, a finding.
  - 7. The proposal is to show the columns with a sort the learner chooses and no rank number.
  - 8. A test asserts the sort and a null time.
- **Data:** none.
- **API and events:** none.
- **UI:** A sortable table without ranks.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1041` to `:1066`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1041` to `:1066`
- **Baseline:** `[x]` exists, ranking rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2567 Streak rule for draws

- **Parent / sub-features:** SOC-202
- **What it does:** A draw ends a streak the same as a loss.
- **Rules and edge cases:**
  - 1. The code sets the streak to zero on any non win.
  - 2. A draw is counted in draws and not in losses.
  - 3. Best streak keeps the longest run of wins.
  - 4. A learner who draws twice and wins loses the earlier run.
  - 5. Whether a draw should end a streak is a product choice not stated here, a finding.
  - 6. The proposal is to keep the current rule and name it on the screen.
  - 7. The streak is a game number and carries no reward.
  - 8. A test asserts the draw case and records the rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1019` to `:1030`
- **Dependencies:** SOC-202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1019` to `:1030`
- **Baseline:** `[x]` exists, rule `[~]` to confirm.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2568 Round window calendar

- **Parent / sub-features:** SOC-206
- **What it does:** Each round has a start and an end computed from the season start.
- **Rules and edge cases:**
  - 1. The season start date is read as midnight UTC.
  - 2. A round starts at the start plus the round number times the round length in days.
  - 3. A round ends one round length later.
  - 4. A day is a fixed 86400000 milliseconds, so there is no daylight saving shift.
  - 5. The result type holds the round number and two ISO times.
  - 6. The times are UTC, so a learner in Cairo sees a different local hour, a derived finding.
  - 7. The screen must show local times with the zone.
  - 8. A test asserts round zero and round three for a seven day length.
- **Data:** none.
- **API and events:** none.
- **UI:** A round dates line.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1072` to `:1087`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1072` to `:1087`
- **Baseline:** `[x]` exists, local display `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2569 Round preview type

- **Parent / sub-features:** SOC-206
- **What it does:** The preview is a read only forward view of the calendar.
- **Rules and edge cases:**
  - 1. The type holds slug, title, season start, round length, season length, current round and current window.
  - 2. It also holds a due now flag, milliseconds until round end, rounds remaining, a season complete flag and the season end.
  - 3. It holds a list of upcoming windows.
  - 4. The caller may ask for a count of upcoming windows.
  - 5. An unknown slug returns null.
  - 6. The function is pure calendar math and writes nothing, per the comment.
  - 7. The due now flag must be tested against an injected clock, and the clock use was not read.
  - 8. A test asserts rounds remaining at the last round is zero.
- **Data:** none.
- **API and events:** none.
- **UI:** A countdown line.
- **Repo placement:** `packages/db/src/repos/leagues.ts`:`:1068` to `:1100`
- **Dependencies:** SOC-206
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/db/src/repos/leagues.ts`:`:1068` to `:1100`
- **Baseline:** `[x]` type exists, body partly read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
