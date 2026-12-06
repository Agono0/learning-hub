# 48-02 Feedback studio

Existing coverage: contract entries in `26-local-sync-device-discovery/218-api-handlers-g.md` (route) and `25-platform-specific/201-web-components-p.md` (studio). This file states the as-built classification, audit and error rules.

### FBS-101 AS-BUILT: the classifier and audit are English substring checks

- **Parent / sub-features:** Parent: area 48. Related: the route entry in `26-local-sync-device-discovery/218-api-handlers-g.md`.
- **What it does:** `FeedbackStudio` calls the engine in the browser with `classify` (the default), `audit`, `grade_response` or `generate_deck`; the `/api/feedback-studio` route that served the same four actions was removed as a duplicate. Classification puts each statement into one of four levels (task, process, self_regulation, self) by summing weights of cue phrases from a lexicon. The audit checks the set of statements against seven guidelines. AS-BUILT: every check is a lowercase substring or regex test on English text, so short fragments match inside longer words and non-English feedback matches nothing. The divergence is against the engine's own description of a "transparent cue lexicon"; no owned entry states it.
- **Rules and edge cases:**
  1. Text is lowercased and whitespace collapsed. A level's score is the sum of the weights of its cues found with `includes`. The highest score wins and a tie keeps the earlier level in the order task, process, self_regulation, self.
  2. With no cue at all the level is `task` and confidence 0. Otherwise confidence is the winner's share of the total cue weight. `declaredMismatch` is true when the author's `declaredLevel` differs from the computed one.
  3. Risks: trait praise, normative comparison, content-free praise and ego threat, each from a short phrase list. The normative list contains the bare word "rank", so "frank" and "drank" match. Content-free praise only fires when none of "because, since, step, strategy, method, check, verify, error, mistake, concept, reason" appears, and "since" or "step" match inside longer words.
  4. Audit guidelines are seven fixed ids (task focus, specific, non-evaluative, manageable, scaffold, process level, self regulation). "Specific" passes if the joined text contains any of "step, line, because, term, definition, formula, example", so "deadline" passes it. "Manageable" is an average of over 60 words per statement. "Scaffold" looks for "the answer is" or "correct answer is".
  5. Audit score is `round((passes + 0.5 * at_risk) / 7 * 100)`. An empty statement list is not an error: it returns 64, because four guidelines pass by default, process level is at risk and specific and self-regulation are violated.
  6. Level balance is 1 minus half the total variation distance from the target mix (task 0.35, process 0.30, self-regulation 0.30, self 0.05), as a percent; 0 with no statements. Self-focus safety is 100 minus 18 (trait), 14 (normative), 8 (content-free) or 16 (ego) per risk, floored at 0.
  7. Quality index is `round(0.4*alignment + 0.3*balance + 0.3*safety)`. A bare `classify` call with no statements returns 56 and a statement count of 0.
  8. Arabic or other non-English feedback matches no cue and no risk. It classifies as `task` with confidence 0, passes the self-risk checks and fails "specific".
- **Data:** None stored.
- **API and events:** None on the web app: the studio computes in the browser and calls no route. The `POST` and `GET /api/feedback-studio` handler was removed as a duplicate of those calls. No events.
- **UI:** The studio computes locally per `201-web-components-p.md`; this entry does not claim which surface calls the route.
- **Repo placement:** `apps/web/src/components/FeedbackStudio.tsx`, `packages/core/src/feedback-studio/feedback-engine.ts`, `packages/core/src/feedback-studio/content.ts` (cue lexicon, guidelines).
- **Dependencies:** FBS-102.
- **Acceptance:**
  - [ ] A statement with "frank" and no other cue gets no normative-comparison risk (fails today).
  - [ ] An empty audit returns 64 and an empty classify returns a quality index of 56 (documents the current defaults).
  - [ ] A tie between two levels returns the earlier level in the documented order.
- **Test plan:** Engine tests for the three checks; the first needs word-boundary matching.
- **Sources:** `packages/core/src/feedback-studio/feedback-engine.ts` (read, lines 84 to 540), `packages/core/src/feedback-studio/content.ts` (read, guideline ids and a lexicon sample), `apps/web/src/components/FeedbackStudio.tsx` (read).
- **Baseline:** [x] engine and studio in the files above; matching is substring based.
- **Arabic and RTL:** English-only cue lexicon; no Arabic cues exist.

### FBS-102 AS-BUILT: grading an unknown scenario or option returns a 500

- **Parent / sub-features:** Parent: FBS-101.
- **What it does:** AS-BUILT: `grade_response` calls `gradeScenarioResponse`, which throws a plain `Error` for an unknown scenario id or option id. The route that used to wrap that call and turn it into a 500 `Internal error` was removed as a duplicate, so the throw reaches a direct core caller unchanged, and the studio cannot produce it: its scenario select lists the canonical scenarios and falls back to the first. The divergence is against a caller's expectation of a named 404; no owned entry states it.
- **Rules and edge cases:**
  1. `response` needs a non-empty `scenarioId` and `optionId`, and `confidence` is an integer 1 to 5 (default 3).
  2. The hypercorrection flag is true when the chosen option is wrong and confidence is 4 or higher. Confidence never changes the feedback text.
  3. The reply contains `isCorrect`, `misconceptionTag` (null when none), `hypercorrectionFlag`, the three-level `feedback` object and the scenario `explanation`. It has no `success` field.
  4. A correct option returns its own feedback text; the response does not mark which option was right when the answer is wrong.
  5. The error text is not shown to the client; the 500 carries only the generic message, so a typo in a scenario id is indistinguishable from a server fault.
- **Data:** None stored; nothing records the answer or the confidence.
- **API and events:** None on the web app; the studio calls `gradeScenarioResponse` in the browser.
- **UI:** Not confirmed.
- **Repo placement:** `packages/core/src/feedback-studio/feedback-engine.ts` (`gradeScenarioResponse`), `apps/web/src/components/FeedbackStudio.tsx`.
- **Dependencies:** FBS-101.
- **Acceptance:**
  - [ ] An unknown scenario id from a direct core caller throws an error naming it (the studio's select cannot produce one).
  - [ ] A wrong answer with confidence 4 returns `hypercorrectionFlag: true`; with confidence 3 returns false.
  - [ ] A missing `response` returns 400.
- **Test plan:** Engine tests; the first needs the engine to throw an error naming the id.
- **Sources:** `packages/core/src/feedback-studio/feedback-engine.ts` (read, lines 540 to 580), `apps/web/src/components/FeedbackStudio.tsx` (read, `PracticePanel`).
- **Baseline:** [~] grading works; the throw is unnamed, per `feedback-engine.ts`.
- **Arabic and RTL:** Feedback text is English content.

### FBS-103 Deck export silently drops unknown scenario ids

- **Parent / sub-features:** Parent: FBS-101.
- **What it does:** `generate_deck` returns `{ cards, count }`. With no `scenarioIds` it exports every canonical scenario; with ids it exports only the ones found.
- **Rules and edge cases:**
  1. Each scenario gives one concept card (front is `[domain] stem`, back is the correct option and the explanation) and one misconception card per wrong option that has a tag.
  2. A scenario with no correct option is skipped entirely.
  3. Unknown ids are dropped without a signal, so a list of only unknown ids returns `{ cards: [], count: 0 }` with a 200.
  4. Cards carry `front`, `back`, `tags` and `sourceRef` (`feedback-scenario:<id>` or `feedback-scenario:<id>#<option>`), but no FSRS stability or difficulty, in spite of the action name. The caller must pick the scheduler defaults.
  5. Tags are lowercased domain names plus `concept` or `misconception`.
- **Data:** None stored.
- **API and events:** None on the web app; the studio calls `generateFeedbackFSRSCards` in the browser.
- **UI:** Not confirmed.
- **Repo placement:** `packages/core/src/feedback-studio/feedback-engine.ts` (`generateFeedbackFSRSCards`), `apps/web/src/components/FeedbackStudio.tsx`.
- **Dependencies:** FBS-101.
- **Acceptance:**
  - [ ] An export of one known id returns one concept card and one card per tagged wrong option.
  - [ ] Only unknown ids return an empty list, or an error naming them.
  - [ ] Each card has a non-empty `sourceRef`.
- **Test plan:** Engine tests for the three checks.
- **Sources:** `packages/core/src/feedback-studio/feedback-engine.ts` (read, lines 620 to 650), `apps/web/src/components/FeedbackStudio.tsx` (read).
- **Baseline:** [x] `generateFeedbackFSRSCards` in `feedback-engine.ts`.
- **Arabic and RTL:** Card text is English.

### FBS-104 CLOSED: whole-word checks and Arabic cues (Dec 5)

Rules 3, 4 and 8 of FBS-101 no longer hold as written. Every lexicon cue, risk phrase and audit check (informational words, specific references, verification prompts, direct answers) matches whole words with letter and digit lookarounds, so "since" in "wince", "line" in "deadline" and "check" in "checkout" no longer count. Text is folded with `normalizeArabic` (marks, tatweel, alef and ya forms, Arabic-Indic digits) and an Arabic cue may wear the definite article. The lexicon gained 37 Arabic cues across the four levels, and each FIT risk and audit list has Arabic phrases. FBS-103: `buildFeedbackDeck(ids)` returns `{ cards, count, unknownIds }`, so a list of only unknown ids is visibly empty; `generateFeedbackFSRSCards` keeps its signature. Not changed: the empty-audit default of 64 and the quality index of 56 (documented defaults), and the missing FSRS stability and difficulty on feedback cards. Pinned by `packages/core/tests/feedback-studio-arabic-boundaries.test.ts`. The studio UI text is still English literals; moving it into lane catalogs is not part of this change.
