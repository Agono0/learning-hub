# Local Sync Spec Entries - HUDs A

Local-sync and device-discovery entries for the local-sync lane. Batch 173, file 1 of 3: the ui HUD second pass (first half). Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1351 AnalogicalTransferHUD contract

What it does: Real-time head-up display telemetry component for Analogical Transfer and Structure Mapping. Visualizes (header, recorded descriptively): the Gentner 1983 Systematicity Score on a 0 to 100 scale, among other telemetry.

Repo placement: `apps/web/src/ui/AnalogicalTransferHUD.tsx` (184 lines, 'use client').

Rules:

- HUD displays engine telemetry; no computation in the component.
- Systematicity score rendered on its recorded 0-100 scale.

Acceptance:

- [x] Telemetry-only analogical transfer HUD

Baseline: Implemented. AnalogicalTransferHUD shipped.

Dependencies: PLAT-1858 AnalogicalTransferStudio contract (the host studio).

Notes: The HUD/studio pattern: core computes, the studio orchestrates, the HUD displays.

### DISC-1352 ConceptInspectorHUD contract

What it does: Concept inspector HUD: prerequisite items (ConceptPrerequisiteItem with id) and concept telemetry, rendered with the standard lucide/cx kit (Activity, AlertTriangle, Compass, Layers, Sparkles, Zap).

Repo placement: `apps/web/src/ui/ConceptInspectorHUD.tsx` (263 lines, 'use client').

Rules:

- Prerequisite display is item-driven through the recorded type.

Acceptance:

- [x] Concept inspector HUD with typed prerequisites

Baseline: Implemented. ConceptInspectorHUD shipped.

Dependencies: knowledge-graph traversal PLAT-1834 (the prerequisite source).

Notes: Inspector surfaces what the traversal computes: what blocks what.

### DISC-1353 ConceptSchemaHUD contract

What it does: Concept schema HUD bound to core knowledge-graph types: SchemaRigorMetrics and SubsumptionRole from @learning-hub/core/knowledge-graph, rendered with the standard kit (AlertTriangle, Brain, CheckCircle2, GitBranch, Network, Sparkles).

Repo placement: `apps/web/src/ui/ConceptSchemaHUD.tsx` (198 lines, 'use client').

Rules:

- Display binds to core's SchemaRigorMetrics and SubsumptionRole types.

Acceptance:

- [x] Schema rigor HUD over core types

Baseline: Implemented. ConceptSchemaHUD shipped.

Dependencies: knowledge-graph core (the metrics source).

Notes: Type-driven display: when core's metrics change shape, this file's props change with them.

### DISC-1354 FadedScaffoldingHUD contract

What it does: Faded scaffolding HUD bound to the scaffolding engine's types: CognitiveLoadBreakdown, ScaffoldingStage and FadingStrategy from core, with the standard kit rendering.

Repo placement: `apps/web/src/ui/FadedScaffoldingHUD.tsx` (270 lines, 'use client').

Rules:

- Displays the engine's load breakdown, stage and fading strategy; no local load math.

Acceptance:

- [x] Scaffolding stage and load HUD over engine types

Baseline: Implemented. FadedScaffoldingHUD shipped.

Dependencies: DISC-1331 Worked example engine contract (the type source).

Notes: The learner-facing half of worked-example fading: which supports remain, and why.

### DISC-1355 PrototypeExemplarHud contract

What it does: Prototype/exemplar categorization HUD: renders the engine's CategorizationEvaluation through the kit's Badge, Panel, ProgressBar and StatCard, with a typed PrototypeExemplarHudProps.

Repo placement: `apps/web/src/ui/PrototypeExemplarHud.tsx` (289 lines, 'use client').

Rules:

- Consumes CategorizationEvaluation from core; pure display through kit primitives.

Acceptance:

- [x] Evaluation-driven categorization HUD

Baseline: Implemented. PrototypeExemplarHud shipped.

Dependencies: prototype-exemplar engine (PLAT-1840's session producer family); the kit.

Notes: Same evaluation type feeds the HUD, the studio and the migration-029 history ledger.

---

_Batch 173, file 1 of 3. Entries DISC-1351 through DISC-1355. Sources: apps/web/src/ui heads (AnalogicalTransferHUD.tsx, ConceptInspectorHUD.tsx, ConceptSchemaHUD.tsx, FadedScaffoldingHUD.tsx, PrototypeExemplarHud.tsx), 2026-11-29._
