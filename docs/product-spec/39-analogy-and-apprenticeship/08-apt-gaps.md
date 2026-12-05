# 39-08 Gaps and open reconciliations

**Status:** reachable - `apps/web/app/analogy/page.tsx` exists and the import graph reaches it; `tests/e2e/tier1-features/server-cognitive-routes.test.ts` imports it; not driven in a browser.

Scope: what the analogy and apprenticeship features lack, and where the shipped code differs from an owned spec entry. Each entry is a gap found by reading the files named in Sources. Entry IDs APT-801 to APT-807. Verified against branch `docs/product-spec-1`.

Boundary: spec 28 owns protege explanation and spec 21 owns tutoring. Gaps that belong to those folders are listed as pointers inside the entries, not written as separate features. Themes that ran out: there is no verified code for model-written analogies, learner-authored suites, analytics or MCP and CLI access to either studio, so those appear only as gap entries and no feature entries were written for them.

### APT-801 Progress in both studios is lost on reload

- **Parent / sub-features:** APT. Related: APT-402, APT-601.
- **What it does:** Neither studio saves anything. The apprenticeship studio keeps observed traces, answers, unlocked principles, reflections and stage in React state; its API reads only static content and computes from the request. The analogy studio keeps its whole `AnalogicalTransferSession` in React state. A reload, a tab close or the Reset button returns both to the first screen.
- **Rules and edge cases:**
  - 1. Completed suites (`completedSuiteIds`) and telemetry history (`suiteHistory`) disappear, so the analogy cards and scores cannot be revisited next day.
  - 2. The apprenticeship fading index depends on completion within one sitting only.
  - 3. Resume would need a per-suite record keyed by suite id, written from server-held answers, not from a metrics body (APT-602).
  - 4. If persisted, two devices could hold different answers for the same prompt; the later write must replace per prompt (APT-704).
  - 5. The handler's own comment promises "no database reads" for manual-mode safety; a save feature must keep the studio working when storage fails.
- **Data:** New table proposal `apprenticeship_progress` (suite id, answers JSON keyed by prompt id, observed trace ids, reflection ids, stage, updated at) and `analogy_attempts` (suite id, mappings JSON, schema text, systematicity, created at). Migration numbers start at 040 per the entry template. Names are proposals.
- **API and events:** Proposed `PUT /api/apprenticeship/progress` and a read on the existing GET. Events `apprenticeship.principle_unlocked` and `analogy.suite_completed`.
- **UI:** A "Resume" state on both pages, and a Reset that asks before deleting saved work.
- **Repo placement:** db repos `packages/db/src/repos/` (new files), schema `packages/db/src/schema.ts`, handlers under `apps/web/src/server/handlers/apprenticeship/`, studios in `apps/web/src/components/`.
- **Dependencies:** APT-602, APT-704; the sync and backup modules named in the entry template for any new table.
- **Acceptance:**
  - [ ] Reloading restores the last trace, answers and unlocked principles of a suite.
  - [ ] Completed analogy suites and their last scores survive a restart.
  - [ ] The studios still work with no saved record.
- **Test plan:** repo tests for upsert per prompt; component test of resume; restore-failure test.
- **Sources:** `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, `useState` records); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, session in `useState`); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, header comment).
- **Baseline:** [ ] no persistence; only React state in the two components named.
- **Arabic and RTL:** no direction-specific behavior; saved text such as schema text must keep its direction mark.

### APT-802 Analogy scoring is reachable from the server and MCP with weaker input checks than its callers assume

- **Parent / sub-features:** APT-302, APT-304. Reconciliation of an earlier assumption: this spec first said no analogy route existed; the cognitive routes show otherwise.
- **What it does:** AS-BUILT: the web hub has no analogy handler (`apps/web/src/hub/handlers-registry.ts` registers `apprenticeship` and no analogy entry, and `handlers/analogy` does not exist), yet scoring is exposed elsewhere. `apps/server/src/routes/cognitive.ts` serves `POST /cognitive/analogy`: with no `attempt` it lists suites, with one it returns `evaluateStructureMappingAttempt` telemetry (404 for an unknown `attempt.suiteId`). `apps/mcp/src/tools/cognitive.ts` defines the tool `analogical_transfer` with the same two modes. Both are covered by no owned entry that was read; the divergence is with this folder's earlier statement and stays open for reconciliation.
- **Rules and edge cases:**
  - 1. The two surfaces repeat the same inline attempt schema instead of importing `structureMappingAttemptSchema`, so a change to the core schema reaches neither.
  - 2. `timeSpentMs` is `nonnegative()` on the server and `nonnegative().max(86_400_000)` in the MCP tool, so the same call is valid on one surface and rejected on the other.
  - 3. The MCP `suiteKey` is a hard-coded enum of three suite ids. A fourth suite in `CALIBRATED_ANALOGICAL_SUITES` is listed by the server and missing from the MCP enum.
  - 4. `suiteKey` is used only for listing. When `attempt` is present the suite comes from `attempt.suiteId`, so a mismatched pair scores the attempt's suite without error.
  - 5. An unknown `selectedBaseAnalogId` returns 200 with telemetry for base 0. The existing end-to-end test posts `military_raids`, which is not a base id in the first suite, and expects success.
  - 6. Duplicate entity pairs are accepted and inflate scores (APT-302).
- **Data:** None.
- **API and events:** `POST /cognitive/analogy` (server) and MCP tool `analogical_transfer`. No events.
- **UI:** None; the web studio keeps its local path.
- **Repo placement:** `apps/server/src/routes/cognitive.ts` (`postAnalogy`), `apps/mcp/src/tools/cognitive.ts`, core schemas in `packages/core/src/analogy/structure-mapping-engine.ts`; test `tests/e2e/tier1-features/server-cognitive-routes.test.ts`.
- **Dependencies:** APT-302, APT-304.
- **Acceptance:**
  - [ ] Both surfaces import one shared attempt schema from core.
  - [ ] An unknown base analog id returns an error on both surfaces.
  - [ ] The MCP suite enum is built from the bank's keys.
- **Test plan:** extend the end-to-end route test with an unknown base id, a duplicate pair and a mismatched `suiteKey`; an MCP tool test of the same cases.
- **Sources:** `apps/server/src/routes/cognitive.ts` (read, `postAnalogy`); `apps/mcp/src/tools/cognitive.ts` (read, `analogical_transfer`); `tests/e2e/tier1-features/server-cognitive-routes.test.ts` (read, analogy case); `apps/web/src/hub/handlers-registry.ts` (read, grep for analogy and apprenticeship).
- **Baseline:** [~] server route and MCP tool exist in the two files named; shared schema and base-id check are [ ]. Read at `docs/product-spec-1`; the same file sizes were returned at main `8ae1ecab9716c2b22cd55fa498943773fd473e78`.
- **Arabic and RTL:** no direction-specific behavior in the routes; schema text is passed as typed (APT-804).

### APT-803 No way to author or review a suite

- **Parent / sub-features:** APT-201, APT-401.
- **What it does:** All six suites (three analogy, three apprenticeship) are hand-written constants. There is no editor, import format, validator or review state. The apprenticeship corpus is served as static JSON.
- **Rules and edge cases:**
  - 1. An authored suite has to satisfy cross-references no tool checks: `keyRelationalAlignments` ids, `traceStepId` on prompts, `principleId` on options.
  - 2. An apprenticeship prompt whose `traceStepId` names no trace falls back to the first trace in card export (APT-705).
  - 3. A principle with no unlocking option can never be extracted (APT-701).
  - 4. Content accuracy in subjects such as Raft or Kalman filtering is unreviewed in the repo, and an error teaches a wrong heuristic with the authority of an "expert".
  - 5. Model-written suites are out of scope until a reviewer step exists; a generated suite must not reach learners unreviewed.
- **Data:** Proposal: a suite JSON format validated by zod, stored in a table with status `draft` or `reviewed`.
- **API and events:** None today.
- **UI:** None today.
- **Repo placement:** core validators next to `content.ts`; web admin page under `apps/web/app/` (new).
- **Dependencies:** APT-101, APT-401.
- **Acceptance:**
  - [ ] A validator reports every dangling id in a suite.
  - [ ] Only suites marked reviewed are shown to learners.
  - [ ] A test fails when a shipped suite has an unreachable principle.
- **Test plan:** validator unit tests with deliberately broken suites; a CI test over all shipped suites.
- **Sources:** `packages/core/src/apprenticeship/content.ts` (read); `packages/core/src/analogy/structure-mapping-engine.ts` (read).
- **Baseline:** [ ] no authoring or validation code in either module.
- **Arabic and RTL:** translated suites need an RTL review and Latin-script handling of formulas.

### APT-804 English-only content and matching

- **Parent / sub-features:** APT-104, APT-303.
- **What it does:** Studio headers, banners, feedback strings, suite text and card text are English literals in `apps/web/app/analogy/page.tsx`, `apps/web/app/apprenticeship/page.tsx`, `structure-mapping-engine.ts` and `content.ts`. Schema maturity uses English substring tokens.
- **Rules and edge cases:**
  - 1. An Arabic-speaking learner who writes a correct schema in Arabic gets a token score of 0, so maturity is at most 40 and the "Surface-Level Fixation" style feedback can show for a good answer.
  - 2. Mixed text with Latin terms inside Arabic prose can match by accident on the Latin words only.
  - 3. Whether the page layouts mirror in a right-to-left locale was not checked in the files read.
  - 4. Number display: scores such as 87/100 and 2.50x should follow the locale numeral setting; the engine returns plain numbers, so the component decides.
  - 5. The decision to translate content or to grade in Arabic needs a separate scoring path; translated suites with English tokens would fail rule 1.
- **Data:** Locale-keyed strings for suites, proposal.
- **API and events:** The corpus endpoint would take a locale argument.
- **UI:** Mirrored layout, Arabic digits when the user setting asks, Arabic-capable font stack.
- **Repo placement:** `apps/web/app/analogy/page.tsx`, `apps/web/app/apprenticeship/page.tsx`, core content files, settings of spec 13.
- **Dependencies:** spec 13 (i18n), APT-303.
- **Acceptance:**
  - [ ] Studio chrome is translatable and mirrors in a right-to-left locale.
  - [ ] Schema maturity does not penalise a correct Arabic answer, or the studio says answers are graded in English.
  - [ ] Formulas stay left to right inside right-to-left text.
- **Test plan:** visual check in Arabic; unit test scoring an Arabic schema; snapshot of mirrored layout.
- **Sources:** `apps/web/app/analogy/page.tsx` (read); `apps/web/app/apprenticeship/page.tsx` (read); `packages/core/src/analogy/structure-mapping-engine.ts` (read, token matching).
- **Baseline:** [ ] no translation or direction handling in the files named.
- **Arabic and RTL:** this entry is the Arabic and RTL gap itself; see the acceptance list.

### APT-805 Analogy studio against the card-analogy entry ELB-005

- **Parent / sub-features:** APT-101, APT-201. Reconciliation entry.
- **What it does:** AS-BUILT: the conflicting owned entry is ELB-005 in `docs/product-spec/10-learning-integration/16-explanation-and-representation.md`, whose ELB-005 section (rules 3 and 5, baseline line) was read for this entry. It says (rule 3) that `packages/core/src/analogy/` supplies the structure and that a mapping leaving a target element unmapped is flagged in authoring, and (rule 5) that an analogy is shown after the learner has attempted the idea. The shipped module does neither: it scores a learner's pairing against fixed suites, nothing in it reads a card, and the studio shows the base story and the abstract schema before the learner tries. The divergence stays open for reconciliation by the owners of ELB-005 and this folder.
- **Rules and edge cases:**
  - 1. ELB-005 marks its own baseline as `[ ]` for analogy structure on a card; the engine has structure for suites, so the two statements agree only if "on a card" is read literally.
  - 2. The stated "limit of an analogy" sentence has no field in `AnalogDomainScenario`; the nearest content is `falseAnalogyDecoy.brokenPredicateReason`, which describes a different thing (a false analogy, not the limits of a true one).
  - 3. Reusing suites as card analogies would need the unmapped-element check to be written; it is not in `evaluateStructureMappingAttempt`.
  - 4. The ordering rule (attempt first) holds for the scored mapping step but not for the viewing of the base story and schema.
- **Data:** None added by this entry.
- **API and events:** None.
- **UI:** The studio's schema tab shows the answer sentences before the attempt; ELB-005's ordering would hide them until after.
- **Repo placement:** `packages/core/src/analogy/structure-mapping-engine.ts`; `docs/product-spec/10-learning-integration/16-explanation-and-representation.md` (read only here).
- **Dependencies:** ELB-005, APT-303.
- **Acceptance:**
  - [ ] ELB-005 and this folder state one agreed meaning for "mapping" (learner exercise or card field).
  - [ ] The studio hides the reference schema until an attempt, or ELB-005 drops the ordering rule for suites.
  - [ ] A shared limit field is defined once and referenced by both.
- **Test plan:** a review checklist run by both owners; no code test until the decision is made.
- **Sources:** `docs/product-spec/10-learning-integration/16-explanation-and-representation.md` (read, ELB-005 rules 3 and 5 and its baseline line); `packages/core/src/analogy/structure-mapping-engine.ts` (read); `apps/web/src/components/AnalogicalTransferStudio.tsx` (read).
- **Baseline:** [ ] reconciliation not done.
- **Arabic and RTL:** no direction-specific behavior in this entry.

### APT-806 Apprenticeship has no headless surface, and the analogy CLI only prints

- **Parent / sub-features:** APT-802.
- **What it does:** Analogy has a CLI command `analogy plan` (`analogyCommand` in `apps/cli/src/commands/cognitive.ts`, registered in `analogyCommands`). It prints each suite's title, target problem, a narrative cut to 140 characters followed by an ellipsis, and the base analog titles, and does no scoring. Apprenticeship has none of this. A search at main for the word "apprenticeship" returns the web handler, the studio, the HUD, tests and docs, and no server, MCP or CLI file; the three cognitive files contain no apprenticeship reference.
- **Rules and edge cases:**
  - 1. A terminal or agent user cannot read an apprenticeship suite, submit an articulation or get the deck without calling the web handler.
  - 2. `analogy plan --suite <bad>` prints the available keys and sets a non-zero exit code, but continues to the next key when several are requested.
  - 3. The 140-character cut can end mid-word, and the ellipsis is added even when the text was shorter than 140.
  - 4. `analogy plan` takes only a `--suite` flag. The sub-command is `plan` or nothing; anything else exits 1.
  - 5. A learner who wants scored practice from the terminal has to use the server route, since the CLI offers no evaluate step.
- **Data:** None.
- **API and events:** CLI `learning-hub analogy plan [--suite <key>]`; proposed `learning-hub apprenticeship plan` and `apprenticeship evaluate`, and an MCP tool mirroring the web `metrics` and `deck` actions.
- **UI:** Terminal output only.
- **Repo placement:** `apps/cli/src/commands/cognitive.ts`, `apps/mcp/src/tools/cognitive.ts` (or a new file), reusing `packages/core/src/apprenticeship/`.
- **Dependencies:** APT-802, APT-602.
- **Acceptance:**
  - [ ] `learning-hub apprenticeship plan` lists suites, traces and prompts without option scores.
  - [ ] An MCP tool returns metrics for a list of answered `{ promptId, optionId }` pairs.
  - [x] `learning-hub analogy plan` prints the three calibrated suites.
- **Test plan:** CLI command test with a bad suite key and the default; MCP tool test for the apprenticeship pair format.
- **Sources:** `apps/cli/src/commands/cognitive.ts` (read, `analogyCommand`); `apps/mcp/src/tools/cognitive.ts` (read, grep); `apps/server/src/routes/cognitive.ts` (read, grep); code search at main for "apprenticeship" (18 files, none in server, MCP or CLI).
- **Baseline:** [~] analogy plan exists in `cognitive.ts` (CLI); apprenticeship is [ ].
- **Arabic and RTL:** terminal output is English; no direction-specific behavior.

### APT-807 Test coverage map and what it does not check

- **Parent / sub-features:** APT.
- **What it does:** Tests that touch these features: `packages/core/tests/structure-mapping-engine.test.ts` (scoring and session), `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (rate, fading, LPP level, three suites), `apps/web/tests/analogy-studio-integration.test.ts` and `apps/web/tests/apprenticeship-studio-integration.test.ts` (server-rendered HTML contains expected labels), and `tests/e2e/tier1-features/server-cognitive-routes.test.ts` (server analogy route, status 200 and number-typed fields).
- **Rules and edge cases:**
  - 1. The web integration tests check static text such as "Isomorphic Mapping" and "Master Modeler Persona". They render once with no user input, so a click, a score or an API swap is never exercised.
  - 2. The apprenticeship integration test asserts the exact ordered key list of the three suites with `toEqual`, so adding a suite fails the test without any logic being wrong.
  - 3. The e2e analogy test asserts only that fields are numbers and the feedback is a string. It does not check a value, so it passes for the unknown-base fallback in APT-802.
  - 4. A search of main for "apprenticeship" returns no test of the handler `apps/web/src/server/handlers/apprenticeship/route.ts`; the `metrics` and `deck` actions and the 404 path have no test in those results.
  - 5. No test found for the MCP tool `analogical_transfer`, the CLI `analogy plan`, or the teach-back grade route's repeat-grading case (APT-502).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/tests/` for a handler test, `packages/core/tests/` for engine edge cases, `tests/e2e/tier1-features/` for server and MCP.
- **Dependencies:** APT-302, APT-602, APT-704, APT-802.
- **Acceptance:**
  - [ ] A handler test covers `metrics`, `deck` and the unknown-suite 404 of the apprenticeship route.
  - [ ] A scoring test fixes exact values for duplicate pairs, an empty attempt and an unknown base id.
  - [ ] The suite-list assertion compares against the bank's keys instead of a literal list.
- **Test plan:** the three tests above, each failing before its fix lands.
- **Sources:** `apps/web/tests/analogy-studio-integration.test.ts` (read); `apps/web/tests/apprenticeship-studio-integration.test.ts` (read); `tests/e2e/tier1-features/server-cognitive-routes.test.ts` (read, analogy case); `packages/core/tests/structure-mapping-engine.test.ts` (read); `packages/core/tests/cognitive-apprenticeship-engine.test.ts` (read).
- **Baseline:** [~] five test files exist as listed; handler, MCP and CLI tests are [ ].
- **Arabic and RTL:** no direction-specific test exists; a right-to-left render check is [ ].

### APT-809 Studio tones bypass the shared audio output ceiling

- **Parent / sub-features:** APT. Related: APT-801.
- **What it does:** `apps/web/src/lib/audio-graph.ts` builds one shared context with a master gain capped by `OUTPUT_CEILING.masterGain` (0.7), a soft limiter and a `stopAllAudio` hook for sources registered with `registerAudioSource`. Both studios call `getSharedAudioContext()` but then connect their oscillator and gain node straight to `ctx.destination`. The analogy studio uses a start gain of 0.08; the apprenticeship studio uses 0.12 for success and alert and 0.15 for unlock. The tones skip the master gain, the limiter and the ramp rules, and are not registered, so `stopAllAudio` cannot cut them on a route change.
- **Rules and edge cases:**
  - 1. A tone must connect to the master gain node from `getMasterGain()`, not to `destination`, so the output ceiling and limiter apply.
  - 2. Each tone registers a stop function with `registerAudioSource` and removes it on end.
  - 3. Tones are short (0.25 to 0.3 s) so the leak is small, but a tone still starting after navigation is audible on the next page.
  - 4. Neither tone helper checks a sound or calm setting, while the haptic helpers respect `haptics_enabled`. The audible cue needs the same opt-out; the setting name is an open product ruling, since no sound setting was found in the files read.
  - 5. Failure to get a context is swallowed with `.catch`, which is correct: no sound is better than an error.
  - 6. Both studios define their own `playTone`; one shared helper avoids the two copies drifting.
- **Data:** None.
- **API and events:** None.
- **UI:** No visible change; a muted state if a setting is added.
- **Repo placement:** `apps/web/src/components/AnalogicalTransferStudio.tsx` and `CognitiveApprenticeshipStudio.tsx` (`playTone`); `apps/web/src/lib/audio-graph.ts`.
- **Dependencies:** APT-408 (same success tone on uncheck).
- **Acceptance:**
  - [ ] No studio file references `ctx.destination`.
  - [ ] A tone started, then `stopAllAudio()` called, is silent.
  - [ ] Tones are silent when the sound opt-out is on.
- **Test plan:** `apps/web/tests/calm-sensory.test.ts` already tests haptics opt-out; add a case with a mocked audio context asserting the tone node connects to the master gain.
- **Sources:** `apps/web/src/components/AnalogicalTransferStudio.tsx` (read, `playTone`); `apps/web/src/components/CognitiveApprenticeshipStudio.tsx` (read, `playTone`); `apps/web/src/lib/audio-graph.ts` (read); `apps/web/src/platform/haptics.ts` (read)
- **Baseline:** [~] shared graph and haptic opt-out exist; the studios use neither for tones.
- **Arabic and RTL:** not applicable.
