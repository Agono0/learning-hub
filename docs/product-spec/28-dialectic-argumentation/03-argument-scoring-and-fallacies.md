# 28.03 Argument scoring and the fallacy taxonomy

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/dialectic/toulmin-engine.ts` (`expandedFallacySchema`, `detectArgumentFallacies`, `FallacyDefinition`), `packages/core/src/dialectic/content.ts` (`COMPREHENSIVE_FALLACY_CATALOG`), `packages/core/src/dialectic/index.ts` (`logicalFallacySchema`, `FALLACY_DEFINITIONS`, `evaluateFallacyFlag`) and the arena handler's flag action.

### DIA-301 The twelve-fallacy catalogue and its fields

- **Parent / sub-features:** area 28. Children DIA-302 (the twelve), DIA-305 (remedies).
- **What it does:** The studio carries one catalogue of twelve fallacies. Each entry has a stable key, a label, an optional Latin name, a description, the cognitive trap it exploits, the keywords that tend to mark it, a pedagogical remedy, a worked example and a counter-framing of that example.
- **Rules and edge cases:**
  - 1. The catalogue is keyed by the fallacy enumeration, so the catalogue and the enumeration cannot drift apart without a type error.
  - 2. Every entry carries all seven required fields. The Latin name is the only optional one.
  - 3. The key is the identity used everywhere else: in a stored transcript, in a flag, and in the catalogue lookup. A key is never renamed, because stored transcripts reference it.
  - 4. The example and the counter-framing are a pair. The example shows the fallacy, and the counter-framing shows the same claim argued without it.
  - 5. The cognitive trap is the reason the fallacy is persuasive, not a restatement of the fallacy. It is what makes the entry teachable rather than a definition list.
  - 6. The catalogue lives in a content module separate from the engine, so a wording change does not touch algorithm code and an algorithm change does not touch wording.
  - 7. The engine re-exports the catalogue, so every existing import path keeps working after the split.
- **Data:** no table. The catalogue is a constant in the core package.
- **API and events:** the arena returns a smaller label catalogue, not this one; see DIA-309.
- **UI:** none today renders the full catalogue.
- **Repo placement:** `packages/core/src/dialectic/content.ts` (`COMPREHENSIVE_FALLACY_CATALOG`, exists), re-exported through `toulmin-engine.ts`.
- **Dependencies:** none.
- **Acceptance:**
  - [ ] The catalogue has exactly one entry per enumeration value.
  - [ ] Every entry has a label, a description, a trap, keywords, a remedy, an example and a counter-framing.
  - [ ] Renaming a key breaks the build rather than silently orphaning a transcript.
- **Test plan:** a test that iterates the enumeration and asserts every field is present and non-empty.
- **Sources:** repo verified at e248f30: the catalogue and its interface.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the catalogue text is English content; a translated surface would need its own strings, and no translation of the catalogue exists in the repo.

### DIA-302 The six original and six advanced fallacies

- **Parent / sub-features:** DIA-301.
- **What it does:** The twelve are split into two groups of six. The first group is the common set a beginner meets: straw man, ad hominem, false dichotomy, circular reasoning, appeal to authority and slippery slope. The second group adds six that need a little more reading: post hoc, equivocation, red herring, tu quoque, no true Scotsman and hasty generalisation.
- **Rules and edge cases:**
  - 1. The split is documented in the enumeration as a comment, not as a field, so nothing in the data records which group a fallacy belongs to.
  - 2. The arena's own enumeration covers only the first six. The second six are reachable through detection and the full catalogue but cannot be flagged in a debate.
  - 3. Each of the second six carries a one-line definition in the enumeration itself, which is where a reader learns what post hoc or tu quoque mean in this product's terms.
  - 4. A fallacy key is lower snake case and stays ASCII, so it survives storage in a JSON transcript without escaping.
  - 5. Adding a thirteenth fallacy means changing the enumeration and the catalogue together. A catalogue entry without an enumeration value cannot exist.
- **Data:** none.
- **API and events:** the detection function covers all twelve; the flag action covers six.
- **UI:** the flag control lists six; the detection surface, when built, would list twelve.
- **Repo placement:** `expandedFallacySchema` and `logicalFallacySchema`.
- **Dependencies:** DIA-301.
- **Acceptance:**
  - [ ] The expanded enumeration has twelve values.
  - [ ] The arena enumeration has six values, all of them a subset of the twelve.
  - [ ] Flagging one of the second six is rejected by the arena schema.
- **Test plan:** enumeration count tests; a request test that a seventh-value flag returns a validation error.
- **Sources:** repo verified at e248f30: both enumerations.
- **Baseline:** `[x]` both enumerations exist; the gap between them is by design.
- **Arabic and RTL:** labels are English; keys are ASCII and stay left-to-right in any interface.

### DIA-303 Detection keywords produce a quoted snippet

- **Parent / sub-features:** DIA-301, DIA-304.
- **What it does:** The detector scans argument text for each fallacy's keywords. When a keyword is found it returns the fallacy, a short quoted snippet around the match, a confidence, the description and the remedy.
- **Rules and edge cases:**
  - 1. Matching is case-insensitive substring matching on the raw text. There is no tokenisation, no stemming and no word-boundary check, so a keyword inside a longer word still matches.
  - 2. The snippet takes up to fifteen characters before the match and up to thirty after, trimmed, and wraps them in ellipses. It is a reading aid, not a grammatical quotation.
  - 3. A snippet near the start or the end of the text is clipped to the text, so it never reads past either edge.
  - 4. The confidence is a fixed 0.85 for every match. It is not computed from the number of keywords, the position or the text.
  - 5. The explanation is the fallacy label followed by its description, so the caller does not need the catalogue to render a result.
  - 6. The remedy travels with each match, which is what makes a detection a teaching moment rather than a flag.
  - 7. An empty text returns an empty list rather than an error.
- **Data:** derived.
- **API and events:** none wired to a route today.
- **UI:** none.
- **Repo placement:** `detectArgumentFallacies`.
- **Dependencies:** DIA-301.
- **Acceptance:**
  - [ ] A keyword inside a longer word still matches.
  - [ ] A match at the first character returns a snippet that does not start before the text.
  - [ ] Every returned match carries a remedy and a confidence of 0.85.
- **Test plan:** unit tests for the three edge cases and one multi-fallacy text.
- **Sources:** repo verified at e248f30: the detector loop.
- **Baseline:** `[x]` implemented; not exposed on any surface.
- **Arabic and RTL:** keywords are English, so Arabic argument text produces no matches today. That is a real limit of the detector, not a direction issue.

### DIA-304 Detection is a heuristic, one match per fallacy

- **Parent / sub-features:** DIA-303.
- **What it does:** The detector reports at most one match per fallacy type, using the first keyword that matches, and stops looking at the remaining keywords for that fallacy.
- **Rules and edge cases:**
  - 1. The loop breaks after the first matching keyword for a fallacy, so a text containing three ad hominem markers still yields one ad hominem match.
  - 2. The order of keywords inside a definition decides which snippet is quoted, because the first match wins.
  - 3. A text can match several different fallacies, and each contributes one match.
  - 4. Because matching is literal, a keyword that is a common phrase produces false positives in ordinary prose. The fixed 0.85 confidence overstates the detector's reliability.
  - 5. The detector never claims certainty and never modifies a stored score. It is an advisory signal, in the same spirit as the league plausibility flag in area 21.
  - 6. The detector is not used by the arena's grading path. Arena grading uses planted fallacies, which are exact, so a heuristic cannot affect a learner's result.
- **Data:** derived.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `detectArgumentFallacies`.
- **Dependencies:** DIA-303.
- **Acceptance:**
  - [ ] A text with two ad hominem markers returns one match.
  - [ ] A text matching two different fallacies returns two matches.
  - [ ] No detection path writes a score.
- **Test plan:** unit tests for the two-match cases; a test asserting the detector has no write path.
- **Sources:** repo verified at e248f30: the break statement and the result shape.
- **Baseline:** `[x]` implemented; the fixed confidence is a known weakness.
- **Arabic and RTL:** as DIA-303.

### DIA-305 Remedy and counter-framing are content, not logic

- **Parent / sub-features:** DIA-301, DIA-304.
- **What it does:** For every fallacy the catalogue supplies a remedy that says what to do instead, and a counter-framing that restates the worked example without the fallacy. Both are content, so they can be improved without touching the engine.
- **Rules and edge cases:**
  - 1. The remedy is an instruction to the learner, phrased as an action: steel-man the opponent, decouple message from messenger.
  - 2. The counter-framing is a rewrite of the same example, not a new example, so the pair reads as before and after.
  - 3. Neither field is used by detection or grading. They are shown, not computed.
  - 4. A remedy is not a translation of the description. It answers a different question: what should the writer do.
  - 5. Because both live in the content module, a wording change is a content change with no algorithm risk, and the engine's own tests do not need to change.
  - 6. The catalogue's cognitive-trap line is the third teaching field, and it explains why the fallacy works rather than how to avoid it.
- **Data:** none.
- **API and events:** none.
- **UI:** none today.
- **Repo placement:** `content.ts` fields `pedagogicalRemedy`, `counterFraming`, `cognitiveTrap`.
- **Dependencies:** DIA-301.
- **Acceptance:**
  - [ ] Every fallacy has a non-empty remedy, counter-framing and trap line.
  - [ ] Changing a remedy changes no test outside the content module.
  - [ ] No grading path reads the remedy.
- **Test plan:** a content completeness test; a search test that the engine does not reference the remedy in scoring.
- **Sources:** repo verified at e248f30: the catalogue fields and the engine's use of them.
- **Baseline:** `[x]` content exists; no surface shows it yet.
- **Arabic and RTL:** the fields are English strings; translation is a separate content task.

### DIA-306 The arena grades six fallacies with labels only

- **Parent / sub-features:** DIA-302.
- **What it does:** The debate arena uses its own smaller catalogue of six fallacies, each with a label and a one-sentence description, and that is what the flag control offers and what the response carries.
- **Rules and edge cases:**
  - 1. The arena catalogue has exactly the six original fallacies, each with a label and a description and nothing else. It carries no keywords, no remedy and no example.
  - 2. The labels are display strings and the keys are the values the request must send.
  - 3. The catalogue is returned with both the list and the single-debate response, so the control never hard-codes the options.
  - 4. The two catalogues are separate constants with overlapping keys. A change to one does not change the other, which is a duplication risk worth naming.
  - 5. A request that sends one of the second six is rejected by validation before any lookup, so the error is a schema error rather than a 404.
- **Data:** none.
- **API and events:** the catalogue appears in both GET responses.
- **UI:** the flag control, built from the response catalogue.
- **Repo placement:** `FALLACY_DEFINITIONS` and `logicalFallacySchema`.
- **Dependencies:** DIA-302.
- **Acceptance:**
  - [ ] The response carries six entries with a label and a description.
  - [ ] A flag request with a value outside the six is rejected by validation.
  - [ ] The flag control renders from the response, not from a hard-coded list.
- **Test plan:** handler tests for the catalogue shape and the rejected value.
- **Sources:** repo verified at e248f30: `FALLACY_DEFINITIONS` and the request schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are English strings; the control renders in the interface direction.

### DIA-307 Grading a flag against the planted key

- **Parent / sub-features:** DIA-306. Children DIA-308 (retries).
- **What it does:** When a learner flags a fallacy on a turn, the server looks up the fallacies planted in that turn and answers correct or not, with an explanation drawn from the arena catalogue. The answer key stays on the server.
- **Rules and edge cases:**
  - 1. The key is read from the stored transcript for the named turn. The client never sends its own key and cannot influence grading.
  - 2. A missing debate returns 404, and a turn id that is not in the debate returns 404 with a distinct message.
  - 3. A flag is correct when the chosen fallacy is in that turn's planted list. A turn with no planted fallacies therefore makes every flag incorrect.
  - 4. A correct flag returns the label and description as its explanation; an incorrect one returns the same description framed as a prompt to re-read the premises.
  - 5. Grading is per turn, so the same fallacy can be flagged correctly on one turn and incorrectly on another.
  - 6. The stored planted list is stripped from every payload, which is what keeps the key secret; the grading action is the only path that reads it.
  - 7. Grading does not record which turns were flagged, so a later reader cannot tell which turns the learner attempted.
- **Data:** the transcript JSON column; no flag table.
- **API and events:** `POST /api/dialectic/arena` with action `evaluate_fallacy`, carrying the debate id, the turn id and the chosen fallacy.
- **UI:** the per-turn flag control and its result message.
- **Repo placement:** the `evaluate_fallacy` branch, `plantedFallaciesForTurn`, `evaluateFallacyFlag`.
- **Dependencies:** DIA-306, DIA-401.
- **Acceptance:**
  - [ ] A flag matching a planted fallacy returns correct.
  - [ ] A flag on a turn with no planted fallacy returns incorrect.
  - [ ] A turn id from another debate returns 404.
  - [ ] No response contains the planted list.
- **Test plan:** handler tests for all four; a payload assertion on the key.
- **Sources:** repo verified at e248f30: the flag branch and the grading function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** explanations are English strings; the result message renders in the interface direction.

### DIA-308 Flags are free to retry and pay no XP

- **Parent / sub-features:** DIA-307.
- **What it does:** Flagging is practice. A learner can retry any turn as often as they like, and a flag pays no experience. Only the closing ruling can pay, and only once.
- **Rules and edge cases:**
  - 1. The flag action writes nothing, so a retry is not distinguishable from a first attempt.
  - 2. The grading function's result carries an experience field of 35 for a correct flag and 5 for an incorrect one, and the route ignores it. The field is dead weight in the current design and must not be surfaced as a payout.
  - 3. The route's own comment states the rule: flags are free to retry, so they earn nothing.
  - 4. Because retries are free, a learner can enumerate the six options on a turn until one is accepted. That is acceptable for practice and would not be acceptable for an assessment, which is why flags never feed a score or a credential.
  - 5. No event is emitted for a flag, so nothing downstream can count attempts.
  - 6. If flags ever need to pay, the payout must come through the canonical experience path, not through the grading function's field.
- **Data:** none written.
- **API and events:** the flag action returns no payout field.
- **UI:** the result message, with no reward shown.
- **Repo placement:** the flag branch's comment; `evaluateFallacyFlag`'s `awardedXp` field.
- **Dependencies:** DIA-307.
- **Acceptance:**
  - [ ] Two identical flag requests produce identical responses and write nothing.
  - [ ] The flag response carries no experience field.
  - [ ] No experience row is created by a flag.
- **Test plan:** handler test for idempotence; a database test that the experience table is unchanged after flags.
- **Sources:** repo verified at e248f30: the route comment and the unused field.
- **Baseline:** `[~]` the rule holds in the route; the grading function still returns an unused payout field.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-309 The catalogue travels with the payload

- **Parent / sub-features:** DIA-306.
- **What it does:** Both the list response and the single-debate response include the six-entry fallacy catalogue, so the page can render the control and its tooltips from one request.
- **Rules and edge cases:**
  - 1. The catalogue is included on both GET shapes, so a page that deep-links to one debate does not need the list request.
  - 2. The catalogue is static content and is repeated in every response rather than cached separately. It is small enough that this is a deliberate simplicity trade.
  - 3. The catalogue carries no keywords, so the client cannot run its own detection from the payload.
  - 4. The payload does not include the full twelve-fallacy catalogue, so a surface that wants the advanced six needs another source.
  - 5. Because the catalogue is server-supplied, adding a seventh gradable fallacy would reach the interface without a page change.
- **Data:** none.
- **API and events:** both GET responses.
- **UI:** the flag control and its descriptions.
- **Repo placement:** the GET branches.
- **Dependencies:** DIA-306.
- **Acceptance:**
  - [ ] Both GET shapes include the catalogue.
  - [ ] The catalogue in the payload has no keyword field.
  - [ ] The page renders the control without a hard-coded list.
- **Test plan:** response-shape tests for both shapes.
- **Sources:** repo verified at e248f30: the two GET branches.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels are English; a translated surface needs its own strings.
