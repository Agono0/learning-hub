# 41.03 Exercise minutes and exercise timing

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/core/tests/physio.test.ts` imports it; not driven in a browser.

Boundary: this file owns the two exercise columns as stored data. Folder 38 (LSI) owns the exercise-versus-retention correlation maths and consumes `exercise_minutes`; neither restates the other.

### PHY-105 Exercise minutes for the day

- **Parent / sub-features:** PHY-101. Sibling PHY-106.
- **What it does:** A person records how many minutes they exercised on a date. The number is a day total, not a session list, so a morning run and an evening walk are one figure the person adds up.
- **Rules and edge cases:**
  - 1. The repo clamps into 0 to 600. A request of 1000 is stored as 600 (the repo test asserts this). The unit is minutes and there is no per-type split, intensity or heart-rate input.
  - 2. The same field is capped differently elsewhere: the MCP schema allows up to 720, the CLI allows up to 1440, and the form says `max=600`. The repo clamp wins for all, so MCP and CLI values above 600 are stored as 600 without any message. Tracked in PHY-111.
  - 3. The column is `integer`; the web route does not require an integer and the repo does not round, so 30.5 reaches the database as given. MCP requires `.int()`.
  - 4. 0 is a real answer ("did not exercise") and overwrites an earlier value (PHY-102 rule 6). `null` means not logged.
  - 5. A day with 0 minutes and a day with no row differ in the insights series: 0 is a data point, a missing row is a gap.
  - 6. The field says nothing about when the exercise happened; timing is the separate column in PHY-106 and may be filled with no minutes, or the reverse.
- **Data:** `physio_log.exercise_minutes` integer, nullable, written range 0 to 600.
- **API and events:** `exerciseMinutes` on POST, MCP `physio_log` and CLI `--exercise`. No events.
- **UI:** number input "exercise (min)", `min=0 max=600`, dumbbell icon; history column "exercise".
- **Repo placement:** `packages/db/src/repos/physio.ts`, `apps/web/app/physiology/page.tsx`, `apps/web/src/server/handlers/insights/route.ts` (selects `exercise_minutes`), `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** PHY-101, PHY-102.
- **Acceptance:**
  - [ ] A request of 1000 minutes is stored as 600 on the web, MCP and CLI surfaces alike.
  - [ ] A request of 0 over a stored 45 stores 0.
  - [ ] The ranges quoted in the form, MCP schema and CLI help are one number.
- **Test plan:** the existing clamp test plus an MCP and CLI parity test at 601, 720 and 1440.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/db/tests/physio-canvas-repo.test.ts` (read); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/cli/src/commands/lifestyle.ts` (read); `apps/web/app/physiology/page.tsx` (read).
- **Baseline:** [~] partly: storage and the 600 clamp work in `physio.ts`; the three surfaces disagree on the cap.
- **Arabic and RTL:** the unit label "min" needs an Arabic abbreviation that does not collide with other labels; the number field stays left-to-right.

### PHY-106 Hours between learning and exercise

- **Parent / sub-features:** PHY-101. Sibling PHY-105.
- **What it does:** A person can note how many hours after a study block they exercised. The latest such value feeds one sentence of timing feedback on the physiology page. It is a recall figure the person types, not derived from the focus timer or the review log, so the app never checks it against when study really happened.
- **Rules and edge cases:**
  - 1. The repo clamps into 0 to 48 hours. MCP allows 0 to 24 and the CLI `--exercise-hours` allows 0 to 48; the form says `max=48`. A value of 30 is rejected by MCP and accepted by the others.
  - 2. The column is `real`; 4.5 is stored as given. The form step is 0.5.
  - 3. The page and `getPhysioInsights` use only the latest row (by date) that has a non-null value, found with `history.find`, not an average. An old value stays "latest" until a newer row sets one.
  - 4. A value can be saved with no `exercise_minutes`, so the nudge can describe exercise that has no duration.
  - 5. With no value anywhere the card shows the "no exercise logged yet" nudge, which is generic advice and not a statement about the person.
  - 6. The consumed window sentence is generated in `exerciseNudge`: 3 to 5 hours counts as on time, under 3 as early, over 5 as late. The copy cites a published study by name; no further claim should be added without a source.
  - 7. History reads only the 14 most recent rows on the page (the MCP tool reads 14 and returns 7), so "latest" is bounded by the `limit`: repo default 120, MCP 14.
- **Data:** `physio_log.exercise_hours_after_learning` real, nullable, written range 0 to 48.
- **API and events:** `exerciseHoursAfterLearning` on POST and MCP; CLI `--exercise-hours`.
- **UI:** number input "exercise, hours after learning" `step=0.5`; card "Exercise timing" shows the nudge and "last logged: T+<h>h" or "no exercise logged yet"; history column "T+" shows `+<h>h`.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`getPhysioInsights`), `packages/core/src/physio.ts` (`exerciseNudge`, `EXERCISE_OPTIMAL_HOURS_AFTER`), `apps/web/app/physiology/page.tsx`.
- **Dependencies:** PHY-105; folder 38 does not consume this column (see PHY-114).
- **Acceptance:**
  - [ ] A value of 30 is stored identically through web, MCP and CLI.
  - [ ] The card shows the value from the newest row that has one, not an older row.
  - [ ] The field label states the number is the person's own recollection.
- **Test plan:** parity test at 24, 30 and 48; a repo test that two rows with values resolve to the newer; copy test for the label.
- **Sources:** `packages/db/src/repos/physio.ts` `getPhysioInsights` (read); `packages/core/src/physio.ts` `exerciseNudge` (read); `packages/core/tests/physio.test.ts` (read, titles); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/web/app/physiology/page.tsx` (read).
- **Baseline:** [~] partly: storage, latest-value lookup and nudge exist in `physio.ts` and `core/src/physio.ts`; surface caps differ and no recollection label exists.
- **Arabic and RTL:** the "T+4h" shorthand must be spelled out in Arabic and keep its digits and sign in a consistent order inside RTL text; `+` before a number can visually flip in mixed text, so the string needs an isolation mark.
