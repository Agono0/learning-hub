# Platform UI: web studios J (difficulty audit, collaborative scripts, cognitive flexibility, dual process, skills)

Grounded in `apps/web/src/components/{DifficultyAuditStudio,CollaborativeScriptsStudio,CognitiveFlexibilityStudio,DualProcessStudio,SkillsStudio}.tsx` (read this session).

### PLAT-1376 Difficulty audit studio contract

- **What it does:** DifficultyAuditStudio.tsx (450 lines) is the desirable-difficulty audit studio pairing measured telemetry with a self-reported technique log.
- **Repo placement:** `apps/web/src/components/DifficultyAuditStudio.tsx` over core SELF_REPORT_PROMPTS and the server-side audit (DISC-806).
- **Rules:**
  - The studio pairs the measured telemetry stream (retrieval minutes, spacing, interleaving, computed server-side from revlog) with a self-reported technique-minute log, because rereading and highlighting are invisible to telemetry and pretending otherwise would fabricate the audit's most important input.
  - Tabs are exactly technique log, mix breakdown, scheduling audits, and substitution plan.
  - Self-report prompts come from core SELF_REPORT_PROMPTS, not hardcoded strings.
  - The header cites Dunlosky et al. 2013 as the repo's framework note, recorded descriptively.
- **Acceptance:**
  - [ ] The audit input visibly separates measured minutes from self-reported minutes.
  - [ ] All four tabs render from the same loaded report.
- **Baseline:** [x] Implemented: `apps/web/src/components/DifficultyAuditStudio.tsx` shipped.
- **Dependencies:** DISC-806, PLAT-1357, PLAT-1230.
- **Notes:** The honesty rule is the headline: the studio refuses to pretend telemetry sees what it cannot.

### PLAT-1377 Collaborative scripts studio contract

- **What it does:** CollaborativeScriptsStudio.tsx (655 lines) is the collaborative discourse studio: scenarios, peer-turn generation, evaluation, and deck synthesis.
- **Repo placement:** `apps/web/src/components/CollaborativeScriptsStudio.tsx` over core CANONICAL_COLLABORATIVE_SCENARIOS, evaluateCollaborativeDiscourse, generateCollaborativePeerTurn, and generateCollaborativeFSRSDeck.
- **Rules:**
  - Scenarios come from the canonical core catalog; evaluation runs through evaluateCollaborativeDiscourse; the peer turn generates through generateCollaborativePeerTurn with TransactiveAct and KingQuestionStem typing.
  - Deck synthesis produces a CalibratedCollaborativeDeck through generateCollaborativeFSRSDeck.
  - Server calls route through apiSend (the transport seam, PLAT-946); the HUD renders through CollaborativeScriptsHUD.
- **Acceptance:**
  - [ ] A scenario outside the canonical catalog cannot be selected.
  - [ ] The evaluation displayed equals the core evaluation result.
- **Baseline:** [x] Implemented: `apps/web/src/components/CollaborativeScriptsStudio.tsx` shipped.
- **Dependencies:** PLAT-946, PLAT-1351.
- **Notes:** Every studio follows the same skeleton: core catalog and engine, transport seam for the server, HUD for the telemetry.

### PLAT-1378 Cognitive flexibility studio contract

- **What it does:** CognitiveFlexibilityStudio.tsx (687 lines) is the cognitive flexibility and perspective shifting studio: landscape criss-crossing, interpretive lenses, and lateral-thinking modalities.
- **Repo placement:** `apps/web/src/components/CognitiveFlexibilityStudio.tsx` over core flexibility cognitive-flexibility-engine (CALIBRATED_FLEXIBILITY_SUITES, evaluateCognitiveFlexibility, exportFlexibilityToFSRSCards).
- **Rules:**
  - Suites come from the calibrated core catalog; sessions type as CognitiveFlexibilitySession; evaluation runs through evaluateCognitiveFlexibility.
  - Reductive bias and oversimplification trap diagnostics come from the engine; the studio renders them.
  - FSRS deck export flows through exportFlexibilityToFSRSCards producing FSRSFlexibilityCard rows.
  - Audio cues use the shared audio graph and haptics use the platform helpers, never raw APIs.
  - The header cites Spiro et al. 1988, Feltovich et al. 1989, and de Bono 1985 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A perspective lens outside the core PerspectiveLens union cannot be selected.
  - [ ] Exported cards match the core export output.
- **Baseline:** [x] Implemented: `apps/web/src/components/CognitiveFlexibilityStudio.tsx` shipped.
- **Dependencies:** PLAT-1377, DISC-718.
- **Cross-references:** PLAT-1210 pins the test file.
- **Notes:** Multiple orthogonal lenses are a first-class data type (PerspectiveLens), not a UI mode.

### PLAT-1379 Dual process studio contract

- **What it does:** DualProcessStudio.tsx (1075 lines) is the dual-process diagnostic and cognitive forcing studio wrapping the DISC-839 engine.
- **Repo placement:** `apps/web/src/components/DualProcessStudio.tsx` over core dualprocess with the hub transport.
- **Rules:**
  - All engine evaluation runs through the hub transport to /api/dual-process (registered in the hub worker for native builds): the scenario and bias catalog via GET, live session telemetry via POST action evaluate, and the FSRS deck via POST action deck.
  - The pure core engine is mirrored in-browser as the instant optimistic value and as the fallback when the API is unreachable; both compute identical deterministic values, so rendering never changes (the header cites the repo's AGENTS.md rule 9 manual-mode guarantee, recorded descriptively).
  - The bias catalog and scenarios render from CALIBRATED_DIAGNOSTIC_SCENARIOS and CANONICAL_COGNITIVE_BIAS_CATALOG (DISC-840).
  - The header cites Kahneman 2011, Stanovich 2009 and 2011, and Croskerry 2002 and 2003 as framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] With the API unreachable, the studio still evaluates identically from the mirrored engine.
  - [ ] Optimistic and server values never render differently for the same input.
- **Baseline:** [x] Implemented: `apps/web/src/components/DualProcessStudio.tsx` shipped.
- **Dependencies:** DISC-839, DISC-840, PLAT-1366, PLAT-946.
- **Cross-references:** PLAT-1108 pins the test file.
- **Notes:** The mirror pattern (core in-browser plus same core behind the API) is the manual-mode guarantee; the deterministic engine is what makes the two equal.

### PLAT-1380 Skills studio contract

- **What it does:** SkillsStudio.tsx (677 lines) is the autonomous engineering skills studio: the idea-to-ship flow with a Socratic interviewer, ticket decomposer, architectural linter, and drill synthesis.
- **Repo placement:** `apps/web/src/components/SkillsStudio.tsx`.
- **Rules:**
  - The flow is the fixed pipeline: grill-me, to-spec, to-tickets, code-review, handoff.
  - The Socratic interviewer tracks clarity and resolves a decision tree; the ticket decomposer emits atomic tickets with TDD command generation.
  - The architectural linter and invariant gatekeeper check the repo's own AGENTS.md conventions, recorded here strictly as a descriptive fact about what the feature does.
  - Drill and flashcard synthesis produce FSRS cards; server state flows through react-query mutations and queries.
- **Acceptance:**
  - [ ] The pipeline stages render in the documented order.
  - [ ] Generated tickets carry their TDD commands.
- **Baseline:** [x] Implemented: `apps/web/src/components/SkillsStudio.tsx` shipped.
- **Dependencies:** DISC-732, PLAT-1377.
- **Cross-references:** PLAT-1214 pins the test file.
- **Notes:** This studio operationalizes the repo's own engineering conventions as a learnable, drillable skill surface.
