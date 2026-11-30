# Platform UI: page-layer kit B and HUDs (chip picker, alert dialog, key metric row, element interactivity HUD, deliberate practice HUD)

Grounded in `apps/web/src/components/ui/{chip-picker,alert-dialog,key-metric-row}.tsx` and `apps/web/src/ui/{ElementInteractivityHUD,DeliberatePracticeHUD}.tsx` (read this session).

### PLAT-1426 Chip picker contract

- **What it does:** chip-picker.tsx (132 lines) is the clay-restyled choose-one-or-toggle chip row for the page layer.
- **Repo placement:** `apps/web/src/components/ui/chip-picker.tsx`.
- **Rules:**
  - Kit-izes five hand-rolled single-choice patterns found in the repo's audit (deck chips, provider grid, palette cards, identity-mode, world camera), recorded descriptively.
  - Semantics: a `role="radiogroup"` of `role="radio"` buttons in single mode (re-click does not un-choose, like real radios); a `role="group"` of `role="checkbox"` buttons in multiple mode, where `onChange` fires with the clicked value on every activation including deselect and the parent owns set state.
  - Buttons are natively tabbable and activate on Enter/Space; focus uses the accent ring with background offset recipe.
  - Motion is transform/opacity only: a 0.97 whileTap press scale, gated by `motionOK()`.
- **Acceptance:**
  - [ ] Single mode exposes radiogroup semantics; multiple mode exposes checkbox semantics.
  - [ ] Deselect in multiple mode still fires `onChange`.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/chip-picker.tsx` shipped.
- **Dependencies:** framer-motion; `@/lib/motion`.
- **Notes:** Arrow-key roving focus is documented as a possible non-breaking addition.

### PLAT-1427 Alert dialog contract

- **What it does:** alert-dialog.tsx (367 lines) is the clay-restyled shadcn-pattern confirmation gate for the page layer.
- **Repo placement:** `apps/web/src/components/ui/alert-dialog.tsx`.
- **Rules:**
  - Follows the shadcn composition convention: AlertDialog with open state, Trigger asChild, Content with a required sr-only title, Header with Title and Description, Footer with Cancel and Action (destructive variant supported).
  - The design-system kit in `src/ui` is untouched; the layers compose and pages may mix both.
- **Acceptance:**
  - [ ] The confirmation gate traps focus and closes on Cancel or Action.
  - [ ] Content requires the sr-only title prop.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/alert-dialog.tsx` shipped.
- **Dependencies:** radix-ui alert-dialog primitives.
- **Notes:** Composition examples live in the file header.

### PLAT-1428 Key metric row contract

- **What it does:** key-metric-row.tsx (76 lines) is the clay-restyled metric grid for the page layer: a semantic `dl` of label/value pairs.
- **Repo placement:** `apps/web/src/components/ui/key-metric-row.tsx`.
- **Rules:**
  - Kit-izes the FSRS metrics grid pattern (the settings page FSRS-6 Weight Optimizer card is the header's example), recorded descriptively.
  - Mobile-first: 2 columns at phone width, growing to the configured column count at `sm`.
  - Values render `tabular-nums` so number columns align while live values tick; values are preformatted by the caller (units, decimals, dashes).
  - Purely presentational with no client JS.
- **Acceptance:**
  - [ ] Metrics render as `dt`/`dd` pairs inside a `dl`.
  - [ ] The grid is 2-up on phone and N-up from `sm`.
- **Baseline:** [x] Implemented: `apps/web/src/components/ui/key-metric-row.tsx` shipped.
- **Dependencies:** the local `cn` helper.
- **Notes:** Caller owns value formatting.

### PLAT-1429 Element interactivity HUD contract

- **What it does:** ElementInteractivityHUD.tsx (319 lines) is the element interactivity and cognitive load HUD.
- **Repo placement:** `apps/web/src/ui/ElementInteractivityHUD.tsx`.
- **Rules:**
  - Props carry an `ElementCognitiveLoadBreakdown`, a `PaasInstructionalEfficiency`, the current `ScaffoldPhase`, and a chunking score from 0.0 to 1.0, typed from `@learning-hub/core/interactivity`.
  - The header cites Sweller 1988 and 2011 (CLT), Pollock et al. 2002 (3-phase isolated-elements scaffold), and Paas 1992 (2D instructional efficiency quadrant) as the repo's framework notes, recorded descriptively.
  - Purely presentational, following the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] Load breakdown, efficiency quadrant, phase, and chunking score render from props.
- **Baseline:** [x] Implemented: `apps/web/src/ui/ElementInteractivityHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/interactivity`; HUD pattern (PLAT-1375).
- **Notes:** Display counterpart of the element interactivity studio family.

### PLAT-1430 Deliberate practice HUD contract

- **What it does:** DeliberatePracticeHUD.tsx (266 lines) is the deliberate practice and progressive error recovery HUD.
- **Repo placement:** `apps/web/src/ui/DeliberatePracticeHUD.tsx`.
- **Rules:**
  - Props carry a `ZPDFrontierState`, an `ErrorTaxonomyBreakdown`, `DeliberateEffortMetrics`, and an optional `onTierSelect` callback taking a `PracticeDifficultyTier`, typed from `@learning-hub/core/deliberate`.
  - The header cites Ericsson 1993 and 2016, VanLehn 1990 (impasse-driven error taxonomy), and Keith and Frese 2008 (positive error climate) as the repo's framework notes, recorded descriptively.
  - Presentational apart from the tier-select callback, following the HUD family pattern (PLAT-1375).
- **Acceptance:**
  - [ ] Frontier, taxonomy, and effort metrics render from props.
  - [ ] `onTierSelect` fires with the chosen tier when provided.
- **Baseline:** [x] Implemented: `apps/web/src/ui/DeliberatePracticeHUD.tsx` shipped.
- **Dependencies:** `@learning-hub/core/deliberate`; HUD pattern (PLAT-1375); pairs with the deliberate practice studio (PLAT-1415).
- **Notes:** This HUD is the display counterpart of the studio in PLAT-1415.
