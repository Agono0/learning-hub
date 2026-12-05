# Platform UI: web HUDs F (feynman card, knowledge space, system dynamics, cognitive load meter, plus HUD coverage notes)

Grounded in `apps/web/src/ui/{FeynmanExplanationCard,KnowledgeSpaceHUD,SystemDynamicsHUD,CognitiveLoadMeter}.tsx` (read this session).

### PLAT-1371 Feynman explanation card contract

- **What it does:** FeynmanExplanationCard.tsx (253 lines) renders the teach-back diagnostic report with Socratic probes and gap-card saving.
- **Repo placement:** `apps/web/src/ui/FeynmanExplanationCard.tsx` over core FeynmanDiagnosticReport and SocraticProbe.
- **Rules:**
  - The report renders from the core diagnostic; probes select through onSelectProbe.
  - Gap cards save through onSaveGapCard with front, back, and tags; savedCardIndex tracks which gap was already saved so the same gap cannot be saved twice in one view.
  - Nothing persists locally; the saved card flows to the cards repo (DISC-797).
- **Acceptance:**
  - [ ] A saved gap disables its own save action.
  - [ ] Selecting a probe fires onSelectProbe with that probe.
- **Baseline:** [x] Implemented: `apps/web/src/ui/FeynmanExplanationCard.tsx` shipped.
- **Dependencies:** DISC-797, PLAT-1352.
- **Notes:** The gap-to-card path is the pedagogical payload: an explanation failure becomes a reviewable card, not just a red mark.

### PLAT-1372 Knowledge space HUD contract

- **What it does:** KnowledgeSpaceHUD.tsx (170 lines) renders the knowledge-space adaptive assessment telemetry: session state, diagnosis, and the fringes.
- **Repo placement:** `apps/web/src/ui/KnowledgeSpaceHUD.tsx` over core `knowledge-space` (AdaptiveAssessmentSession, LearnerDiagnosis).
- **Rules:**
  - Session and diagnosis are both optional and nullable: the panel renders a meaningful empty state rather than crashing when assessment has not started.
  - Inner fringe (frontier retention) and outer fringe (proximal readiness) render from the diagnosis; entropy-based uncertainty tracking comes from the session.
  - domainTitle and totalDomainItems give the panel its frame.
  - The header cites Doignon and Falmagne 1985 and 1999 and Falmagne and Doignon 1988 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Null session and diagnosis render the empty state.
  - [ ] Fringe counts trace to the diagnosis, never recomputed.
- **Baseline:** [x] Implemented: `apps/web/src/ui/KnowledgeSpaceHUD.tsx` shipped.
- **Dependencies:** DISC-665, DISC-670.
- **Notes:** Fringes are the KST family doctrine rendered visually: what you retain and what you are ready for, side by side.

### PLAT-1373 System dynamics HUD contract

- **What it does:** SystemDynamicsHUD.tsx (238 lines) renders the systems-thinking evaluation: maturity tier, archetypes, and loop analysis.
- **Repo placement:** `apps/web/src/ui/SystemDynamicsHUD.tsx` over core `system-dynamics` (SystemsDynamicsEvaluation, SystemsMaturityTier, SystemsArchetype).
- **Rules:**
  - Maturity tiers map through MATURITY_CONFIG keyed on the core union; every tier has exactly one label, tone, and description.
  - canonicalArchetype is optional context naming the archetype the scenario teaches.
  - scenarioTitle is required; metrics render from the evaluation only.
- **Acceptance:**
  - [ ] Every core maturity tier has a configured label and description.
  - [ ] The panel renders without canonicalArchetype.
- **Baseline:** [x] Implemented: `apps/web/src/ui/SystemDynamicsHUD.tsx` shipped.
- **Dependencies:** PLAT-1367, DISC-338.
- **Notes:** Same Record-keyed-on-union discipline as the other HUDs: core grows, the UI must name the new tier.

### PLAT-1374 Cognitive load meter contract

- **What it does:** CognitiveLoadMeter.tsx (138 lines) renders the compact cognitive load gauge with the flow zone.
- **Repo placement:** `apps/web/src/ui/CognitiveLoadMeter.tsx`.
- **Rules:**
  - totalLoad displays as a 0-to-100 percentage; the zone is one of underload, optimal_flow, or overload with fixed label, tone, bar color, and description (optimal flow reads: working memory bandwidth primed for long-term schema acquisition).
  - intrinsicLoad, germaneLoad, and extraneousLoad render the component breakdown when provided.
  - The recommendation string renders only when provided; variant selects glass or standard styling.
- **Acceptance:**
  - [ ] An overload zone renders its warning tone.
  - [ ] A missing recommendation renders no advice row.
- **Baseline:** [x] Implemented: `apps/web/src/ui/CognitiveLoadMeter.tsx` shipped.
- **Dependencies:** DISC-414, PLAT-1226.
- **Notes:** The meter is display-only: load estimation itself lives in the telemetry pipeline (DISC-799).

### PLAT-1375 Telemetry HUD family pattern

- **What it does:** The HUD components in apps/web/src/ui share one architectural pattern worth pinning as its own rule set.
- **Repo placement:** `apps/web/src/ui/*HUD.tsx` and companions (PLAT-1346, 1349 through 1353, 1361, 1363, 1366 through 1374).
- **Rules:**
  - Core computes, the HUD displays: every score, tier, band, and verdict arrives as a core evaluation type; components never re-derive metrics.
  - Enum exhaustiveness by construction: tier and verdict configs are Records keyed on the core union, so a new core value fails type-check until the UI names it.
  - Context fields are optional, metrics are not: scenario and passage titles degrade gracefully; evaluation props are required.
  - Kit-first composition: Badge, Panel, ProgressBar, and StatCard provide the chrome; bespoke styling is the exception.
  - Framework citations live in file headers as the repo's own notes and are recorded in this spec as descriptive facts only.
- **Acceptance:**
  - [ ] No HUD file contains a scoring formula.
  - [ ] Adding a value to a core tier union breaks the web type-check until the HUD config names it.
- **Baseline:** [x] Implemented: the pattern holds across the HUD files grounded in PLAT-1346 through PLAT-1374.
- **Dependencies:** PLAT-994, DISC-792, PLAT-1226.
- **Notes:** This entry is the family contract; individual HUD entries pin the per-component specifics.
