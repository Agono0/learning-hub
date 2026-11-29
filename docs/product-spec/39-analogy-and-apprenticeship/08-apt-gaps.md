# 39-08 Gaps and open reconciliations

Scope: what the analogy and apprenticeship features lack, and where the shipped code differs from an owned spec entry. Each entry is a gap found by reading the files named in Sources. Entry IDs APT-801 to APT-805. Verified against branch `docs/product-spec-1`.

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

### APT-802 The analogy engine has no route and its schemas have no caller

- **Parent / sub-features:** APT-304.
- **What it does:** `structure-mapping-engine.ts` exports `structureMappingAttemptSchema` and `analogyEvaluateInputSchema` under a "Route-level input schemas" heading. The handler tree checked has `apprenticeship` and no analogy folder (`handlers/analogy`, `handlers/analogical` and `handlers/analogical-transfer` returned not found). The analogy studio calls the engine directly in the browser.
- **Rules and edge cases:**
  - 1. A headless host (server app, MCP, CLI) cannot score an analogy attempt without importing the core package.
  - 2. If a route is added, the attempt schema allows duplicate entity pairs (APT-302) and trusts the client-sent confidence and time (APT-304).
  - 3. The optional `suiteKey` and `attempt` pair in `analogyEvaluateInputSchema` leaves open what happens when both are missing; the schema accepts that.
  - 4. MCP tools and CLI commands for either studio were not found in the files checked (the MCP tool list was seen only in part), so this is stated as not found, not as proven absent.
- **Data:** None.
- **API and events:** Proposed `POST /api/analogy` with `evaluate` and `deck` actions, mirroring the apprenticeship handler.
- **UI:** None; the studio keeps its local path as the offline fallback, as the apprenticeship studio does.
- **Repo placement:** `apps/web/src/server/handlers/analogy/route.ts` (new), `apps/web/app/analogy/page.tsx`, core schemas in `structure-mapping-engine.ts`.
- **Dependencies:** APT-302, APT-304, APT-601.
- **Acceptance:**
  - [ ] `POST /api/analogy` returns telemetry for a valid attempt and 404 for an unknown suite.
  - [ ] The route rejects duplicate entity pairs.
  - [ ] The studio falls back to local scoring when the route is unreachable.
- **Test plan:** handler tests for valid, unknown-suite and duplicate-pair bodies; component test for the fallback.
- **Sources:** `packages/core/src/analogy/structure-mapping-engine.ts` (read, zod schemas at the end); `apps/web/src/server/handlers/apprenticeship/route.ts` (read, as the pattern); handler path probes under `apps/web/src/server/handlers/` (checked).
- **Baseline:** [ ] no analogy route; schemas exist in `structure-mapping-engine.ts`.
- **Arabic and RTL:** no direction-specific behavior in the route.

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
