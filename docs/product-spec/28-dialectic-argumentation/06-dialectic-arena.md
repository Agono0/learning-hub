# 28.06 The arena API: actions, payloads and errors

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `apps/web/src/server/handlers/dialectic/arena/route.ts`: the GET and POST branches, the discriminated-union request schema, the query schema and the error paths.

### DIA-601 One endpoint, two methods

- **Parent / sub-features:** area 28. Children DIA-602 (actions), DIA-607 (errors).
- **What it does:** The studio is served by a single route. GET reads a debate or the list. POST performs one of five actions, selected by an action field in the body.
- **Rules and edge cases:**
  - 1. The route is one path with two methods and no per-action sub-paths, so the client switches on the action value rather than on a URL.
  - 2. The action field is required and is validated against a closed set. An unknown action is a validation error, not a 404.
  - 3. Each action has its own payload shape, and the schema rejects a body that mixes fields from two actions.
  - 4. GET takes an optional id as a query parameter. A non-numeric id is a validation error rather than a not-found.
  - 5. All responses are JSON with an ok flag, and every error goes through the shared API error type so the status code and the message stay consistent with the rest of the app.
  - 6. The route is a thin adapter: every rule lives in the core module or the repository, which is why the same logic is reachable from the other host surfaces later.
- **Data:** none.
- **API and events:** `GET /api/dialectic/arena`, `POST /api/dialectic/arena`.
- **UI:** one page calling both methods.
- **Repo placement:** the arena handler.
- **Dependencies:** DIA-101.
- **Acceptance:**
  - [ ] A body with an unknown action returns a validation error.
  - [ ] A body mixing two actions' fields is rejected.
  - [ ] A non-numeric id in the query returns a validation error.
- **Test plan:** handler tests for the three rejections.
- **Sources:** repo verified at e248f30: the request and query schemas.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-602 The five actions

- **Parent / sub-features:** DIA-601.
- **What it does:** The POST body selects one of five actions: start a case, create a custom debate, evaluate a fallacy flag, submit a ruling, or ask the protege for a reaction.
- **Rules and edge cases:**
  - 1. Starting a case takes a slug only.
  - 2. Creating a debate takes a topic, two role names and a transcript.
  - 3. Evaluating a flag takes a debate id, a turn id and a fallacy value.
  - 4. Submitting a ruling takes a debate id and a verdict string.
  - 5. Asking the protege takes a slug and an explanation.
  - 6. The protege action takes a slug rather than a debate id, so it does not require a stored debate. That is the one action that works without a session.
  - 7. The verdict string has a minimum of fifteen characters and a maximum of five thousand, which is a floor against a one-word ruling.
- **Data:** none.
- **API and events:** the five action values.
- **UI:** each control calls one action.
- **Repo placement:** the discriminated-union schema.
- **Dependencies:** DIA-601.
- **Acceptance:**
  - [ ] Each action accepts exactly its own fields.
  - [ ] A fourteen-character verdict is rejected.
  - [ ] The protege action succeeds without a stored debate.
- **Test plan:** one handler test per action, plus the boundary test on the verdict length.
- **Sources:** repo verified at e248f30: the action schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** verdict text accepts Arabic; the length floor counts characters, not words.

### DIA-603 Starting a case returns the stored debate

- **Parent / sub-features:** DIA-602, DIA-104.
- **What it does:** A successful start returns 201 with the stored debate, its case metadata and the stripped transcript, so the page can render immediately without a second read.
- **Rules and edge cases:**
  - 1. The success status is 201 rather than 200, because the action creates a resource.
  - 2. The response carries the stored row, not the library case, so the timestamps and the ids are the ones that were actually written.
  - 3. The case metadata is attached in the same response, including the protege question.
  - 4. The planted fallacies are stripped before the response is built.
  - 5. An unknown slug returns 404 and creates nothing.
  - 6. The response has the same shape as a single read, which lets the page reuse one render path for a fresh start and a reopened debate.
- **Data:** one row written.
- **API and events:** the `start_case` action.
- **UI:** transitions straight into the debate view.
- **Repo placement:** the start branch.
- **Dependencies:** DIA-104.
- **Acceptance:**
  - [ ] A start returns 201 and a debate with an id.
  - [ ] The response shape matches the single-read shape.
  - [ ] The response contains no planted fallacy list.
- **Test plan:** handler tests for status, shape parity and key stripping.
- **Sources:** repo verified at e248f30: the start branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the debate view mirrors; the case text is English content.

### DIA-604 The flag action's two not-found cases

- **Parent / sub-features:** DIA-602, DIA-307.
- **What it does:** Flagging can fail in two distinct ways: the debate does not exist, or the turn id is not in that debate. Both return 404 with different messages, so a client can tell a stale link from a stale turn.
- **Rules and edge cases:**
  - 1. A missing debate returns 404 with a debate-not-found message.
  - 2. A missing turn returns 404 with a turn-not-found message that names the debate context.
  - 3. A turn id that exists in another debate is treated as missing, because the lookup is scoped to the named debate.
  - 4. A fallacy value outside the six is rejected by validation before either lookup, so it is a 400-class error rather than a 404.
  - 5. The action writes nothing in either failure case.
  - 6. The action never reveals the planted list in an error message, which would leak the answer key through the failure path.
- **Data:** none written.
- **API and events:** the `evaluate_fallacy` action.
- **UI:** the per-turn control surfaces the message beside the turn.
- **Repo placement:** the flag branch.
- **Dependencies:** DIA-307.
- **Acceptance:**
  - [ ] A missing debate returns 404 with the debate message.
  - [ ] A missing turn returns 404 with the turn message.
  - [ ] An invalid fallacy returns a validation error, not a 404.
  - [ ] No error message contains a planted fallacy.
- **Test plan:** handler tests for all four.
- **Sources:** repo verified at e248f30: the flag branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** error text is a translated string; the turn reference renders in the interface direction.

### DIA-605 Submitting a ruling scores it and may pay once

- **Parent / sub-features:** DIA-602, DIA-701.
- **What it does:** A ruling is scored by the rule-based assessor, stored with its score, and paid once if the score clears the threshold. The response returns the debate, the assessment and the amount actually awarded.
- **Rules and edge cases:**
  - 1. A missing debate returns 404 and stores nothing.
  - 2. The verdict is trimmed, must be at least fifteen characters and is capped at five thousand.
  - 3. The score comes from the assessor, which reads the case's core concepts. A custom debate scores with an empty concept list.
  - 4. The payout threshold is a score of forty out of a hundred, and the amount is the shared debate reward.
  - 5. The amount returned is what was actually awarded, which is zero on a second submission even when the score is high.
  - 6. The response carries the assessment, including missing concepts and the feedback string, so the page can explain the score without recomputing it.
- **Data:** the verdict and score columns, plus the experience row on first award.
- **API and events:** the `submit_verdict` action.
- **UI:** the ruling box, the score and the feedback.
- **Repo placement:** the verdict branch; `assessDebateVerdict`; `submitDialecticVerdict`.
- **Dependencies:** DIA-701, DIA-801.
- **Acceptance:**
  - [ ] A ruling below forty scores and pays nothing.
  - [ ] A second ruling on the same debate pays nothing and returns zero.
  - [ ] A missing debate returns 404.
- **Test plan:** handler tests for the threshold and the second submission; a database test that only one experience row exists.
- **Sources:** repo verified at e248f30: the verdict branch and the repository function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the feedback string is translated; the score uses the reader's numerals.

### DIA-606 The protege action answers from the case

- **Parent / sub-features:** DIA-602, DIA-404.
- **What it does:** An explanation is checked against the case's protege key concepts, and the response returns a reply, a coverage figure, the missing concepts and whether the explanation was understood.
- **Rules and edge cases:**
  - 1. The action takes a slug, so it resolves the case rather than a debate.
  - 2. An unknown slug returns 404.
  - 3. The explanation is trimmed, must be non-empty and is capped at five thousand characters.
  - 4. The reply is chosen by rule from the coverage result, so the same explanation always produces the same reply.
  - 5. The understood flag requires coverage of at least sixty percent with at least thirty words, which is a stated rule rather than a model judgment.
  - 6. The action writes nothing. A protege exchange is not stored.
- **Data:** none.
- **API and events:** the `protege_explain` action.
- **UI:** the protege panel with the reply and the missing concepts.
- **Repo placement:** the protege branch; `respondAsProtege`.
- **Dependencies:** DIA-404, DIA-801.
- **Acceptance:**
  - [ ] An unknown slug returns 404.
  - [ ] A short explanation that covers every concept is not marked understood, because it fails the word floor.
  - [ ] Two identical explanations return identical replies.
- **Test plan:** handler tests for the three cases.
- **Sources:** repo verified at e248f30: the protege branch and the response function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the reply is a translated string; the explanation box accepts Arabic and coverage matching is English-only today.

### DIA-607 Validation errors and not-found errors are different

- **Parent / sub-features:** DIA-601, DIA-604.
- **What it does:** A malformed request and a missing resource produce different statuses and different messages, so a client can tell a bug from a stale link.
- **Rules and edge cases:**
  - 1. A body that fails the schema is a validation error and never reaches the database.
  - 2. A well-formed body naming a resource that does not exist returns 404.
  - 3. The route raises errors through the shared API error type, so the status and the shape match every other handler in the app.
  - 4. Error responses carry a message and no partial data, so a failed action cannot be mistaken for a partial success.
  - 5. The schema validates types and bounds only. Business rules such as the payout threshold are applied after validation and are not reported as validation errors.
  - 6. A database failure surfaces as a server error rather than a 404, which keeps a real fault distinguishable from a missing row.
- **Data:** none.
- **API and events:** all actions.
- **UI:** the page shows the message beside the control that failed.
- **Repo placement:** the shared API error helper and the route's use of it.
- **Dependencies:** DIA-601.
- **Acceptance:**
  - [ ] A schema failure returns a validation status and writes nothing.
  - [ ] A missing row returns 404.
  - [ ] No error response carries partial data.
- **Test plan:** handler tests for each class; a test that a schema failure leaves the table untouched.
- **Sources:** repo verified at e248f30: the error helper usage.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** messages are translated strings.

### DIA-608 What the arena API does not offer

- **Parent / sub-features:** DIA-601, DIA-107.
- **What it does:** The API has no update, no delete, no pagination, no export and no share endpoint for a debate. Naming the absences keeps a client from building against a route that does not exist.
- **Rules and edge cases:**
  - 1. There is no update route. A stored transcript, topic or role cannot be changed through the API.
  - 2. There is no delete route. A debate row cannot be removed by a user action.
  - 3. The list has no cursor or page parameter, and the limit is fixed server-side.
  - 4. There is no export or share route. A debate is not shareable and has no public link.
  - 5. There is no route that returns the full twelve-fallacy catalogue, so the advanced six are not reachable from the arena API.
  - 6. A client that needs any of these must treat it as unbuilt rather than as an undocumented variation of an existing route.
- **Data:** none.
- **API and events:** the absence list.
- **UI:** no controls for the absent actions.
- **Repo placement:** the handler's exported methods, which are GET and POST only.
- **Dependencies:** DIA-601.
- **Acceptance:**
  - [ ] The route exports only GET and POST.
  - [ ] A PUT or DELETE to the path is not handled.
  - [ ] The list rejects a limit parameter rather than honouring it.
- **Test plan:** route tests asserting the method set and the ignored parameter.
- **Sources:** repo verified at e248f30: the handler exports.
- **Baseline:** `[ ]` none of these exist.
- **Arabic and RTL:** no direction-specific behaviour.
