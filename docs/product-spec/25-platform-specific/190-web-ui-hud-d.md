# Platform UI: web HUDs D (dual coding, page header, prototype-exemplar, bento, related panel)

Grounded in `apps/web/src/ui/{DualCodingHUD,PageHeader,PrototypeExemplarHud,Bento,RelatedPanel}.tsx` (read this session).

### PLAT-1361 Dual coding HUD contract

- **What it does:** DualCodingHUD.tsx (288 lines) renders the dual-coding and multimedia compliance panel: channel balance, memory multiplier, and the CTML audit.
- **Repo placement:** `apps/web/src/ui/DualCodingHUD.tsx` over core multimodal dual-coding-engine (DualCodingMetrics, MayerComplianceAudit).
- **Rules:**
  - The panel visualizes verbal versus non-verbal channel balance, the additive memory multiplier (documented range 1.25x to 2.35x), the CTML audit score, spatial contiguity with split-attention detection, and referential connectivity density, all from the core metrics.
  - Compliance findings render from MayerComplianceAudit; the HUD adds no rules of its own.
  - The header cites Paivio's dual coding and Mayer 2014 CTML as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Every displayed metric traces to the core metrics or audit prop.
  - [ ] A split-attention finding renders as a warning, not a pass.
- **Baseline:** [x] Implemented: `apps/web/src/ui/DualCodingHUD.tsx` shipped.
- **Dependencies:** PLAT-1346, DISC-414.
- **Notes:** Split-attention detection surfaces as telemetry because it is a design defect in the material, not a learner failure.

### PLAT-1362 Page header contract

- **What it does:** PageHeader.tsx (29 lines) is the consistent page title row every page starts with.
- **Repo placement:** `apps/web/src/ui/PageHeader.tsx`.
- **Rules:**
  - One h1 per page carrying an optional leading icon; the subtitle is one calm sentence on what the page is for.
  - Page-level actions wrap below the title on phones through the flex-wrap layout.
  - The subtitle clamps to max-w-prose so explanatory lines stay readable.
- **Acceptance:**
  - [ ] Every page renders exactly one PageHeader h1.
  - [ ] Actions wrap without overlapping the title on narrow screens.
- **Baseline:** [x] Implemented: `apps/web/src/ui/PageHeader.tsx` shipped.
- **Dependencies:** PLAT-1348.
- **Notes:** Twenty-nine lines enforcing one rule: every page announces itself the same way.

### PLAT-1363 Prototype-exemplar HUD contract

- **What it does:** PrototypeExemplarHud.tsx (289 lines) renders the categorization evaluation panel with its maturity bands.
- **Repo placement:** `apps/web/src/ui/PrototypeExemplarHud.tsx` over core CategorizationEvaluation.
- **Rules:**
  - Maturity bands map from the core union through BAND_CONFIG: dual_model_theorist (success), boundary_tracer (accent), typicality_sensate (warning), each with a fixed label and description; an unmapped band fails type-check.
  - The top band's description commits the pedagogy: ratings, transfer, and response choices captured by a formal representation, predicting where prototype and exemplar accounts split and self-testing on exactly those items.
  - setTitle is required context; metrics render from the evaluation only.
- **Acceptance:**
  - [ ] Every core maturity band has a configured label, tone, and description.
  - [ ] The panel renders no number absent from the evaluation.
- **Baseline:** [x] Implemented: `apps/web/src/ui/PrototypeExemplarHud.tsx` shipped.
- **Dependencies:** DISC-819, DISC-727.
- **Notes:** Band descriptions teach the next rung, not just name the current one.

### PLAT-1364 Bento layout kit contract

- **What it does:** Bento.tsx (81 lines) is the bento layout kit: a 12-column container-query grid with sized tiles.
- **Repo placement:** `apps/web/src/ui/Bento.tsx` over the .bento styles in globals.css.
- **Rules:**
  - Tiles reflow by the width of the pane they sit in (container queries), so the same markup works in the phone shell, a tablet, and a wide desktop.
  - DOM order is reading and tab order; size classes change shape only, never order.
  - Sizes are exactly stat (one of three small tiles), sm (third), md (half), lg (two thirds); tall spans two rows in wide containers; hero marks the one tile the eye should land on with a quiet permanent accent wash.
  - Tiles render as section, div, or article through the as prop.
- **Acceptance:**
  - [ ] Reordering sizes never reorders the DOM.
  - [ ] At most one hero tile per grid by convention.
- **Baseline:** [x] Implemented: `apps/web/src/ui/Bento.tsx` shipped.
- **Dependencies:** PLAT-1226, PLAT-1225.
- **Notes:** Container queries are the point: the tile asks how wide its pane is, not how wide the window is.

### PLAT-1365 Related panel contract

- **What it does:** RelatedPanel.tsx (105 lines) renders related content from the on-device embeddings index: cosine top-K across every knowledge surface.
- **Repo placement:** `apps/web/src/ui/RelatedPanel.tsx` over apiSend from lib/transport.
- **Rules:**
  - The panel never blocks the host page: it fetches after render and shows a calm hint when the index has not been built yet.
  - Hits carry kind, refId, title, href, and score; kinds map through the fixed label set (Note, Card, Lesson, Highlight, Journal, Reading, Idea, Mind map, Canvas, Palace, Goal, and friends).
  - Navigation goes through the app router to the hit's href; scoring stays server-side (PLAT-1318 embeddings).
- **Acceptance:**
  - [ ] A missing index renders the hint and the host page renders fully.
  - [ ] An unknown kind falls back without crashing.
- **Baseline:** [x] Implemented: `apps/web/src/ui/RelatedPanel.tsx` shipped.
- **Dependencies:** PLAT-1318, PLAT-946.
- **Notes:** Relatedness is on-device by design: the embeddings index never leaves the learner's machine.
