# 38.07 Insight suppression and trust

**Status:** reachable - `apps/web/src/components/InsightsSection.tsx` exists and the import graph reaches it; `packages/core/tests/learning-insights.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. This file owns which insights are promoted, which are tucked away, and what a learner sees when the report cannot be trusted. Wording is 38.04 and 38.05.

### LSI-701 Promote only notable links, fold the rest

- **Parent / sub-features:** root of 38.07. Children: LSI-702.
- **What it does:** The panel shows an insight as a card only when its correlation is at least notable, meaning |r| of 0.3 or more. Everything else, including weak links, no relationship and not-enough-data results, goes into a collapsed list labelled "Tracked pairs" with a count. The learner sees the strongest findings first and can still open the rest.
- **Rules and edge cases:**
  - 1. The split is `i.r != null && Math.abs(i.r) >= 0.3`, applied in the component. It is a second copy of the 0.3 cut point that also lives in `strengthOf` in core, so the two can drift apart.
  - 2. The cards keep the core order, so `sleep-retention` is listed before `focus-reviews` when both qualify. There is no ranking by |r|.
  - 3. A card can come from a tiny sample. n of 3 with r of 0.9 qualifies and is promoted, with only the grey caveat below it. Suppression is by magnitude, not by sample size. This is a trust gap: the headline card can be the least reliable one.
  - 4. The fold summary reads "Other tracked pairs (k)" when cards exist and "Tracked pairs (k)" when none do. It is hidden entirely when k is 0.
  - 5. Items in the fold show the sentence and the caveat as running text with a minus icon, with no r badge, so a weak link shows r only inside the sentence.
  - 6. When no insight reaches 0.3, the learner sees only the fold. There is no sentence saying that nothing notable was found.
  - 7. Nothing is hidden permanently. Every insight is always reachable in the fold, so suppression is ordering, not deletion.
  - 8. The learner cannot dismiss or pin a card. A dismissal feature is not built (`[ ]`).
- **Data:** none; the split is a client filter over the response array.
- **API and events:** none.
- **UI:** card grid for the promoted set, native `details` element for the rest; collapsed by default; both states render in light and dark.
- **Repo placement:** `apps/web/src/components/InsightsSection.tsx` (`meaningful`, `rest`).
- **Dependencies:** LSI-203, LSI-301, LSI-601.
- **Acceptance:**
  - [ ] An insight with r of 0.31 is a card and one with r of 0.29 is in the fold.
  - [ ] An insight with r null is in the fold.
  - [ ] The fold summary shows the count of folded insights and is absent when that count is 0.
- **Test plan:** component test with a fixed six-insight response at boundary r values; a test for n of 3 with a high r that documents the current behaviour and fails once a minimum-n promotion rule is added; manual check of both themes.
- **Sources:** `apps/web/src/components/InsightsSection.tsx`, `packages/core/src/insights.ts`; read.
- **Baseline:** [x] split and fold in `apps/web/src/components/InsightsSection.tsx`; [ ] sample-size gate for promotion not built.
- **Arabic and RTL:** the summary text is an English literal; the `details` marker and icons flip with direction. No numeral logic beyond digits in the count.

### LSI-702 Loading, failure and stale states

- **Parent / sub-features:** child of LSI-701.
- **What it does:** The panel is expected to tell the learner honestly whether it is loading, failed, empty or current. Today only loading is handled, so a failed request and a quiet report look alike. This entry states the intended behaviour and marks what is missing.
- **Rules and edge cases:**
  - 1. Loading: `q.isLoading` renders "Crunching your logs..." and is built.
  - 2. Failure: if the request fails, `q.data` is undefined; `insights` defaults to an empty array and the panel shows a header with no body. A visible error line with a retry control is not built.
  - 3. Empty: a brand new database still returns six insights with r null, all in the fold with not-enough-data sentences; that works but gives no pointer to where to log sleep or mood.
  - 4. Stale: `staleTime` is 5 minutes and the query key is plain `['insights']`, so saving a physio or journal entry elsewhere does not invalidate it. A mutation elsewhere should invalidate the key; this is not wired.
  - 5. Offline: when the transport cannot reach the data, the failure case applies. Whether a cached copy is shown is decided by the query client config, which is outside this entry.
  - 6. The component never shows `ok: false`, because the handler always returns `ok: true` on success and relies on `withRoute` for errors.
  - 7. A partial failure, such as one SQL read failing, fails the whole route; there is no per-insight degradation.
  - 8. The learner is never shown when the report was computed, so a 5 minute old report looks live.
- **Data:** none.
- **API and events:** query invalidation on a physio or journal save would call `queryClient.invalidateQueries({ queryKey: ['insights'] })` (`proposal`).
- **UI:** states: loading `[x]`, error `[ ]`, empty guidance `[ ]`, stale age `[ ]`, offline `[ ]`.
- **Repo placement:** `apps/web/src/components/InsightsSection.tsx`; logging mutations in the physio and journal components (paths not read, `unknown`).
- **Dependencies:** LSI-601, LSI-602.
- **Acceptance:**
  - [ ] A failed request shows an error message with a retry control, not a bare header.
  - [ ] A new-user report shows a line that points to the logging screen.
  - [ ] Saving a physio entry causes the next Analytics view to refetch.
- **Test plan:** component tests for rejected promise and for empty data; an integration test with a mutation then a view; manual offline script.
- **Sources:** `apps/web/src/components/InsightsSection.tsx`; read. The logging components were not read.
- **Baseline:** [~] loading state only, in `apps/web/src/components/InsightsSection.tsx`.
- **Arabic and RTL:** error and guidance strings would be catalog entries; the retry control mirrors with layout direction.
