# Platform UI: web HUDs and primitives A (fluency, inkpad, button, inquiry, epistemic network)

Grounded in `apps/web/src/ui/{RepresentationalFluencyHUD,InkPad,Button,InquiryHUD,EpistemicNetworkHUD}.tsx` (read this session).

### PLAT-1346 Representational fluency HUD contract

- **What it does:** RepresentationalFluencyHUD.tsx (255 lines) renders the multi-representational fluency panel: active modality, session metrics, and the fluency tier.
- **Repo placement:** `apps/web/src/ui/RepresentationalFluencyHUD.tsx` over core `representation` (RepresentationModality, RepresentationalSessionMetrics, evaluateRepresentationalFluencyTier).
- **Rules:**
  - The tier verdict computes in core through evaluateRepresentationalFluencyTier; the HUD renders it, never recomputes.
  - Modality icons map one-to-one from a fixed lucide set; an unknown modality gets no invented icon.
  - Metrics render from RepresentationalSessionMetrics as delivered; no client-side re-aggregation.
  - The header cites Ainsworth 1999 and 2006 (DeFT), Lesh 1987, and Goldstone 2005 (concreteness fading) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The displayed tier equals the core evaluation for the same metrics.
  - [ ] Every rendered metric traces to the metrics prop.
- **Baseline:** [x] Implemented: `apps/web/src/ui/RepresentationalFluencyHUD.tsx` shipped.
- **Dependencies:** PLAT-1228, DISC-414.
- **Notes:** Kit-first: the panel composes Badge, Panel, and ProgressBar from the UI kit rather than bespoke styling.

### PLAT-1347 InkPad handwriting canvas contract

- **What it does:** InkPad.tsx (262 lines) is the shared HTML5 canvas handwriting and sketching component used by handwritten review and sketch surfaces.
- **Repo placement:** `apps/web/src/ui/InkPad.tsx`.
- **Rules:**
  - Touch, mouse, and stylus all draw through pointer events with high-DPI scaling.
  - Stroke history supports undo; pen widths are exactly Fine 2, Medium 4, Thick 8; colors come from the fixed six-color palette.
  - Export is PNG via data URL through onChange; readOnly disables input while still rendering initialDataUrl.
  - Strokes persist as data URLs so attempt images flow into the cardAttemptImages store (DISC-829).
- **Acceptance:**
  - [ ] Undo removes exactly the last stroke.
  - [ ] A readOnly pad renders its initial image and accepts no input.
- **Baseline:** [x] Implemented: `apps/web/src/ui/InkPad.tsx` shipped.
- **Dependencies:** DISC-829, PLAT-1226.
- **Notes:** One shared pad keeps every handwriting surface on the same stroke model instead of per-feature canvases.

### PLAT-1348 Button kit primitive contract

- **What it does:** Button.tsx (57 lines) is the app's one button: variants, loading, and icon slots over the global button styles.
- **Repo placement:** `apps/web/src/ui/Button.tsx` wrapping the global .btn, .btn-secondary, and .btn-ghost styles.
- **Rules:**
  - Variants are exactly primary (the one main action on screen), secondary (subdued fill plus hairline for the second through nth action), ghost (text-only tertiary), danger (destructive), and bare (layout-only; the caller's className supplies colors, for example per-grade fills on /review); the header cites the repo's DESIGN.md section 6, recorded descriptively.
  - loading shows a spinner and disables the button while an action runs.
  - Touch targets grow to 44px on coarse pointers through the global styles and the bare variant's pointer-coarse rule.
- **Acceptance:**
  - [ ] A loading button cannot be activated twice.
  - [ ] bare applies no colors of its own.
- **Baseline:** [x] Implemented: `apps/web/src/ui/Button.tsx` shipped.
- **Dependencies:** PLAT-1226.
- **Notes:** One primary per screen is a hierarchy rule the variant names make easy to audit.

### PLAT-1349 Scientific inquiry HUD contract

- **What it does:** InquiryHUD.tsx (201 lines) renders the scientific inquiry and dual-space discovery telemetry: hypothesis and experiment tracking with the composite discovery index.
- **Repo placement:** `apps/web/src/ui/InquiryHUD.tsx` over core `inquiry` (InquiryMetrics).
- **Rules:**
  - All metrics (the dual-search tracking, control-of-variables scoring, anomalous-data taxonomy, confirmation bias index, and composite SDI) come from core's InquiryMetrics; the HUD renders and never derives.
  - The active lab title is optional context, rendered only when provided.
  - The header cites Klahr and Dunbar 1988, Chen and Klahr 1999, Chinn and Brewer 1993, and Wason 1960 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every displayed score traces to the metrics prop.
  - [ ] The panel renders without an active lab title.
- **Baseline:** [x] Implemented: `apps/web/src/ui/InquiryHUD.tsx` shipped.
- **Dependencies:** PLAT-1346, DISC-414.
- **Notes:** Telemetry HUDs share one discipline: core computes, the HUD displays. That is what keeps the numbers identical across hosts.

### PLAT-1350 Epistemic network HUD contract

- **What it does:** EpistemicNetworkHUD.tsx (152 lines) renders the epistemic network panel: density, maturity score, and the two SVD coordinates.
- **Repo placement:** `apps/web/src/ui/EpistemicNetworkHUD.tsx`.
- **Rules:**
  - networkDensity accepts 0 to 1 or 0 to 100 and normalizes to a percent for display (values at or below 1 multiply by 100).
  - Maturity tone thresholds: 80 and above success (EXPERT SYNTHESIS), 60 to 79 accent (INTEGRATED SCHEMA), 40 to 59 warning, below 40 neutral.
  - dimension1Coord and dimension2Coord display as the Theory-versus-Practice and Metacognition-versus-Execution axes.
  - dominantConnection, centralHubCode, and interpretation have documented defaults so a partial analysis still renders a coherent panel.
- **Acceptance:**
  - [ ] A density of 0.42 and a density of 42 render identically.
  - [ ] A score of 79 shows the accent tier, not success.
- **Baseline:** [x] Implemented: `apps/web/src/ui/EpistemicNetworkHUD.tsx` shipped.
- **Dependencies:** PLAT-1349, DISC-665.
- **Notes:** Defaults for the interpretive strings keep the panel honest: it says something sensible or nothing, never garbage.
