# 41.04 Caffeine cutoff hour and arousal rating

**Status:** reachable - `apps/web/app/physiology/page.tsx` exists and the import graph reaches it; `packages/core/tests/physio.test.ts` imports it; not driven in a browser.

Boundary: this file owns the two columns as stored data. Folder 38 (LSI) owns correlation maths; it does not read either column today (PHY-114). Related owned entries: PLN-297 in `docs/product-spec/19-study-planning/21-when-you-study-best.md` (heading at line 89), PLN-254 in `docs/product-spec/19-study-planning/16-session-review-and-journal.md` (heading at line 117).

### PHY-107 Caffeine cutoff hour

- **Parent / sub-features:** PHY-101.
- **What it does:** A person can record the hour of the day (0 to 23) at which they had their last caffeine, as a plain number. Today that number is stored and shown in the history data, but the "Caffeine cutoff" card on the page shows advice computed from a bedtime hour (default 23), not from what was logged. AS-BUILT note against PLN-297: rules 2, 4 and 5 there say the app gives no intake advice, requires no caffeine log and stores nothing about caffeine as a health record. The shipped code stores `caffeine_cutoff_hour` in `physio_log` and renders advice ("Last caffeine by 15:00...") from `caffeineCutoffAdvice`, so it diverges from PLN-297 rule 2. The divergence stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The repo clamps into 0 to 23. The CLI accepts `--cutoff` 0 to 24 and 24 is stored as 23, which turns "midnight" into "11 pm" silently. MCP accepts only integers 0 to 23.
  - 2. The column is `integer` and the web route does not require an integer, so 14.5 is stored; nothing in the app reads minutes.
  - 3. The cutoff is an hour with no date shift. "Last coffee at 1 am" belongs to the date saved, and the app cannot tell whether that is the night before.
  - 4. `getPhysioInsights` does not use the stored value. It computes `caffeineCutoffAdvice(bedtimeHour)` with `bedtimeHour` from the query (`?bedtime=`), default 23, falling back to 23 when outside 0 to 23. The page text says "keep your cutoff hour in the daily log for precision", which is not what the code does.
  - 5. `caffeineCutoffAdvice` throws a `RangeError` for a non-integer or out-of-range bedtime. The GET route parses with `parseInt`, so `bedtime=abc` becomes NaN and `getPhysioInsights` guards it by the `>= 0 && <= 23` test, which a NaN fails, so it falls back to 23 and does not throw.
  - 6. Logging caffeine is optional and gates nothing; every other field saves without it.
  - 7. A cutoff is not a dose. The app stores no amount, source or caffeine type.
- **Data:** `physio_log.caffeine_cutoff_hour` integer, nullable, written range 0 to 23.
- **API and events:** `caffeineCutoffHour` on POST and MCP; CLI `--cutoff`; `GET /api/physio?bedtime=<0-23>`.
- **UI:** number input "caffeine cutoff (0-23h)"; card "Caffeine cutoff (8h rule)" with the advice sentence and the assumed bedtime.
- **Repo placement:** `packages/db/src/repos/physio.ts`, `packages/core/src/physio.ts` (`caffeineCutoffAdvice`, `CAFFEINE_CUTOFF_HOURS_BEFORE_BED = 8`), `apps/web/src/server/handlers/physio/route.ts`, `apps/web/app/physiology/page.tsx`.
- **Dependencies:** PHY-101; PLN-297 (`docs/product-spec/19-study-planning/21-when-you-study-best.md`) for the reconciliation decision.
- **Acceptance:**
  - [ ] The CLI refuses `--cutoff 24` or the repo documents 24 as 23.
  - [ ] The card text matches what the code does with the logged hour (uses it, or stops claiming it does).
  - [ ] Reconciliation with PLN-297 is decided and the loser is edited.
- **Test plan:** repo test with 23, 24 and 14.5; handler test for `?bedtime=abc`; copy test on the card note.
- **Sources:** `packages/db/src/repos/physio.ts` (read); `packages/core/src/physio.ts` (read); `apps/web/src/server/handlers/physio/route.ts` (read); `apps/web/app/physiology/page.tsx` (read); `apps/cli/src/commands/lifestyle.ts` (read); PLN-297 (read, `docs/product-spec/19-study-planning/21-when-you-study-best.md` line 89).
- **Baseline:** [~] partly: the column, clamp and bedtime-based advice exist (`physio.ts`, `core/src/physio.ts`); the logged value is never read back into advice.
- **Arabic and RTL:** the hour is shown on a 24-hour clock in Latin digits; a localised 12-hour clock with an Arabic am/pm marker is not built.

### PHY-108 Arousal rating from 1 to 10

- **Parent / sub-features:** PHY-101.
- **What it does:** A person rates how wound up or sluggish they felt on a 1 to 10 scale. The page shows the newest rating with an arousal zone (understimulated, optimal, overstimulated) and a one-line tip. This is a self-rating of state; the app does not infer it from the heart-rate coherence tools on the same page.
- **Rules and edge cases:**
  - 1. The repo clamps into 1 to 10. A rating of 20 becomes 10 (the repo test asserts it). The CLI accepts `--arousal` 0 to 10 and a 0 is stored as 1.
  - 2. The column is `integer`; the web route does not require an integer, so 5.5 is stored. MCP requires `.int()`. `yerkesDodsonZone` accepts any finite number from 1 to 10 and throws `RangeError` otherwise.
  - 3. The zone is judged against a task difficulty. `getPhysioInsights` fixes the difficulty at `'moderate'` (band 5 to 7) and never asks the person, so a rating of 4 on a day of easy review reads as understimulated while a hard topic would call it optimal.
  - 4. With no rating logged the code evaluates the zone on a default of 5 and returns `value: null`, so the card shows an "optimal" zone with no rating. The label in the UI prints the rating only when `value != null`.
  - 5. Only the newest non-null rating counts; earlier ratings are ignored by the card.
  - 6. The tip text mentions breathing and a warm-up review. It is generic and does not refer to health conditions.
  - 7. No rating is compared with other people and none is exposed outside the owner's device by this repo code.
- **Data:** `physio_log.arousal` integer, nullable, written range 1 to 10.
- **API and events:** `arousal` on POST and MCP; CLI `--arousal`.
- **UI:** number input "arousal (1-10)" with a gauge icon; card "Yerkes-Dodson zone" with the zone in capitals-on-first-letter and the tip, or "Log arousal to place yourself on the inverted-U." when the advice string is missing.
- **Repo placement:** `packages/db/src/repos/physio.ts` (`getPhysioInsights`), `packages/core/src/physio.ts` (`yerkesDodsonZone`, `OPTIMAL_BAND`), `apps/web/app/physiology/page.tsx`.
- **Dependencies:** PHY-101.
- **Acceptance:**
  - [ ] With no rating logged the card does not show a zone as if a rating existed.
  - [ ] A rating of 5.5 is rejected or rounded identically on all surfaces.
  - [ ] The zone card names the task difficulty it assumed.
- **Test plan:** repo test with no rows and a null rating; unit test of band edges 3, 5, 7 for each difficulty (exists in `packages/core/tests/physio.test.ts` for titles on hard, easy, moderate); UI test for the empty state.
- **Sources:** `packages/core/src/physio.ts` (read); `packages/db/src/repos/physio.ts` (read); `packages/core/tests/physio.test.ts` (read, titles); `apps/web/app/physiology/page.tsx` (read); `apps/cli/src/commands/lifestyle.ts` (read).
- **Baseline:** [~] partly: storage, clamp and zone exist; the no-rating state and difficulty choice are not honest in the card (`physio.ts` default of 5).
- **Arabic and RTL:** the 1 to 10 scale needs no mirroring; zone names need Arabic translations and the gauge icon is non-directional.
