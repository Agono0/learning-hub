# 38.03 Small-sample labelling

**Status:** reachable - `apps/web/src/components/InsightsSection.tsx` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns how thin data is flagged. Wording rules for causation are 38.04.

### LSI-301 Small-sample caveat and the days-with-retention note

- **Parent / sub-features:** root of 38.03. No children.
- **What it does:** Every insight carries a caveat line. When fewer than 10 days have both numbers, the caveat says so and calls the result a hint, not a finding. The screen also tells the learner how many days have review data when that count is under 10, so a thin report is visibly thin before any card is read.
- **Rules and edge cases:**
  - 1. The threshold is `n < 10`, where `n` is the number of complete pairs for that insight, not the number of logged days overall. Two insights in one report can fall on different sides of the line.
  - 2. The text is built from `n`: "Only 3 days with both numbers" for n of 3, and "Only 1 day" with a singular noun when n is 1 (`n === 1 ? '' : 's'`).
  - 3. At n of 0, 1 or 2 the maths guard returns r null (LSI-201), so the caveat and the "not enough days" statement (LSI-501) appear together. They say the same thing twice, once as a statement and once as a caveat.
  - 4. `daysWithRetention` is the count of non-null retention days in the 60 day window and is separate from per-insight `n`. A learner can have 30 retention days yet only 4 mood pairs.
  - 5. The section subtitle appends "Only N days with review data so far" when `daysWithRetention` is below 10, with the same singular rule. It is computed from retention only, so it can be silent while the mood or sleep insight is thin.
  - 6. Ten is a judgement threshold of ours and is not derived from a power calculation. At n of 10 a correlation of 0.4 is still weak evidence. The caveat for n of 10 or more says "worth noticing", not "reliable".
  - 7. The caveat is stored on the insight, so API clients and any future MCP tool receive it with the number and cannot drop it by accident.
  - 8. The wording is English only; see Arabic and RTL below.
- **Data:** `Insight.caveat: string`, `InsightsReport.daysWithRetention: number`.
- **API and events:** both fields are in the `GET /api/insights` body.
- **UI:** the grey caveat line under each card, and the subtitle suffix in `InsightsSection`.
- **Repo placement:** `packages/core/src/insights.ts` (the `caveat` expression); `apps/web/src/components/InsightsSection.tsx` (subtitle logic).
- **Dependencies:** LSI-201, LSI-501.
- **Acceptance:**
  - [ ] An insight with n of 3 has a caveat containing "Only 3 days".
  - [ ] An insight with n of 1 uses the singular "day".
  - [ ] With 4 retention days the subtitle shows "Only 4 days with review data so far"; with 10 it shows nothing.
- **Test plan:** the existing `labels small samples honestly` unit test covers n of 3; add n of 1, n of 9, n of 10 boundary tests and a component test for the subtitle at 9 and 10.
- **Sources:** `packages/core/src/insights.ts`, `apps/web/src/components/InsightsSection.tsx`, `packages/core/tests/insights.test.ts`; read.
- **Baseline:** [x] caveat and subtitle exist; [ ] no test at the n of 9 and 10 boundary.
- **Arabic and RTL:** caveat and subtitle are English literals built by string concatenation and cannot be translated by catalog today. The numeral inside would need locale digits in an Arabic build. The card layout uses flex and wraps, so mirroring needs no logic change.
