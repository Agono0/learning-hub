# 38.04 No-causation language

**Status:** reachable - `apps/web/src/components/InsightsSection.tsx` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns the rule that an insight never says one habit makes another outcome happen. The sentence templates themselves are 38.05.

### LSI-401 Associative wording only, and where the rule leaks

- **Parent / sub-features:** root of 38.04. No children.
- **What it does:** The product describes a relationship as days that "tend to come with" a different outcome, never as a cause. The module header states the rule: correlation never implies causation, and every statement is generated from the numbers, never embellished. The UI repeats it in its own section comment and the section copy reads "Correlations between your logged...".
- **Rules and edge cases:**
  - 1. The linking phrase is fixed: "days with more X tend to come with higher/lower Y". It describes days, not the learner's behaviour, so it cannot say "sleeping more raises your retention".
  - 2. Verbs of cause (improves, boosts, causes, makes, leads to) must not appear in any generated statement. A test should scan every statement for a banned word list.
  - 3. No advice is generated from an insight. The report never says "sleep more"; recommending behaviour from a correlation would claim causation by implication.
  - 4. The caveat for n of 10 or more reads "Correlation is not causation, but with n=N it is worth noticing." It is attached to every insight at that size, including ones with r null or direction none, where "worth noticing" is odd because there is nothing to notice. This is a wording leak.
  - 5. Direction is described relative to the behaviour. The wording never reverses it, so "higher retention days come with more sleep" is not produced, which avoids implying which variable moves first.
  - 6. Hidden confounders are not named. Weekends, exams and illness plausibly move sleep and retention together. The product does not list them, since doing so would be invented content; the caveat only says the link is not proof.
  - 7. Strength words (strong, notable, weak) describe the size of r, not the size of an effect. A strong link is not a large improvement.
  - 8. The learner-facing rule must hold on every future surface (MCP, CLI, digest). A new surface reuses the stored `statement` and `caveat` strings and does not rebuild its own prose.
- **Data:** `Insight.statement` and `Insight.caveat`, produced only in `computeLearningInsights`.
- **API and events:** none beyond the report payload.
- **UI:** card text in `InsightsSection`; the grey caveat line is always shown with its statement, in both the main cards and the tracked-pairs fold.
- **Repo placement:** `packages/core/src/insights.ts` (statement and caveat construction), `apps/web/src/components/InsightsSection.tsx`.
- **Dependencies:** LSI-501, LSI-301.
- **Acceptance:**
  - [ ] No generated statement contains a causal verb from the banned list.
  - [ ] Every card and every fold row shows its caveat beside its statement.
  - [ ] The n of 10 or more caveat does not appear on an insight whose r is null or whose direction is none.
- **Test plan:** a unit test that feeds varied series and scans statements for banned words; a component test that every rendered insight has its caveat text; the third check is a failing test to add, since current code attaches the caveat regardless.
- **Sources:** `packages/core/src/insights.ts` (header comment, caveat), `apps/web/src/components/InsightsSection.tsx` (header comment, subtitle); read.
- **Baseline:** [~] associative wording and caveat exist in `packages/core/src/insights.ts`; the null-result caveat leak and a banned-word test are not built.
- **Arabic and RTL:** a translation must keep the associative phrasing; direct translation of "tend to come with" into a causal construction is a risk, so the Arabic catalog entry needs review. No layout change.
