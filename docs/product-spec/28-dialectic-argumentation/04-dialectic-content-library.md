# 28.04 The dialectic content library

Header: repo checked at commit e248f30 of `docs/product-spec-1`. Template: `../00-entry-template.md`. Grounded in `packages/core/src/dialectic/index.ts` (`DebateCase`, `DEBATE_CASE_LIBRARY`, `getDebateCase`, `debateCaseTranscript`) and the arena handler's `start_case` branch.

### DIA-401 A case is a debate ready to judge

- **Parent / sub-features:** area 28. Children DIA-402 (ids), DIA-403 (planted fallacies), DIA-404 (protege).
- **What it does:** A library case bundles everything one debate needs: a slug, a topic with its two roles and core concepts, the turns in speaking order with their planted fallacies, and the protege question the learner is asked afterwards.
- **Rules and edge cases:**
  - 1. Every case has all five parts. A case without a protege concept is invalid, because the studio's second half depends on it.
  - 2. Turns inside a case carry no timestamp. The timestamp is added when the case is started, so the same case started twice has different timestamps and identical content.
  - 3. The case's turns are stored in speaking order and are not shuffled, because the planted fallacies are tied to specific turn ids.
  - 4. A case is read-only content. Nothing in the studio writes back to a case.
  - 5. The case is the unit of selection: the page offers cases by slug, and a learner never assembles one turn by turn.
  - 6. Two cases can share a domain without sharing concepts. Nothing deduplicates topics across cases.
- **Data:** none. Cases are constants in the core package.
- **API and events:** the list response returns a summary per case; the start action takes a slug.
- **UI:** the case picker, showing topic, domain and the two role names.
- **Repo placement:** `DebateCase` and `DEBATE_CASE_LIBRARY` in the core dialectic module.
- **Dependencies:** DIA-103.
- **Acceptance:**
  - [ ] Every case exposes a slug, a topic, turns, a protege concept and key concepts.
  - [ ] Starting a case twice yields the same turns with different timestamps.
  - [ ] No write path targets the library.
- **Test plan:** a library integrity test that walks every case and asserts the five parts; a start-twice test.
- **Sources:** repo verified at e248f30: the `DebateCase` interface and the library.
- **Baseline:** `[x]` implemented with two cases.
- **Arabic and RTL:** case content is English today; the picker mirrors and the role names render in the interface direction.

### DIA-402 Slugs and turn ids are a stable contract

- **Parent / sub-features:** DIA-401.
- **What it does:** A case's slug and its turn ids are referenced by stored debates and by every graded flag, so they are treated as a contract: new cases may be appended, but existing slugs and turn ids do not change.
- **Rules and edge cases:**
  - 1. A slug is unique across the library. Two cases with the same slug make selection ambiguous and the lookup returns the first match.
  - 2. Turn ids are unique within a case and are reused across cases, which is safe because grading always resolves a turn inside one stored debate.
  - 3. Renaming a slug breaks every stored link that used it. The stored debate keeps its transcript but loses its case metadata, because metadata is matched by topic string rather than by slug.
  - 4. Changing a turn id after a debate is stored breaks flag grading for that turn, because the stored transcript keeps the old id.
  - 5. Adding a turn to an existing case does not affect stored debates, which hold their own copy of the transcript.
  - 6. The contract is stated in the library's own comment, so a contributor adding a case sees the rule at the point of change.
- **Data:** none.
- **API and events:** the slug is the start action's only identifier.
- **UI:** case links carry the slug.
- **Repo placement:** the library comment and `getDebateCase`.
- **Dependencies:** DIA-401.
- **Acceptance:**
  - [ ] Two cases cannot share a slug.
  - [ ] A stored debate keeps its transcript when its case is edited.
  - [ ] A changed turn id makes the old flag request fail with 404 rather than grade wrongly.
- **Test plan:** a uniqueness test over the library; a test that starts a case, edits the library in memory and asserts the stored copy is unchanged.
- **Sources:** repo verified at e248f30: the library comment and the lookup.
- **Baseline:** `[x]` the rule is documented; nothing enforces slug uniqueness at build time.
- **Arabic and RTL:** slugs are ASCII and stay left-to-right.

### DIA-403 One or two planted fallacies per turn

- **Parent / sub-features:** DIA-401, DIA-307.
- **What it does:** Each turn in a case carries the fallacies deliberately written into it, usually one and sometimes two. That list is the answer key the flag grading uses, which is why the cases are hand-written rather than generated.
- **Rules and edge cases:**
  - 1. The planted list is written by the case author and travels into the stored transcript at start time.
  - 2. A turn may carry zero planted fallacies. Grading then marks every flag on that turn incorrect, so a case should say plainly when a turn is clean.
  - 3. A turn with two planted fallacies makes either flag correct. The learner is not asked to find both, and no partial credit exists.
  - 4. The planted list is stripped from every payload, so the answer key is only visible to the server.
  - 5. The planted fallacies are drawn from the arena's six-value enumeration, not from the twelve-fallacy catalogue, so a case cannot plant post hoc or tu quoque.
  - 6. Because the key is exact, grading needs no model and no network, which is what makes the studio work offline and with the AI provider set to none.
- **Data:** the planted list inside each stored turn.
- **API and events:** none exposes the list.
- **UI:** the flag control shows six options per turn regardless of what is planted.
- **Repo placement:** the library's turn objects; `plantedFallaciesForTurn`.
- **Dependencies:** DIA-306, DIA-307.
- **Acceptance:**
  - [ ] A turn with two planted fallacies accepts either flag as correct.
  - [ ] A turn with none marks every flag incorrect.
  - [ ] The stored transcript carries the planted list and no response exposes it.
- **Test plan:** handler tests for the two-fallacy and zero-fallacy turns; a payload test.
- **Sources:** repo verified at e248f30: the shipped cases and the grading function.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** no direction-specific behaviour; the flag options are English labels.

### DIA-404 The protege concept and its key concepts

- **Parent / sub-features:** DIA-401. Children DIA-801 (protege response).
- **What it does:** After the debate, the learner explains a related concept to a simulated peer. Each case names that concept and the ideas a good explanation should mention, which is what the rule-based feedback checks against.
- **Rules and edge cases:**
  - 1. The protege concept is a single string and the key concepts are a list of short strings.
  - 2. The feedback checks coverage by stem matching, so a plural or gerund form of a key concept still counts.
  - 3. A key concept made of several words needs every stem present to count as covered.
  - 4. Coverage is a heuristic over wording. It rewards vocabulary, not understanding, and the feedback says it is a rule-based check rather than grading.
  - 5. The first protege question is generated from the concept at level zero when the debate is read, so the question is stable for a given concept.
  - 6. A custom debate has no protege concept, so the protege panel is not offered for it.
- **Data:** the concept and the key list live in the case, not in the database.
- **API and events:** the protege question appears in the case metadata; the explanation is graded by the `protege_explain` action.
- **UI:** the protege panel after the debate.
- **Repo placement:** `protegeConcept`, `protegeKeyConcepts`, `generateProtegeInquiry`, `respondAsProtege`.
- **Dependencies:** DIA-401, DIA-801.
- **Acceptance:**
  - [ ] A case without a protege concept is rejected by the library integrity test.
  - [ ] A plural form of a key concept counts as covered.
  - [ ] A custom debate shows no protege panel.
- **Test plan:** coverage unit tests; a metadata test that the question is stable across reads.
- **Sources:** repo verified at e248f30: the case interface and the protege functions.
- **Baseline:** `[x]` implemented.
- **Arabic and RTL:** the concept is an English string; the panel mirrors and the explanation box accepts Arabic.

### DIA-405 The two shipped cases

- **Parent / sub-features:** DIA-401.
- **What it does:** The library ships with two cases: a software architecture debate about monoliths against microservices, and an education debate about phones in classrooms. Each has two turns and two planted fallacies in total.
- **Rules and edge cases:**
  - 1. The architecture case plants ad hominem in the first turn and a false dichotomy plus a slippery slope in the second.
  - 2. The education case plants an appeal to authority in the first turn and a straw man in the second.
  - 3. Both cases have exactly two turns, so a session is short by design and can be finished in one sitting.
  - 4. Both cases carry six core concepts, which is what the ruling check scores against.
  - 5. The two cases cover different domains, which is the only variety the library offers today.
  - 6. The small size is the honest state: two cases is not a curriculum, and a surface that presents it as one would overstate what exists.
- **Data:** none.
- **API and events:** the list response summarises both.
- **UI:** the picker with two entries.
- **Repo placement:** `DEBATE_CASE_LIBRARY`.
- **Dependencies:** DIA-401.
- **Acceptance:**
  - [ ] The library has two cases, each with two turns.
  - [ ] The planted fallacies are exactly those listed above.
  - [ ] Each case has six core concepts.
- **Test plan:** a library test that asserts the exact planted sets, so an accidental edit fails.
- **Sources:** repo verified at e248f30: the library contents.
- **Baseline:** `[x]` implemented; two cases is the whole library.
- **Arabic and RTL:** both cases are English content; no Arabic case exists.

### DIA-406 Content is data, never script

- **Parent / sub-features:** DIA-401.
- **What it does:** A case is inert data. It cannot run code, fetch anything or change its own turns, and the studio never evaluates case text as anything but a string.
- **Rules and edge cases:**
  - 1. Case text is rendered as text. Nothing in the pipeline interprets it as markup or script.
  - 2. A case cannot reference a URL, an image or an external resource. The interface has nothing to resolve.
  - 3. Adding a case is a code change to a constant, reviewed like code, not a runtime upload.
  - 4. There is no user-authored case path today. A learner cannot create a case, so there is no untrusted content in the library.
  - 5. The custom-debate path accepts user text, but that text is stored as a transcript and never treated as a case, so it cannot plant fallacies for another learner.
  - 6. Because cases are constants, a malicious case would have to ship in a build, which keeps the trust boundary at review rather than at runtime.
- **Data:** none.
- **API and events:** the start action accepts a slug and no content.
- **UI:** no authoring surface.
- **Repo placement:** the library constant; the request schema, which has no content field on the start action.
- **Dependencies:** DIA-401, DIA-105.
- **Acceptance:**
  - [ ] The start request accepts no content beyond the slug.
  - [ ] Case text is rendered as plain text in the interface.
  - [ ] No user path can add a case.
- **Test plan:** a request-schema test for extra fields; a rendering test with markup in case text.
- **Sources:** repo verified at e248f30: the request schema and the library.
- **Baseline:** `[x]` holds today; there is no authoring path to secure.
- **Arabic and RTL:** no direction-specific behaviour.

### DIA-407 Adding a case without breaking a stored debate

- **Parent / sub-features:** DIA-402, DIA-405.
- **What it does:** A new case is appended to the library. Existing debates keep their own copy of the transcript, so a library change never rewrites history.
- **Rules and edge cases:**
  - 1. Appending is the only supported change. Editing an existing case is a contract change and needs a note in the same commit.
  - 2. A stored debate holds the transcript, the topic and both role names. It does not hold a slug, so the library link is resolved by topic at read time.
  - 3. If a case's topic text changes, stored debates from that case stop matching metadata and render without a case header. Nothing errors, which makes the breakage quiet.
  - 4. A new case needs no migration and no seed step, because the library is compiled in.
  - 5. A case added in a build is available offline in the same build, so there is no download step and no version skew between library and app.
  - 6. Removing a case leaves its stored debates readable and unmatchable, which is the same outcome as renaming its topic.
- **Data:** none.
- **API and events:** the list response reflects the new case immediately.
- **UI:** the picker grows by one entry.
- **Repo placement:** the library constant; `caseForTopic` for the match.
- **Dependencies:** DIA-402.
- **Acceptance:**
  - [ ] Adding a case changes no stored debate.
  - [ ] Renaming a case's topic leaves its stored debates readable without a case header.
  - [ ] A new case needs no migration.
- **Test plan:** a test that starts a case, changes the library and re-reads the stored debate.
- **Sources:** repo verified at e248f30: `caseForTopic` and the stored columns.
- **Baseline:** `[~]` the behaviour holds; the quiet metadata loss on a topic rename is a known weakness.
- **Arabic and RTL:** as DIA-401.

### DIA-408 The library is why the studio works offline

- **Parent / sub-features:** DIA-403, DIA-406.
- **What it does:** Because every graded element is planted in a case, the studio runs with no model and no network. Grading is exact, deterministic and available on a plane.
- **Rules and edge cases:**
  - 1. The start, read, flag, verdict and protege actions all resolve locally. None of them calls a model provider.
  - 2. The AI provider setting can be `none` and the studio still works end to end, which is stated in the handler's own header comment.
  - 3. Determinism is a property worth keeping: the same flag on the same turn always returns the same result, which makes the studio testable without fixtures.
  - 4. The protege response is rule-based for the same reason, so its feedback is honest about being a coverage check rather than a judgment.
  - 5. A future model-backed mode would have to keep the planted-key path as the grading authority, or the exactness claim is lost.
  - 6. Nothing in the studio's read path requires the network, so a stored debate opens offline.
- **Data:** none.
- **API and events:** all five actions.
- **UI:** works with the offline indicator shown, since nothing is fetched.
- **Repo placement:** the handler header comment; the core functions it calls.
- **Dependencies:** DIA-403.
- **Acceptance:**
  - [ ] A full session completes with the provider set to none.
  - [ ] Repeating a flag returns the identical result.
  - [ ] No action in the studio calls a provider.
- **Test plan:** an integration test with the provider disabled; a determinism test that runs a flag twice.
- **Sources:** repo verified at e248f30: the handler comment and the absence of provider calls.
- **Baseline:** `[x]` holds today.
- **Arabic and RTL:** no direction-specific behaviour; the offline indicator mirrors.
