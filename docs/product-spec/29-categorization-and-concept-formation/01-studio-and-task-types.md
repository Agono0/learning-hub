# 29.01 Studio surfaces and task types

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `apps/web/app/categorization/page.tsx`, `apps/web/app/prototype-exemplar/page.tsx`, `apps/web/src/components/PrototypeExemplarStudio.tsx`, `apps/web/src/server/handlers/prototype-exemplar/route.ts` and `docs/prototype-exemplar.md`. The module tree `packages/core/src/categorization/` is named where an entry rests on it.

### CAT-101 One studio, two pages

- **Parent / sub-features:** area 29. Children CAT-102 (sets), CAT-107 (actions).
- **What it does:** The studio is a single component rendered by two routes: `/categorization` and `/prototype-exemplar`. Both show the same page header and the same studio; they differ only in the subtitle line.
- **Rules and edge cases:**
  - 1. Both pages import the same studio component, so a behaviour change lands on both at once. There is no per-page configuration.
  - 2. The `/categorization` subtitle names Rosch, Nosofsky, Ashby's COVIS and the models fit to the learner's responses. The `/prototype-exemplar` subtitle names Rosch and Nosofsky only, so the older page does not advertise the dual-system work.
  - 3. `/categorization` wraps the studio in a scroll-reveal container and a second reveal node for the workbench; `/prototype-exemplar` uses only the container. The comment in the source states one animation owner per element, which is why the two pages differ.
  - 4. Both pages are client components. The data comes from the studio's own requests, not from server-side props.
  - 5. Two routes for one studio means a link to either page is valid, and neither is a redirect of the other.
  - 6. Nothing in either page restricts the studio by account or by history.
- **Data:** none.
- **API and events:** the studio issues `GET /api/prototype-exemplar`.
- **UI:** page header plus the studio workbench.
- **Repo placement:** the two page files.
- **Dependencies:** CAT-107.
- **Acceptance:**
  - [ ] Both routes render the same studio component.
  - [ ] Neither page is a redirect.
  - [ ] The two subtitles differ.
- **Test plan:** route tests asserting the shared component and the differing subtitle text.
- **Sources:** repo verified at e248f30: both page files.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the pages inherit the app shell's direction; no page-level direction logic.

### CAT-102 Five canonical category sets, in teaching order

- **Parent / sub-features:** CAT-101.
- **What it does:** The studio serves five canonical sets, and their list order is the pedagogical sequence: natural typicality, then artificial distortions, then the five-four structure, then attention probes, then rule boundaries.
- **Rules and edge cases:**
  - 1. The five ids are `proto-bird-typicality`, `proto-distortion-abstraction`, `proto-54-structure`, `proto-attention-probe` and `proto-rule-boundary`.
  - 2. The order is defined by one exported array, and the study planner reads that same array as its canonical order. Changing the array changes both the picker order and the frontier sequence.
  - 3. The set list is content, held in a content module rather than in the engine, so engine changes do not touch the corpus.
  - 4. The picker starts on the first set in the array.
  - 5. There is no route that adds, edits or removes a set. The list is fixed at build time.
  - 6. A set id that is not in the list falls back to the first set rather than erroring, which is why an unknown id never produces an empty studio.
- **Data:** the set array in the content module.
- **API and events:** `GET` returns `scenarios`.
- **UI:** the set picker.
- **Repo placement:** `packages/core/src/prototype-exemplar/content.ts`.
- **Dependencies:** CAT-901.
- **Acceptance:**
  - [ ] The served list has five sets in the stated order.
  - [ ] The planner's canonical order equals the served list order.
  - [ ] An unknown set id resolves to the first set.
- **Test plan:** unit tests on the array and on the lookup fallback.
- **Sources:** repo verified at e248f30: the content module and the lookup.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** set titles and item labels are English content.

### CAT-103 Four structure kinds decide how a set is scored

- **Parent / sub-features:** CAT-102, CAT-501.
- **What it does:** Every set declares one of four structure kinds, and that declaration picks the distance metric and whether an explicit rule is fitted.
- **Rules and edge cases:**
  - 1. `natural_typicality` covers Rosch-style categories with typicality norms and binary attributes.
  - 2. `artificial_dimensional` covers multidimensional sets studied from distortions.
  - 3. `binary_structure` covers the Medin and Schaffer five-four tradition.
  - 4. `rule_boundary` covers linear decision-bound problems with a stated rule.
  - 5. Binary kinds use the city-block metric and continuous kinds use the euclidean metric, because separable and integral dimensions behave differently.
  - 6. Only a set that declares a decision rule gets a rule fit and a rule probability per item.
- **Data:** the structure kind field per set.
- **API and events:** read with the set.
- **UI:** the framing text changes with the set.
- **Repo placement:** the structure kind enum and the canonical parameter function.
- **Dependencies:** CAT-601.
- **Acceptance:**
  - [ ] Each of the five canonical sets declares a structure kind from the enum.
  - [ ] A binary kind scores with the city-block metric.
  - [ ] A set without a decision rule returns no rule fit.
- **Test plan:** parameter tests per structure kind.
- **Sources:** repo verified at e248f30: the enum and the canonical parameter function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-104 The study phase shows labelled exemplars

- **Parent / sub-features:** CAT-101, CAT-105.
- **What it does:** The first phase presents the set's study items with their category labels and the set's framing text, before any rating or classification is asked for.
- **Rules and edge cases:**
  - 1. The panel title names the set, and the items appear with their labels and features.
  - 2. The framing text is written per set and states the phenomenon the learner should notice, such as the bat that flies but is not a bird.
  - 3. The study phase asks for no input. It is reading time, not a scored trial.
  - 4. Study items and test items are separate lists, so a study item is never silently reused as a test trial.
  - 5. Some sets include an item in both lists with an "(old)" label in the test list, which is how a repeated trial is distinguished from a transfer trial.
  - 6. The phase order is fixed in the interface: study, then ratings, then classification, then the three derived panels.
- **Data:** study items and framing text.
- **API and events:** read with the set.
- **UI:** the study panel.
- **Repo placement:** the studio component and the content module.
- **Dependencies:** CAT-102.
- **Acceptance:**
  - [ ] The study phase renders every study item with its label.
  - [ ] The study phase collects no rating or classification.
  - [ ] Old test items are labelled as old.
- **Test plan:** component tests on the study panel.
- **Sources:** repo verified at e248f30: the studio's study panel and the content module.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** labels render in the interface direction.

### CAT-105 The test phase asks two different questions per item

- **Parent / sub-features:** CAT-104, CAT-201, CAT-301.
- **What it does:** The test phase collects two kinds of answer: a typicality rating on the seven-point scale, and a category choice for each item.
- **Rules and edge cases:**
  - 1. Ratings and classifications are held as two separate maps keyed by stimulus id, so an item can be rated without being classified and the reverse.
  - 2. The rating control is a seven-button group, and each button carries a title naming the scale position.
  - 3. Each rating and classification control carries an accessible label naming the item, so a screen-reader user hears which item the control belongs to.
  - 4. Neither question is required. Submitting with nothing answered is allowed and produces an evaluation with a stated reason for each missing metric.
  - 5. The two maps are sent as one submission with the set id.
  - 6. A rating outside one to seven and a category outside the two labels are rejected at the schema boundary before the engine sees them.
- **Data:** the submission's two maps.
- **API and events:** the `evaluate` action.
- **UI:** the ratings panel and the classification panel.
- **Repo placement:** the studio component and the submission schema.
- **Dependencies:** CAT-201.
- **Acceptance:**
  - [ ] Rating an item without classifying it is accepted.
  - [ ] A rating of eight is rejected.
  - [ ] Each control's accessible label names its item.
- **Test plan:** component tests and a schema test for the out-of-range rating.
- **Sources:** repo verified at e248f30: the studio's two panels and the submission schema.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the scale renders left-to-right as a numeric sequence; item labels follow the interface direction.

### CAT-106 The evaluation is always computed on the server

- **Parent / sub-features:** CAT-105, CAT-907.
- **What it does:** The learner's answers go to the handler, which calls the engine and returns the evaluation. The interface never computes a score itself.
- **Rules and edge cases:**
  - 1. The `evaluate` action re-evaluates the submission on the server and returns the full evaluation object.
  - 2. The `saveSession` action evaluates again before storing, so the stored metrics are the engine's own and never a client claim.
  - 3. The interface displays what came back, including the strengths, the vulnerabilities and the feedback lines.
  - 4. Because scoring is server-side and deterministic, two devices submitting the same answers get the same numbers.
  - 5. The deck action builds a neutral evaluation and overrides only the index value it needs, so a deck can be generated without a full session.
  - 6. A malformed submission is rejected by the shared request reader before the engine runs.
- **Data:** none stored by `evaluate`.
- **API and events:** `evaluate`, `saveSession`, `deck`.
- **UI:** the result panel.
- **Repo placement:** the handler.
- **Dependencies:** CAT-107.
- **Acceptance:**
  - [ ] The client sends answers and receives an evaluation.
  - [ ] Stored metrics equal the engine's output for the same answers.
  - [ ] A malformed submission is rejected before scoring.
- **Test plan:** handler tests comparing stored and recomputed metrics.
- **Sources:** repo verified at e248f30: the handler's evaluate and save branches.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-107 Five actions on one endpoint

- **Parent / sub-features:** CAT-106.
- **What it does:** The handler exposes five POST actions, evaluate, plan, deck, saveSession and listSessions, plus a GET that returns the scenarios and the learner's recent history.
- **Rules and edge cases:**
  - 1. The body is a discriminated union on the action field, so each action validates only its own fields.
  - 2. `plan` takes a set id, a trial cap between one and twenty-four defaulting to six, an optional session history of at most five hundred entries, schedule options and an optional planning instant.
  - 3. `deck` takes a set id and an index baseline between zero and one hundred defaulting to fifty.
  - 4. `listSessions` takes a limit between one and one hundred defaulting to ten.
  - 5. `saveSession` takes the same submission shape as `evaluate`.
  - 6. GET never fails on a missing database: it catches the failure and returns the scenarios with null history, which is the manual-mode guarantee.
- **Data:** none directly.
- **API and events:** `GET /api/prototype-exemplar`, `POST /api/prototype-exemplar`.
- **UI:** each panel calls one action.
- **Repo placement:** the handler.
- **Dependencies:** CAT-106.
- **Acceptance:**
  - [ ] An unknown action is rejected.
  - [ ] A limit of zero on listSessions is rejected.
  - [ ] GET returns the five scenarios when the database is unavailable.
- **Test plan:** handler tests for each rejection and for the degraded GET.
- **Sources:** repo verified at e248f30: the action union and the GET branch.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.

### CAT-108 History and the dashboard widget read the same ledger

- **Parent / sub-features:** CAT-107, CAT-907.
- **What it does:** The studio's history section and the dashboard widget both read the append-only session ledger, so the two surfaces cannot disagree about what was completed.
- **Rules and edge cases:**
  - 1. GET returns the last session, seven day-bucketed stats and the total session count.
  - 2. The history section shows recent rows and an honest empty state when none exist, with the deep link as the only action because a session cannot be resumed.
  - 3. The widget shows the last session's accuracy, the index and the maturity band, with a deep link into the studio.
  - 4. Loading states are skeletons rather than spinners, and a failure is shown in a callout carrying the message from the transport envelope.
  - 5. Day buckets are UTC days and are zero-filled, so a day without a session shows zero rather than disappearing.
  - 6. A device with no database shows the empty state, not an error page.
- **Data:** reads the session ledger.
- **API and events:** GET.
- **UI:** the history section and the widget.
- **Repo placement:** the repo's day statistics function and the studio's history section.
- **Dependencies:** CAT-907.
- **Acceptance:**
  - [ ] A day without sessions appears with zero sessions.
  - [ ] The empty state appears when no session exists.
  - [ ] A failed GET shows a callout, not a crash.
- **Test plan:** repo tests for zero-filled buckets; component tests for the three states.
- **Sources:** repo verified at e248f30: the repo statistics function and the studio's history section.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** day keys are ISO dates; labels are translated strings.

### CAT-109 The studio works with no persistence at all

- **Parent / sub-features:** CAT-108.
- **What it does:** Evaluate, plan and deck work without a database. Only history and saving need one, and their absence degrades to an empty state rather than an error.
- **Rules and edge cases:**
  - 1. The engine and the planner are pure functions with no input or output, so scoring and scheduling need no storage.
  - 2. The GET branch catches a database failure and returns scenarios with null history.
  - 3. Saving a session requires the database; a failure there is a server error on that action alone and does not affect the others.
  - 4. The planner's input is the session history the client sends, so a learner on a device with no ledger can still get a schedule by sending an empty history.
  - 5. The interface states that a session cannot be resumed, so a lost save costs the session and never corrupts the ledger.
  - 6. This is the studio's manual-mode rule: the practice surface must never depend on persistence to be usable.
- **Data:** none required.
- **API and events:** all actions.
- **UI:** the studio in full.
- **Repo placement:** the handler's guarded GET and the pure engine.
- **Dependencies:** CAT-108.
- **Acceptance:**
  - [ ] Evaluate succeeds with no database.
  - [ ] Plan returns a schedule from an empty history.
  - [ ] Save fails loudly while the other actions keep working.
- **Test plan:** handler tests with a stubbed database failure.
- **Sources:** repo verified at e248f30: the guarded GET and the pure engine.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour.
