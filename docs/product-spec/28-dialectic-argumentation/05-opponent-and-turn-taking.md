# 28.05 Speakers, turn order and the shape of a session

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/dialectic/index.ts` (`debateTurnSchema`, `debateCaseTranscript`), `packages/db/src/repos/dialectic.ts` (`appendDialecticTurn`) and the arena handler's `create_debate` branch.

### DIA-501 Three speaker values, one of which never speaks

- **Parent / sub-features:** area 28. Children DIA-502 (order), DIA-503 (no live opponent).
- **What it does:** A turn names its speaker as the thesis agent, the antithesis agent or the human judge. The two agent values are the debate. The judge value exists in the schema and is not produced by any shipped case.
- **Rules and edge cases:**
  - 1. The speaker is one of exactly three values and nothing else validates.
  - 2. The speaker name is a separate display string, so a case can name the same role differently without changing the role value.
  - 3. Shipped cases use only the two agent values. No library case contains a judge turn.
  - 4. The judge value is therefore available to a custom transcript and unused in practice, which means a surface that styles judge turns has nothing to style today.
  - 5. A turn's speaker does not decide where the turn appears. Order is array order, which is DIA-502.
  - 6. The speaker value is never rewritten. A stored transcript keeps whatever the case or the caller supplied.
- **Data:** the speaker field inside each stored turn.
- **API and events:** the speaker travels inside the debate payload.
- **UI:** turn styling by speaker, with two styles in use.
- **Repo placement:** `debateTurnSchema`.
- **Dependencies:** DIA-102.
- **Acceptance:**
  - [ ] A fourth speaker value is rejected.
  - [ ] A custom transcript with a judge turn stores and reads back.
  - [ ] No shipped case contains a judge turn.
- **Test plan:** schema test for the enumeration; a library test asserting only two speaker values appear.
- **Sources:** repo verified at e248f30: the speaker enumeration and the two cases.
- **Baseline:** `[x]` schema enforced; the judge value is unused.
- **Arabic and RTL:** speaker names are display strings and render in the interface direction.

### DIA-502 Speaking order comes from the case, not from time

- **Parent / sub-features:** DIA-501.
- **What it does:** The order of turns is the order of the array. Every turn of a case is stamped with one timestamp at start, so time cannot be used to sort and nothing depends on clock precision.
- **Rules and edge cases:**
  - 1. All turns created from a case share one timestamp, taken once at start.
  - 2. Rendering must use array order. Sorting by timestamp would be stable but meaningless, and any later edit to a timestamp would reorder the debate.
  - 3. An appended turn carries its own timestamp and sits last regardless of that value.
  - 4. A custom transcript keeps the caller's order exactly, including an order that alternates oddly between speakers.
  - 5. Nothing validates that speakers alternate. A transcript of two thesis turns in a row is valid.
  - 6. Because order is data, a future feature that replays a debate must replay the array, not a sorted view.
- **Data:** array order in the transcript column; the timestamp field inside each turn.
- **API and events:** none beyond the payload.
- **UI:** the turn list renders in array order.
- **Repo placement:** `debateCaseTranscript`, which stamps one time for all turns.
- **Dependencies:** DIA-102, DIA-501.
- **Acceptance:**
  - [ ] Every turn from one case start shares the same timestamp.
  - [ ] A transcript with two consecutive thesis turns is accepted.
  - [ ] The rendered order matches the stored order.
- **Test plan:** a start test asserting one distinct timestamp; a rendering test with a deliberately odd order.
- **Sources:** repo verified at e248f30: `debateCaseTranscript`.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the list mirrors; the order is unaffected by direction.

### DIA-503 A debate is not live

- **Parent / sub-features:** DIA-501. Children DIA-509 (manual mode).
- **What it does:** Both sides of the debate already exist when the session starts. There is no opponent that answers in real time, no waiting state and no second participant.
- **Rules and edge cases:**
  - 1. Starting a case writes the full transcript at once. The learner's input never extends it through the interface.
  - 2. There is no streaming path, no server-sent events and no polling for an opponent.
  - 3. There is no waiting state, because there is nothing to wait for.
  - 4. The learner's contribution is a flag per turn and a closing ruling, not a turn of their own.
  - 5. Because nothing is live, a session can be closed and reopened with no state loss beyond the flags, which are not stored anyway.
  - 6. A generated or imported debate arrives through the custom path as a complete transcript, which keeps the same shape.
- **Data:** none.
- **API and events:** the five POST actions, none of which streams.
- **UI:** a single static transcript with controls, no live indicator.
- **Repo placement:** the handler's action set; the absence of streaming.
- **Dependencies:** DIA-105, DIA-501.
- **Acceptance:**
  - [ ] Starting a case writes every turn in one write.
  - [ ] No endpoint streams a turn.
  - [ ] Reopening a stored debate loses no turns.
- **Test plan:** a start test that counts writes; a route test asserting no event-stream content type.
- **Sources:** repo verified at e248f30: the handler.
- **Baseline:** `[x]` holds; there is no live mode to remove.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-504 Appending is repository-only

- **Parent / sub-features:** DIA-503, DIA-106.
- **What it does:** A repository function can append a turn to a stored debate, but no route calls it. The capability exists for import and future use and is not reachable from the interface.
- **Rules and edge cases:**
  - 1. The append reads the current transcript, adds the turn and writes the array back.
  - 2. It returns nothing when the debate does not exist and writes nothing in that case.
  - 3. It does not validate the new turn against the schema, so a caller can store a malformed turn through this path.
  - 4. It does not check that the new turn id is unique, which the custom-transcript path does.
  - 5. Because it is unwired, the two gaps above are latent rather than reachable. Wiring it needs both checks first.
  - 6. The append is not transactional across concurrent callers, so two appends can lose one turn.
- **Data:** the transcript column.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `appendDialecticTurn`.
- **Dependencies:** DIA-106.
- **Acceptance:**
  - [ ] No route imports the append function.
  - [ ] Appending to a missing debate writes nothing.
  - [ ] A malformed turn is accepted by the append path today, and a test records that gap.
- **Test plan:** a repository test for each rule, including the two documented gaps.
- **Sources:** repo verified at e248f30: `appendDialecticTurn` and the handler's imports.
- **Baseline:** `[~]` exists, unwired, with two documented gaps.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-505 The transcript length cap

- **Parent / sub-features:** DIA-105.
- **What it does:** A custom transcript is capped at one hundred turns. A longer one is rejected rather than truncated, so a caller always knows whether the whole debate was stored.
- **Rules and edge cases:**
  - 1. The cap is a hundred turns and is enforced by the request schema before any database work.
  - 2. Rejection is total: no partial transcript is stored.
  - 3. The cap does not apply to the library path, whose cases are two turns each and are bounded by content review.
  - 4. The cap does not limit the length of a single turn, which is bounded only by being non-empty.
  - 5. A hundred-turn debate is far beyond any shipped case, so the cap is a safety bound rather than a product limit.
  - 6. Because the append path bypasses the schema, it can push a stored debate past the cap. That is another reason to add validation before wiring it.
- **Data:** none.
- **API and events:** the `create_debate` action.
- **UI:** not exposed.
- **Repo placement:** the request schema's array bound.
- **Dependencies:** DIA-105.
- **Acceptance:**
  - [ ] A hundred-turn transcript is accepted.
  - [ ] A hundred and one turns is rejected and stores nothing.
  - [ ] A single very long turn is accepted.
- **Test plan:** boundary tests at the cap; a test with a long single turn.
- **Sources:** repo verified at e248f30: the request schema.
- **Baseline:** `[x]` enforced on the custom path.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-506 Turn text is required and trimmed where it is a field

- **Parent / sub-features:** DIA-102, DIA-105.
- **What it does:** Turn text must be non-empty. On the request path, the surrounding text fields are trimmed before validation, and on the stored schema the text is only required to be non-empty.
- **Rules and edge cases:**
  - 1. An empty argument text is rejected by the turn schema.
  - 2. The request path trims the topic and the role names, so leading and trailing spaces do not survive.
  - 3. Turn argument text is not trimmed by the schema, so a turn of spaces only is accepted if it is non-empty after the schema's own check. That is a real gap on the custom path.
  - 4. There is no maximum length on a turn's text in the schema. The request-level caps apply to the topic, the roles and the ruling, not to turns.
  - 5. Because there is no turn length cap, a very large custom transcript is bounded by the turn count only.
  - 6. The stored text is what the interface renders, so trimming decisions are visible to the reader.
- **Data:** none.
- **API and events:** the custom path.
- **UI:** renders the stored text as-is.
- **Repo placement:** `debateTurnSchema`, the request schema.
- **Dependencies:** DIA-102, DIA-105.
- **Acceptance:**
  - [ ] An empty turn is rejected.
  - [ ] A topic with surrounding spaces is stored trimmed.
  - [ ] A whitespace-only turn is accepted today, and a test records the gap.
- **Test plan:** schema and request tests for each rule.
- **Sources:** repo verified at e248f30: both schemas.
- **Baseline:** `[~]` the trim gap on turn text is open.
- **Arabic and RTL:** Arabic text is stored as written; trimming does not affect direction.

### DIA-507 What a turn's timestamp means

- **Parent / sub-features:** DIA-502.
- **What it does:** A turn carries an ISO timestamp. It records when the transcript was created, not when a person spoke, and it is never updated.
- **Rules and edge cases:**
  - 1. The timestamp is written at case start, the same value for every turn in that case.
  - 2. It is an ISO string in the same format as the debate's creation time.
  - 3. It is not used for ordering, for scoring or for any check.
  - 4. It is displayed only if a surface chooses to show it, and showing per-turn times would mislead a reader into thinking the turns were spoken at those times.
  - 5. A custom transcript must supply timestamps, because the turn schema requires the field, so a caller can supply misleading times and nothing validates them.
  - 6. The debate's own creation time is the trustworthy record of when the session began.
- **Data:** the timestamp field inside each turn.
- **API and events:** none.
- **UI:** the turn list does not show per-turn times today.
- **Repo placement:** `debateTurnSchema`, `debateCaseTranscript`.
- **Dependencies:** DIA-502.
- **Acceptance:**
  - [ ] Every case-started turn carries the same timestamp.
  - [ ] Changing a turn timestamp changes no ordering or score.
  - [ ] A custom transcript without a timestamp is rejected.
- **Test plan:** a start test on timestamp equality; a schema test for the required field.
- **Sources:** repo verified at e248f30: the turn schema and the transcript builder.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** a displayed time uses the reader's format and zone.

### DIA-508 No timeouts, no abandonment, no resume marker

- **Parent / sub-features:** DIA-503.
- **What it does:** A session has no clock. Nothing expires, nothing is marked abandoned, and nothing records how far the learner got.
- **Rules and edge cases:**
  - 1. There is no expiry column and no job that closes a debate.
  - 2. There is no abandoned state, because a debate with no ruling is simply a debate with no ruling.
  - 3. There is no resume marker. Reopening a debate shows every turn from the start.
  - 4. Because flags are not stored, a learner who leaves and returns cannot see which turns they had already flagged.
  - 5. A debate started from a case is cheap to restart, which is the practical mitigation for the missing resume state.
  - 6. A retention or cleanup job would be a new decision. Nothing in the current schema supports one.
- **Data:** no relevant columns.
- **API and events:** none.
- **UI:** no resume prompt and no expiry message.
- **Repo placement:** the table definition and the absence of a job.
- **Dependencies:** DIA-109.
- **Acceptance:**
  - [ ] A debate created long ago is still readable with no state change.
  - [ ] No flag attempt is recorded.
  - [ ] No job closes a debate.
- **Test plan:** a read test with an old creation time; a search test that no job references the table.
- **Sources:** repo verified at e248f30: the table columns.
- **Baseline:** `[ ]` none of these states exist, by design.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-509 Manual mode is the default, not a fallback

- **Parent / sub-features:** DIA-503, DIA-408.
- **What it does:** The studio is designed to run with the AI provider set to none. The transcript is fixed, the grading is exact and the protege feedback is rule-based, so nothing degrades when no model is configured.
- **Rules and edge cases:**
  - 1. The handler's header states manual mode as the design, not as a degraded path.
  - 2. Every graded action resolves from stored content, so a missing provider changes nothing.
  - 3. A model-backed mode would add content, not grading. The planted key stays the authority.
  - 4. Because there is no provider call, there is no per-session cost and no rate limit on the studio.
  - 5. The honest limit is content volume: two cases is what manual authoring has produced, and a model could produce more cases but not better grading.
  - 6. A future generated case would need its fallacies planted by a human reviewer, or the exactness claim fails.
- **Data:** none.
- **API and events:** all actions.
- **UI:** no provider indicator needed.
- **Repo placement:** the handler comment.
- **Dependencies:** DIA-408.
- **Acceptance:**
  - [ ] A session completes with no provider configured.
  - [ ] No action in the studio calls a provider.
  - [ ] The grading result is identical with and without a provider configured.
- **Test plan:** an integration test with the provider disabled; a comparison test across two configurations.
- **Sources:** repo verified at e248f30: the handler comment and its imports.
- **Baseline:** `[x]` holds.
- **Arabic and RTL:** no direction-specific behaviour.
