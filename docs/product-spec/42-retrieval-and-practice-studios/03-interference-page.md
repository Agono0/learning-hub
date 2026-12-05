# 42.3 Interference and Lookalikes page

**Status:** reachable - `apps/web/app/interference/page.tsx` exists and the import graph reaches it; `apps/web/tests/dom/interference-page-locale.test.tsx` imports it; not driven in a browser.

Header: repo checked at commit 3f69644 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/interference/page.tsx` (276 lines, read in full) and the handler header of `apps/web/src/server/handlers/interference/route.ts`. The route is contracted in PLAT-1486, the core module in DISC-662, and the technique framing in TEC-009; this file covers only the page surface, which no existing entry describes.

### RPR-109 Audit load, summary panel and the empty state

- **Parent / sub-features:** area 42 retrieval and practice studios. Children RPR-110, RPR-111, RPR-112.
- **What it does:** On mount the page GETs `/api/interference` with `windowDays: 90` and renders the returned audit: a summary panel with the report headline, the scan counts, the report's advice and caveats, then one card per flagged pair, plus a panel of recent drill totals. With no flagged pairs it shows an EmptyState instead of a list.
- **Rules and edge cases:**
  1. The typed response is `{ audit: InfAudit, report: InfReport, drills: Array<{ a, b, days, correct, total, accuracy }> }`; the page adds no query beyond `windowDays: 90` (the handler default, within its 7..365 bounds per PLAT-1486).
  2. The summary line reports `{audit.scanned} cards compared, {audit.dismissed} pair(s) dismissed, {audit.confirmed} confirmed`, so the learner sees the audit's coverage, not just its hits.
  3. Advice and caveats render as two separate bullet lists straight from the report; caveats get the smaller, muted style.
  4. The EmptyState reads "No lookalike pairs" and explains no two usable cards are close enough in wording to be flagged.
  5. Until the first load resolves, the page shows a plain "Loading…" line; a failed load sets an error string in a `role="alert"` paragraph and the page keeps whatever it already had.
  6. The loaded region is `aria-live="polite"` so reloads after actions are announced.
- **Data:** `data: Response | null`, `error: string | null`; drill state lives in RPR-112.
- **API and events:** `GET /api/interference?windowDays=90`.
- **UI:** `/interference` page: summary Panel, pair list, EmptyState with the Copy icon, loading line, alert line.
- **Repo placement:** `apps/web/app/interference/page.tsx`; handler `apps/web/src/server/handlers/interference/route.ts` (PLAT-1486).
- **Dependencies:** PLAT-1486, DISC-662, TEC-009.
- **Acceptance:**
  - [ ] The page issues exactly one GET on mount with `windowDays: 90`.
  - [ ] `audit.pairs` empty renders the EmptyState, not an empty list.
  - [ ] A failed load shows the alert and does not clear previously loaded data.
- **Test plan:** component test with mocked `apiGet`: loading, error, empty and populated renders; verify the summary counts line.
- **Sources:** repo verified at 3f69644: `apps/web/app/interference/page.tsx`.
- **Baseline:** [x] implemented: the audit load ships in `apps/web/app/interference/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### RPR-110 Pair cards show kind, band, similarity and the evidence verdict

- **Parent / sub-features:** RPR-109.
- **What it does:** Each flagged pair renders as a Panel headed "Cards #a and #b" with a human label for the pair kind, a coloured band with its severity percent, the cue and target similarities, an optional decision status badge, one line of review-history evidence, and the core advice headline with its steps.
- **Rules and edge cases:**
  1. Kind labels are fixed: `same-cue-different-target` becomes "Same question, different answers", `same-target-different-cue` becomes "Different questions, same answer", `lookalike` becomes "Look alike on both sides", and `near-duplicate` becomes "Near duplicate".
  2. Band colours are `high` in rose, `watch` in amber, `low` in neutral; the severity percent is `Math.round(severity * 100)` in parentheses after the band.
  3. Similarities render as whole percents, and a null similarity renders as "n/a" rather than a fabricated zero.
  4. The evidence line switches on `evidence.verdict`: `interfering` quotes the exposed fail rate against the otherwise fail rate ("Fails X% right after the other card versus Y% otherwise"), `no-signal` says the review history shows no extra failures after the lookalike, and anything else says there is not enough review history yet.
  5. A set `status` renders as a bracketed badge after the band, making confirmed and dismissed pairs distinguishable without leaving the list.
- **Data:** `PairReport` fields `a, b, kind, band, severity, cueSimilarity, targetSimilarity, status, evidence, advice`.
- **API and events:** none directly.
- **UI:** the per-pair Panel inside the audit list.
- **Repo placement:** `apps/web/app/interference/page.tsx`.
- **Dependencies:** RPR-109; pair shapes from `@learning-hub/core/interference` (DISC-662).
- **Acceptance:**
  - [x] All four kinds map to their exact labels. `apps/web/tests/interference-pair-copy.test.ts`; behaviour in `apps/web/src/lib/interference-pair-copy.ts:9` and `apps/web/app/interference/page.tsx:184`
  - [x] A null similarity shows "n/a". `apps/web/tests/interference-pair-copy.test.ts`; behaviour in `apps/web/src/lib/interference-pair-copy.ts:17` and `apps/web/app/interference/page.tsx:193`
  - [x] The three evidence verdicts produce their three distinct lines. `apps/web/tests/interference-pair-copy.test.ts`; behaviour in `apps/web/src/lib/interference-pair-copy.ts:25` and `apps/web/app/interference/page.tsx:194`
- **Test plan:** component test over canned pairs: one per kind and one per verdict; assert labels, "n/a" handling and band classes.
- **Sources:** repo verified at 3f69644: `apps/web/app/interference/page.tsx`.
- **Baseline:** [x] implemented: the pair cards ship in `apps/web/app/interference/page.tsx`.
- **Arabic and RTL:** percentages are numeral-stable. No direction-specific behavior.

### RPR-111 Pair decisions: confirm, dismiss and undo, reloaded from the server

- **Parent / sub-features:** RPR-109.
- **What it does:** Each pair offers "I do confuse these" (confirm), "Not a problem" (dismiss), and, once a decision exists, "Undo choice" (clear). Every decision POSTs its action with the pair's ids and then reloads the whole audit, so the list always reflects server state.
- **Rules and edge cases:**
  1. Confirm and dismiss POST `{ action, a, b }`; clear POSTs `{ action: 'clear', a, b }`; the optional `note` field the handler accepts (PLAT-1486) is not used by the page.
  2. The clear button renders only when the pair has a `status`; undecided pairs cannot be cleared.
  3. All action buttons disable while any action is in flight (`busy`), so decisions cannot double-submit.
  4. A failed action shows its message in the shared alert line and returns null, leaving the list unchanged; the page never applies a local decision optimistically.
  5. The drill button is hidden for `near-duplicate` pairs: duplicates need editing, not discrimination practice (drill flow itself is RPR-112).
  6. Cards, schedules and reviews are never changed by these actions; the handler comment states decisions only record the learner's judgement about the pair.
- **Data:** `PairReport.status`; `busy` flag.
- **API and events:** `POST /api/interference` with actions `confirm`, `dismiss`, `clear`.
- **UI:** the button row on each pair Panel.
- **Repo placement:** `apps/web/app/interference/page.tsx`.
- **Dependencies:** RPR-110; PLAT-1486.
- **Acceptance:**
  - [ ] The clear button appears only on pairs with a status.
  - [x] After a decision the page re-GETs the audit rather than patching local state. Covered by `apps/web/tests/interference-drill-log.test.ts` (wiring check); behaviour in `apps/web/app/interference/page.tsx:90`
  - [ ] Near-duplicate pairs show no drill button.
- **Test plan:** component test: confirm a pair and assert the POST body and the following reload; assert the near-duplicate case hides the drill button.
- **Sources:** repo verified at 3f69644: `apps/web/app/interference/page.tsx`.
- **Baseline:** [x] implemented: the decision buttons ship in `apps/web/app/interference/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### RPR-112 Discrimination drill flow and the 30-day drill totals

- **Parent / sub-features:** RPR-109.
- **What it does:** "Drill this pair" POSTs `{ action: 'drill', a, b }` and opens a drill panel that steps through the drill's items: a prompt, a "Show answer" reveal, then "I had it" or "I mixed it up". After the last item the page POSTs `drill-log` with the correct count and total, closes the drill, and reloads the audit. A separate panel lists the last 30 days of drills per pair.
- **Rules and edge cases:**
  1. The drill renders one item at a time as "Drill, item X of N" with the drill's `contrast` note in muted text under the controls.
  2. The answer stays hidden until "Show answer"; the two judgement buttons appear only in the revealed state, so a judgement always follows seeing the expected answer.
  3. The running correct count is local; only the final `{ action: 'drill-log', a, b, correct, total }` reaches the server, within the handler's 0..50 and 1..50 bounds (PLAT-1486).
  4. Finishing the drill clears the drill state and reloads the audit, so the drills panel and the pair evidence refresh together.
  5. The drills panel renders only when at least one drill summary exists, each row reading "#a and #b: X of Y right (Z%) over D day(s)" with the accuracy formatted as a whole percent.
- **Data:** `drill: Drill | null` (`items: { prompt, expected }[]`, `contrast`, `a`, `b`), `step`, `right`, `revealed`.
- **API and events:** `POST /api/interference` with actions `drill` and `drill-log`.
- **UI:** the drill Panel replacing the list focus, and the "Drills in the last 30 days" Panel.
- **Repo placement:** `apps/web/app/interference/page.tsx`.
- **Dependencies:** RPR-111; drill shapes from `@learning-hub/core/interference` (DISC-662).
- **Acceptance:**
  - [ ] The reveal gate shows the judgement buttons only after "Show answer".
  - [x] The final drill-log body carries the counted correct and the drill's item total. Covered by `apps/web/tests/interference-drill-log.test.ts`; behaviour in `apps/web/src/lib/interference-drill.ts:21`
  - [ ] With no drill summaries the 30-day panel does not render.
- **Test plan:** component test driving a two-item drill to completion: assert the drill-log body and the reload; manual: verify the summary row math.
- **Sources:** repo verified at 3f69644: `apps/web/app/interference/page.tsx`.
- **Baseline:** [x] implemented: the drill flow and totals panel ship in `apps/web/app/interference/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.
