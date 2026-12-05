# Platform UI: web HUDs and primitives C (info hint, technique audit, permission gate, generation matrix, apprenticeship)

Grounded in `apps/web/src/ui/{InfoHint,TechniqueAuditHUD,PermissionGate,GenerationMatrixHUD,CognitiveApprenticeshipHUD}.tsx` (read this session).

### PLAT-1356 InfoHint affordance contract

- **What it does:** InfoHint.tsx (104 lines) is the button-triggered hint bubble that retires title-attribute-only affordances.
- **Repo placement:** `apps/web/src/ui/InfoHint.tsx` over the kit IconButton.
- **Rules:**
  - Never hover-only and never opacity-only: the bubble opens on tap or click and on keyboard focus, because a hover tooltip is unreachable on touch.
  - The trigger is a real focusable button (kit IconButton sm), which grows to a 44px target on coarse pointers while staying compact in a text line.
  - Keyboard behavior: focus opens, Escape closes and returns focus to the trigger, Tab moves on; the bubble is non-interactive, stays open while focused, and closes on blur so it traps nobody.
  - Wiring: aria-expanded on the trigger, and aria-describedby points at the bubble while open so screen readers read the hint on demand.
  - Motion is a single fast fade; placement is top or bottom with bottom the default.
- **Acceptance:**
  - [ ] The bubble opens on keyboard focus without a click.
  - [ ] Escape returns focus to the trigger.
  - [ ] No title attribute carries the hint text.
- **Baseline:** [x] Implemented: `apps/web/src/ui/InfoHint.tsx` shipped.
- **Dependencies:** PLAT-1226, PLAT-1225.
- **Notes:** The header names this the kit replacement for invisible title affordances, recorded descriptively; the behavior is the accessibility contract.

### PLAT-1357 Technique audit HUD contract

- **What it does:** TechniqueAuditHUD.tsx (226 lines) renders the difficulty-audit report: spacing, interleaving, and difficulty verdicts with tones.
- **Repo placement:** `apps/web/src/ui/TechniqueAuditHUD.tsx` over core DifficultyAuditReport (the audit computed in DISC-806).
- **Rules:**
  - Every verdict level maps to exactly one tone in VERDICT_TONE: failure-family verdicts (massed, blocked, fluency_trap, high) render danger, middling ones (mostly_blocked, mixed, moderate, elevated) render warning, healthy ones (spaced, interleaved, difficulty_healthy, well_spaced, well_interleaved, low) render success, daily_grind renders info, and no_data renders faint.
  - tone() falls back to the no_data tone for an unknown level, so a new core verdict degrades to neutral rather than crashing or lying.
  - The HUD renders the report; the audit numbers come from the shared repo pipeline.
- **Acceptance:**
  - [ ] An unknown verdict string renders the no_data tone.
  - [ ] A massed verdict renders the danger tone.
- **Baseline:** [x] Implemented: `apps/web/src/ui/TechniqueAuditHUD.tsx` shipped.
- **Dependencies:** DISC-806, PLAT-1348.
- **Notes:** The fallback rule matters: audits evolve faster than UIs, and a new verdict must never render as success by accident.

### PLAT-1358 PermissionGate affordance contract

- **What it does:** PermissionGate.tsx (88 lines) is the reusable "this needs a capability" wrapper for features that only work with an OS or browser permission.
- **Repo placement:** `apps/web/src/ui/PermissionGate.tsx` over core PERMISSION_CATALOG and isSettled with the usePermissionSnapshot and useRequestPermission hooks.
- **Rules:**
  - Renders children when the permission is granted or unsupported; otherwise shows one calm, honest line.
  - While the OS can still prompt, the gate shows a Grant button wired to useRequestPermission; once denied (settled), it shows step-by-step guidance linked to the Permission Center instead of another prompt attempt.
  - The header records the bug class it kills: the silent failure where a toggle flips but nothing ever delivers, fixed at the Settings Reminders and Push call sites, recorded descriptively.
  - A locally granted session (grantedLocally) renders children immediately without waiting for the next snapshot.
- **Acceptance:**
  - [ ] A granted permission renders children and no gate.
  - [ ] A settled denial renders guidance with a Permission Center link, not a Grant button.
- **Baseline:** [x] Implemented: `apps/web/src/ui/PermissionGate.tsx` shipped.
- **Dependencies:** PLAT-1316, PLAT-1348, PLAT-1254.
- **Notes:** One gate per capability means the prompt-or-guidance decision lives in exactly one component.

### PLAT-1359 Generation matrix HUD contract

- **What it does:** GenerationMatrixHUD.tsx (251 lines) renders the generation-effect ladder: four tiers of generation tasks with attempt submission and evaluation.
- **Repo placement:** `apps/web/src/ui/GenerationMatrixHUD.tsx` over core GenerationLadder and GenerationEvaluationResult.
- **Rules:**
  - The four tiers are exactly stem_completion (Tier 1), semantic_anagram (Tier 2), reverse_query (Tier 3), and analogy_synthesis (Tier 4), each with a fixed tone and label.
  - Attempts submit through the onSubmitAttempt callback; the component manages the submitting state so double submission cannot fire.
  - Evaluation results render from the returned GenerationEvaluationResult; onAdvanceTier is optional and appears only after a successful evaluation.
  - Token selection state stays local; nothing persists from this component.
- **Acceptance:**
  - [ ] A second submit while one is in flight is impossible.
  - [ ] Advance appears only with a successful evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/ui/GenerationMatrixHUD.tsx` shipped.
- **Dependencies:** PLAT-1352, DISC-414.
- **Notes:** The tier Record keyed on the core union means a fifth core tier fails type-check until the UI names it, same discipline as PLAT-1352.

### PLAT-1360 Cognitive apprenticeship HUD contract

- **What it does:** CognitiveApprenticeshipHUD.tsx (198 lines) renders the cognitive apprenticeship stages and the legitimate peripheral participation trajectory.
- **Repo placement:** `apps/web/src/ui/CognitiveApprenticeshipHUD.tsx` over core `apprenticeship` (ApprenticeshipStage, ApprenticeshipMetrics, ParticipationLevel).
- **Rules:**
  - The six stages render in fixed order with fixed labels: Modeling (observe expert think-aloud traces), Coaching (guided hints and diagnostic prompts), Scaffolding (structured problem decompositions), Articulation (extract and verbalize tacit heuristics), Reflection (contrast novice and expert models), Exploration (autonomous problem formulation).
  - Stage selection is opt-in through onSelectStage; the current stage always renders distinctly.
  - Metrics render from ApprenticeshipMetrics; participation levels map through a fixed Record.
  - The header cites Collins et al. 1989 and Lave and Wenger 1991 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The six stages render in the documented order.
  - [ ] Clicking a non-current stage fires onSelectStage with that stage.
- **Baseline:** [x] Implemented: `apps/web/src/ui/CognitiveApprenticeshipHUD.tsx` shipped.
- **Dependencies:** PLAT-1352, DISC-338.
- **Notes:** Stage labels carry their descriptions inline, so the panel teaches the framework while showing progress.
