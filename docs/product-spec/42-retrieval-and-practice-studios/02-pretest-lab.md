# 42.2 Pretest page and PretestingLab

**Status:** reachable - `apps/web/app/pretest/page.tsx` exists and the import graph reaches it; `apps/web/tests/pretest-page.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 3f69644 of `main`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/pretest/page.tsx` (71 lines) and `apps/web/src/components/PretestingLab.tsx` (360 lines), both read in full. The candidates endpoint is contracted in PLAT-1550 and PLAT-1061, and the technique framing in TEC-003; this file covers only the page wiring and the lab component, which no existing entry describes.

### RPR-105 Pretest page data wiring and its four render states

- **Parent / sub-features:** area 42 retrieval and practice studios. Children RPR-106, RPR-107, RPR-108.
- **What it does:** The Pretest Lab page loads pretest candidates once with `useQuery` under the key `cognitive-pretesting` from `GET /api/cognitive/pretesting`, then renders one of four states: a danger Callout on fetch error, Skeleton placeholders while loading, an EmptyState when there is nothing to pretest, or the PretestingLab over the returned candidates with the protocol footer beneath it.
- **Rules and edge cases:**
  1. The typed payload is `{ ok, candidates: PretestCandidate[], sampleSize: number, protocol: { name, citation, note } }`; the page branches on `sampleSize === 0`, not on an empty candidates array.
  2. The empty state says "No young cards to pretest yet" and explains the protocol targets new material with stability under 3 days, pointing the learner to import or create cards first.
  3. The error Callout is titled "Could not load pretest candidates" and blames the ranking endpoint, not the learner.
  4. The protocol footer renders verbatim from the payload: name, citation, note, so the page never hardcodes the study reference.
  5. The header cites Kornell, Hays and Bjork 2009 descriptively, and the page enters with a GSAP reveal that reduced-motion skips.
- **Data:** the query payload above; no local mutation state.
- **API and events:** `GET /api/cognitive/pretesting` (contracted in PLAT-1550 and PLAT-1061).
- **UI:** `/pretest` page: PageHeader, Callout, two Skeleton rows, EmptyState with Lightbulb icon, PretestingLab, footer line.
- **Repo placement:** `apps/web/app/pretest/page.tsx`; component `apps/web/src/components/PretestingLab.tsx`.
- **Dependencies:** PLAT-1550, PLAT-1061, TEC-003.
- **Acceptance:**
  - [ ] `sampleSize: 0` renders the EmptyState even if candidates is non-empty.
  - [ ] A rejected fetch renders the danger Callout, not the lab.
  - [x] The footer shows the payload's protocol name, citation and note unchanged. `apps/web/tests/pretest-page.test.ts` (success state); behaviour in `apps/web/app/pretest/page.tsx:65`
- **Test plan:** component test with mocked `apiGet`: one case per render state; manual check of the footer text against the endpoint response.
- **Sources:** repo verified at 3f69644: `apps/web/app/pretest/page.tsx`.
- **Baseline:** [x] implemented: the wiring ships in `apps/web/app/pretest/page.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### RPR-106 The lab mirrors a pure core session machine through three phases

- **Parent / sub-features:** RPR-105.
- **What it does:** PretestingLab runs the guess, study, retest loop over the candidates. All protocol state lives in a `PretestingSession` instance from `@learning-hub/core` held in a ref; the component keeps a mirrored snapshot in React state purely for rendering and re-mirrors after every successful machine call.
- **Rules and edge cases:**
  1. The session is built from candidates mapped to `{ cardId, prompt: question, target }`; the original card front is kept only for display during study and retest.
  2. In the pretest phase the learner types a guess and picks a confidence from fixed steps of 10, 30, 50, 70 and 90 percent; the first keystroke starts a `searchMs` timer that is sent with the attempt.
  3. `recordPretestAttempt` moves the machine to the study phase, which shows the machine's feedback, the target under "Study this now", and the original question; "I studied it" calls `recordStudyEpisode` with the measured study delay.
  4. The retest phase asks for the answer from memory and offers "Correct recall" and "I missed it"; the Correct recall button self-checks by case-insensitive trimmed equality against the target before calling `recordRetest`.
  5. Retest tracks successive relearning: the panel shows `successfulRecalls/criterionRecalls` consecutive recalls for the active card.
  6. When no card is active the lab shows the completion panel: "All criteria met, session complete" with the full-compliance percentage, plus a "Run again" button that rebuilds the session and bumps a session-id key to reset the card view.
- **Data:** `PretestCandidate { cardId, front, target, kind, question, relatedness, solidPretest, stability, difficulty }`; machine snapshot `sessionState`; local `guess`, `confidence`, `guessStart`, `studyStart`, `retestInput`.
- **API and events:** none; the loop is fully local over core.
- **UI:** protocol banner, active-card panel with one block per phase, completion panel.
- **Repo placement:** `apps/web/src/components/PretestingLab.tsx`; machine in `packages/core` (`PretestingSession`, `evaluatePretestingSession`).
- **Dependencies:** RPR-105; TEC-003.
- **Acceptance:**
  - [ ] A correct pretest guess and a wrong one both advance to the study phase with feedback.
  - [ ] The retest panel shows the consecutive-recall progress of the active card.
  - [ ] "Run again" starts a fresh session over the same candidates.
- **Test plan:** component test driving the three phases with fake timers for `searchMs`; manual: finish a card to criterion and confirm the completion panel.
- **Sources:** repo verified at 3f69644: `apps/web/src/components/PretestingLab.tsx`.
- **Baseline:** [x] implemented: the loop ships in `apps/web/src/components/PretestingLab.tsx`.
- **Arabic and RTL:** the equality self-check is case-insensitive but script-sensitive; Arabic targets compare as typed. No other direction-specific behavior.

### RPR-107 Confident misses become hypercorrection targets in view

- **Parent / sub-features:** RPR-106.
- **What it does:** A wrong guess made with high confidence is treated as a hypercorrection opportunity (Butterfield and Metcalfe 2001): the study phase flags it inline, and the session report lists every confident miss under "Retest these confident misses first".
- **Rules and edge cases:**
  1. The inline flag appears in the study feedback panel only when `lastShockConfidence` is at least 0.7, that says it is a confident miss, names it a hypercorrection target now with a citation to Butterfield and Metcalfe 2001, and tells the learner to retest it first (paraphrase of the on-screen text)
  2. The report list renders each target as `card #id`, the confidence as a whole percent, and the guess truncated to 60 characters in monospace.
  3. The targets block renders only when `report.hypercorrectionTargets` is non-empty.
  4. The report itself comes from `evaluatePretestingSession` over the machine's per-card states, recomputed on every state change with `useMemo`; the component adds no scoring of its own.
  5. Haptics follow the machine outcome: `hapticHeavy` on a wrong guess, `hapticLight` on a correct one and on study and criterion met, `hapticWarning` when a retest misses the criterion.
- **Data:** `PretestingSessionReport` fields `hypercorrectionTargets` (`cardId`, `confidence`, `guess`), `protocolCompliance`, `meanPredictedMultiplier`, `relearningQueue`, `guidance`.
- **API and events:** none.
- **UI:** the amber inline note in the study panel and the amber targets block below the telemetry grid.
- **Repo placement:** `apps/web/src/components/PretestingLab.tsx`.
- **Dependencies:** RPR-106.
- **Acceptance:**
  - [ ] A 70-percent-or-higher confident miss shows the inline hypercorrection note; a low-confidence miss does not.
  - [ ] The targets list truncates long guesses at 60 characters.
- **Test plan:** component test: submit a wrong guess at 90 percent confidence and assert both the inline note and the list row.
- **Sources:** repo verified at 3f69644: `apps/web/src/components/PretestingLab.tsx`.
- **Baseline:** [x] implemented: hypercorrection surfacing ships in `apps/web/src/components/PretestingLab.tsx`.
- **Arabic and RTL:** no direction-specific behavior.

### RPR-108 Session telemetry tiles and the candidate quality badge

- **Parent / sub-features:** RPR-106.
- **What it does:** A four-tile grid under the loop shows the live session report: full protocol compliance as a percent, the mean predicted retention multiplier with a multiplication sign, the hypercorrection target count, and the relearning queue count, followed by the report's guidance sentence. Each active card also carries a badge stating whether it is a solid pretest or an arbitrary question, with its relatedness score.
- **Rules and edge cases:**
  1. The tiles read only from the memoized report, so they update on every machine transition without extra wiring.
  2. The badge reads "solid pretest · relatedness N" in a success tone when `solidPretest` is true and "arbitrary question · relatedness N" in a warning tone otherwise, making the pretesting literature's relatedness condition visible per card.
  3. The active card header shows `card #id` and its kind with underscores replaced by spaces.
  4. The completion panel quotes the same compliance percentage as the tile, so the two never disagree.
  5. When candidates is empty the completion panel instead says "No pretest candidates yet" with guidance to review material first, and hides the Run again button.
- **Data:** report fields as in RPR-107; badge fields `solidPretest` and `relatedness` from the candidate.
- **API and events:** none.
- **UI:** the telemetry grid, the guidance paragraph, the per-card header line and badge.
- **Repo placement:** `apps/web/src/components/PretestingLab.tsx`.
- **Dependencies:** RPR-106, RPR-107.
- **Acceptance:**
  - [ ] All four tiles derive from the same report object in one render.
  - [ ] The badge tone and wording switch on `solidPretest`.
  - [ ] With zero candidates the Run again button does not render.
- **Test plan:** component test over a scripted session: assert tile values against `evaluatePretestingSession` output and the badge switch.
- **Sources:** repo verified at 3f69644: `apps/web/src/components/PretestingLab.tsx`.
- **Baseline:** [x] implemented: the telemetry grid and badge ship in `apps/web/src/components/PretestingLab.tsx`.
- **Arabic and RTL:** the multiplication sign and percent are numeral-stable. No direction-specific behavior.
