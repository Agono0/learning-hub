# 41.02 Sleep hours and sleep quality

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/core/tests/physio.test.ts` imports it; not driven in a browser.

Boundary: this file owns what is stored and accepted for the two sleep columns. Folder 38 (LSI) owns the sleep-versus-retention correlation maths and consumes these values; neither restates the other. Related: PLN-254 in `19-study-planning/16-session-review-and-journal.md`.

### PHY-103 Sleep hours as a self-reported number

- **Parent / sub-features:** PHY-101.
- **What it does:** A person types how many hours they slept for a date, in steps of half an hour in the form, and the app stores that number as given. It is a typed estimate. The app never reads a sleep tracker, a phone sensor or a wearable for it. AS-BUILT note against PLN-254 (rule 3: the screen says the app cannot measure sleep, health or mood): `physio_log.sleep_hours` is a user-entered figure that the app stores and later correlates with retention, so the product does hold sleep data. The two do not contradict on measurement, but PLN-254 describes no stored sleep, and the divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The repo clamps the value into 0 to 24 with `clamp(0, 24, v)`. A request of 99 is stored as 24, and -3 is stored as 0. No error is returned and the caller is not told the value changed.
  - 2. The column is `real`, so 7.25 is kept. The form's `step="0.5"` is a hint only; the web route's schema is `z.number().nullable().optional()` with no range or step.
  - 3. A stored 24 or a stored 0 is accepted as real data. Nothing flags "slept 24 hours" as implausible.
  - 4. `null` means not logged. In the insights route a null is carried as a gap in the day series and that day is skipped when pairing; in the physio repo a day without sleep is excluded from the sleep-versus-retention input.
  - 5. A day with 0 hours is included in the "under 6 hours" group of `sleepVsRetention` (`sleepHours < 6`), because 0 is not null. A user who enters 0 to mean "skip" distorts that group.
  - 6. The figure is attached to the date it is saved under, with no rule for whether it describes the night before or after; the field label is just "sleep (h)".
- **Data:** `physio_log.sleep_hours` real, nullable, written range 0 to 24.
- **API and events:** `sleepHours` on `POST /api/physio`; MCP `sleepHours` is `z.number().min(0).max(24).optional()`, so MCP rejects 25 where the repo would clamp it; CLI `--sleep` rejects outside 0 to 24 with a `FlagError`.
- **UI:** number input labelled "sleep (h)" with `min=0 max=24 step=0.5`, bed icon; history column "sleep" shows the number or an em placeholder.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`clamp`, `upsertPhysioLog`), `packages/db/src/schema.ts` (`sleepHours`), `apps/mcp/src/tools/lifestyle.ts`, `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** PHY-101, PHY-102; PLN-254 for the honesty line; folder 38 as the consumer.
- **Acceptance:**
  - [ ] A POST with `sleepHours: 99` stores 24 and a POST with `-3` stores 0.
  - [ ] A POST with `sleepHours: null` on a new date stores `null`, not 0.
  - [ ] The sleep field shows a line saying the number is entered by the person and not measured.
- **Test plan:** boundary test of the clamp (already exercised with 99 in the repo test); handler test with `null`; UI test for the label line (new).
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/core/src/physio.ts` `sleepVsRetention` (read, `SHORT_SLEEP_MAX_H = 6`); `apps/web/src/server/handlers/insights/route.ts` (read); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/cli/src/commands/lifestyle.ts` (read); PLN-254 (read).
- **Baseline:** [x] implemented: storage, clamp and form in `physio.ts` and `physiology/page.tsx`. [ ] the "entered, not measured" line is not built.
- **Arabic and RTL:** the number input stays left-to-right inside a mirrored form; digits entered as Arabic-Indic numerals are not converted by the code, and `Number()` on such a string yields NaN, so numeral normalisation is an open input gap.

### PHY-104 Sleep quality on a 1 to 5 scale

- **Parent / sub-features:** PHY-101.
- **What it does:** A person rates how well they slept from 1 (poor) to 5 (good) for the date. It is a separate field from hours, so "long but poor" and "short but good" nights can be told apart later.
- **Rules and edge cases:**
  - 1. The repo clamps into 1 to 5. A rating of 0 becomes 1 and a rating of 10 becomes 5. The repo test asserts the 10 to 5 case.
  - 2. The column is `integer`, but the repo does not round and the web route does not require an integer, so a request of 3.5 reaches the database as given. MCP requires `.int()`. The CLI does not set `int` on `--quality`.
  - 3. The CLI accepts 0 to 10 for `--quality`, wider than the 1 to 5 the column holds; 7 is accepted by the CLI and silently stored as 5.
  - 4. A zero rating cannot mean "no rating". Sending 0 stores 1. Only `null` or an absent field means no rating.
  - 5. The scale has no stored labels; the UI says "(1-5)" and nothing explains which end is good.
  - 6. The value is consumed as a plain number by the insights route, so a stored 3.5 is treated as valid input.
- **Data:** `physio_log.sleep_quality` integer, nullable, written range 1 to 5.
- **API and events:** `sleepQuality` on POST; MCP `z.number().int().min(1).max(5)`; CLI `--quality`.
- **UI:** number input "sleep quality (1-5)" with `min=1 max=5`; history column "quality".
- **Repo placement:** `packages/db/src/repos/physio.ts`, `apps/web/app/physiology/page.tsx`, `apps/web/src/server/handlers/insights/route.ts` (reads `sleep_quality`), `apps/cli/src/commands/lifestyle.ts`.
- **Dependencies:** PHY-103.
- **Acceptance:**
  - [ ] A rating of 0 is refused with a message, or stored as an explicit documented 1; the chosen behavior is tested.
  - [ ] A rating of 3.5 is rejected or rounded on every surface, with the same result.
  - [ ] The form states which end of the scale is good.
- **Test plan:** table-driven test of 0, 1, 5, 6, 3.5 and null across the repo, handler, MCP and CLI; a UI label test.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/db/tests/physio-canvas-repo.test.ts` (read, clamp case); `apps/mcp/src/tools/lifestyle.ts` (read); `apps/cli/src/commands/lifestyle.ts` (read); `apps/web/app/physiology/page.tsx` (read).
- **Baseline:** [~] partly: the clamp and storage exist in `physio.ts`; integer enforcement and a scale label do not.
- **Arabic and RTL:** the scale is a number, so no direction flip is needed; the explanatory label must not rely on "left is worse".
