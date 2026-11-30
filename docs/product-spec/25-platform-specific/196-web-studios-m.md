# Platform UI: web studios M (feynman socratic, reflective equilibrium, ontological shift, representational fluency, counterfactual)

Grounded in `apps/web/src/components/{FeynmanSocraticStudio,ReflectiveEquilibriumStudio,OntologicalShiftStudio,RepresentationalFluencyStudio,CounterfactualStudio}.tsx` (read this session).

### PLAT-1391 Feynman socratic studio contract

- **What it does:** FeynmanSocraticStudio.tsx (562 lines) is the teach-back and Socratic reflection studio.
- **Repo placement:** `apps/web/src/components/FeynmanSocraticStudio.tsx`.
- **Rules:**
  - Provides real-time client-side readability, jargon highlighting, causal mechanism density tracking, interactive Socratic follow-up probes, and one-click gap-card generation directly to a deck.
  - Readability uses the Flesch-Kincaid metrics; gap cards flow through the cards repo (DISC-797).
  - The header cites Rozenblit and Keil 2002 (illusion of explanatory depth), Kincaid et al. 1975, and Chi et al. 1989 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Readability and jargon highlighting update as the explanation text changes.
  - [ ] A generated gap card lands in the chosen deck.
- **Baseline:** [x] Implemented: `apps/web/src/components/FeynmanSocraticStudio.tsx` shipped.
- **Dependencies:** PLAT-1371, DISC-797, PLAT-946.
- **Notes:** The studio's bet: explanation quality is measurable live enough to steer the explanation while writing it.

### PLAT-1392 Reflective equilibrium studio contract

- **What it does:** ReflectiveEquilibriumStudio.tsx (676 lines) is the wide reflective equilibrium and epistemic calibration studio.
- **Repo placement:** `apps/web/src/components/ReflectiveEquilibriumStudio.tsx` over core equilibrium reflective-equilibrium-engine (CALIBRATED_EQUILIBRIUM_SUITES, evaluateReflectiveEquilibrium, exportEquilibriumToFSRSCards).
- **Rules:**
  - Suites come from the calibrated core catalog; sessions type as ReflectiveEquilibriumSession; evaluation runs through evaluateReflectiveEquilibrium with TriadResolutionStrategy and EpistemicTierType from core.
  - Probability predictions type as CalibratedProbabilityPrediction; FSRS export produces FSRSEpistemicCard rows.
  - Audio uses the shared graph; the HUD renders through ReflectiveEquilibriumHUD.
  - The header cites Rawls 1971, Goodman 1955, Brier 1950, and Tetlock 2005 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A resolution strategy outside the core union cannot be selected.
  - [ ] Exported cards equal the core export output.
- **Baseline:** [x] Implemented: `apps/web/src/components/ReflectiveEquilibriumStudio.tsx` shipped.
- **Dependencies:** PLAT-1378, PLAT-1355.
- **Cross-references:** PLAT-1110 pins the test file.
- **Notes:** Calibration scoring here shares the Brier machinery with the metacognition surface (PLAT-1355), one definition in core.

### PLAT-1393 Ontological shift studio contract

- **What it does:** OntologicalShiftStudio.tsx (1066 lines) is the conceptual change and ontological category shift studio.
- **Repo placement:** `apps/web/src/components/OntologicalShiftStudio.tsx` over core conceptual-change catalogs and engine with the hub transport.
- **Rules:**
  - All engine evaluation goes through the hub transport to /api/conceptual-change (GET for the scenario and catalog corpus, POST diagnose and cards actions).
  - The bundled core imports are the offline fallback so the studio keeps working with the API unreachable; the handler mirrors the studio's exact computation chain, so the API result replacing the local value is never visible (the header cites the repo's rule 9 manual-mode guarantee, recorded descriptively).
  - Scenarios come from CALIBRATED_MISCONCEPTION_SCENARIOS with the attribute and p-prim catalogs from core.
  - The header cites Chi 1992, 2008, and 2013, Vosniadou 1994 and 2002, diSessa 1988 and 1993, and Posner et al. 1982 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] With the API unreachable the studio diagnoses identically from the bundled engine.
  - [ ] The diagnose and cards actions both route through the transport.
- **Baseline:** [x] Implemented: `apps/web/src/components/OntologicalShiftStudio.tsx` shipped.
- **Dependencies:** PLAT-1379, DISC-338, PLAT-946.
- **Notes:** Same mirror pattern as the dual-process studio (PLAT-1379): one computation chain, two delivery paths.

### PLAT-1394 Representational fluency studio contract

- **What it does:** RepresentationalFluencyStudio.tsx (723 lines) is the multi-representational fluency studio wrapping the representation engine.
- **Repo placement:** `apps/web/src/components/RepresentationalFluencyStudio.tsx` over core representation (CALIBRATED_REPRESENTATIONAL_PROBLEMS, CANONICAL_MODALITY_CATALOG, calculateRepresentationalFluencyIndex, calculateCrossModalCoherenceScore, calculateRepresentationalCoordinationGap, generateFSRSTranslationDeck).
- **Rules:**
  - Problems and modalities come from the core catalogs; every metric (fluency index, cross-modal coherence, coordination gap) computes through the core calculators.
  - Deck synthesis flows through generateFSRSTranslationDeck; the HUD is RepresentationalFluencyHUD (PLAT-1346).
  - The header cites Ainsworth 1999 and 2006 (DeFT), Lesh, Post, and Behr 1987, and Goldstone and Son 2005 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every displayed metric equals the core calculator output for the session.
  - [ ] The modality picker offers only catalog modalities.
- **Baseline:** [x] Implemented: `apps/web/src/components/RepresentationalFluencyStudio.tsx` shipped.
- **Dependencies:** PLAT-1346, PLAT-1378.
- **Notes:** The coordination gap is a first-class metric: knowing two representations is not the same as moving between them.

### PLAT-1395 Counterfactual studio contract

- **What it does:** CounterfactualStudio.tsx (718 lines) is the causal reasoning studio: structural causal models, interventions, and counterfactual evaluation.
- **Repo placement:** `apps/web/src/components/CounterfactualStudio.tsx` over core causal engine (createStandardEducationSCM, simulateIntervention, evaluateCounterfactual, checkDSeparation, evaluateBackdoorAdmissibility, getStandardDiagnosticProblems, evaluateDiagnosticResponses, bridgeCausalToCurriculum).
- **Rules:**
  - SCMs build through core factories; interventions simulate through simulateIntervention; counterfactuals evaluate through evaluateCounterfactual.
  - d-separation checks and backdoor admissibility run through the core functions; diagnostic problems come from the core set with responses evaluated by core.
  - bridgeCausalToCurriculum converts causal mastery into curriculum form; the HUD is CounterfactualHUD (PLAT-1370).
- **Acceptance:**
  - [ ] An admissibility verdict renders from evaluateBackdoorAdmissibility output.
  - [ ] A simulated intervention never mutates the stored model.
- **Baseline:** [x] Implemented: `apps/web/src/components/CounterfactualStudio.tsx` shipped.
- **Dependencies:** PLAT-1370, DISC-338.
- **Notes:** The whole causal ladder (association, intervention, counterfactual) is exercised through one core SCM type.
