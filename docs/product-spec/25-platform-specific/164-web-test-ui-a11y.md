# Web test contracts: accessibility, token contrast, UI components, threshold and ingest studios

Grounded in `apps/web/tests/{a11y-compliance,token-contrast,ui-components,threshold-studio-integration,universal-ingest-studio-integration}.test.ts` (read this session).

### PLAT-1225 Accessibility compliance contract

- **What it does:** tests/a11y-compliance.test.ts (496 lines) pins the accessibility primitives: focus trap, live announcements, visually-hidden content, keyboard navigation groups, accessible flashcards, modal, skip link, and icon buttons.
- **Repo placement:** `apps/web/tests/a11y-compliance.test.ts` over the a11y component set (FocusTrap, LiveAnnouncerProvider, LiveRegion, VisuallyHidden, KeyboardNavGroup, AccessibleFlashcard, Modal, SkipLink, IconButton) via renderToStaticMarkup.
- **Rules:**
  - FocusTrap confines tab order; LiveRegion announces through the provider.
  - VisuallyHidden renders screen-reader-only content; SkipLink and IconButton carry their accessible names.
  - All assertions run on static markup, so no browser APIs are required (PLAT-987).
- **Acceptance:**
  - [ ] Each primitive renders its pinned roles, labels, and aria attributes.
- **Baseline:** [x] Implemented: `apps/web/tests/a11y-compliance.test.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** At 496 lines this is the web layer's largest UI contract suite; a11y regressions fail here before any manual audit.

### PLAT-1226 Token contrast gate contract

- **What it does:** tests/token-contrast.test.ts (302 lines) pins the token contrast gate: it parses globals.css, resolves the OKLab color-mix ramp like the CSS engine, and asserts WCAG AA 4.5:1 for every semantic text token on its surfaces.
- **Repo placement:** `apps/web/tests/token-contrast.test.ts`, source-only over `apps/web/app/globals.css` (the header cites docs/ui-design-signature.md section 3.1 and ui-ux-next-plan.md Phase 1 as the repo's own plan references).
- **Rules:**
  - The check covers light mode, dark mode for all six palettes, and e-ink mode.
  - It is the regression lock: reintroducing a failing ramp step fails the suite loudly.
  - The OKLab resolution mirrors the CSS engine's math, not an approximation.
- **Acceptance:**
  - [ ] Every semantic text token reaches 4.5:1 on every surface in every mode.
- **Baseline:** [x] Implemented: `apps/web/tests/token-contrast.test.ts` shipped.
- **Dependencies:** PLAT-1225.
- **Notes:** Contrast is enforced as math over the stylesheet, not by eyeballing screenshots.

### PLAT-1227 UI components core wiring contract

- **What it does:** tests/ui-components.test.ts (197 lines) pins that the UI component layer wires to the real core engines: generation, metacognition, feynman, interleaving, and dualcoding.
- **Repo placement:** `apps/web/tests/ui-components.test.ts` over `@learning-hub/core/{generation,metacognition,feynman,interleaving,dualcoding}` and the components that render them.
- **Rules:**
  - Components consume core results directly: createGenerationLadder, calculateBrierScore, calculateMetacognitiveBias/Report, computeReadability, evaluateFeynmanExplanation, computeInterleavingSchedule, calculateDualCodingRetention, recommendDualCodingPrompt.
  - No web-side reimplementation of engine math.
- **Acceptance:**
  - [ ] Rendered values come from the core engines' outputs on pinned inputs.
- **Baseline:** [x] Implemented: `apps/web/tests/ui-components.test.ts` shipped.
- **Dependencies:** PLAT-982, DISC-338.
- **Notes:** This suite is the anti-drift lock between core pedagogy and what the user actually sees.

### PLAT-1228 Threshold studio contract

- **What it does:** tests/threshold-studio-integration.test.ts (115 lines) pins the Threshold Concepts & Liminal Space Navigation studio: benchmark concepts, boundary probes, and the HUD.
- **Repo placement:** `apps/web/tests/threshold-studio-integration.test.ts` over `src/server/handlers/threshold/route` (GET, POST) and `src/ui/ThresholdLiminalHUD`.
- **Rules:**
  - GET /api/threshold returns 200 with benchmark concepts and boundary probes.
  - POST drives the session through the handler surface (PLAT-1159).
  - ThresholdLiminalHUD renders via SSR (PLAT-987).
- **Acceptance:**
  - [ ] The GET response carries concepts and probes in the ok envelope.
- **Baseline:** [x] Implemented: `apps/web/tests/threshold-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1448 (canonical implementation entry).
- **Notes:** Boundary probes are how the studio tells "not yet learned" from "stuck on the threshold concept itself."

### PLAT-1229 Universal ingest studio contract

- **What it does:** tests/universal-ingest-studio-integration.test.ts (117 lines) pins the Universal Ingest Studio: multimodal ingest parses study notes into structured clozes and definitions.
- **Repo placement:** `apps/web/tests/universal-ingest-studio-integration.test.ts` over `src/server/handlers/ingest/multimodal/route` (POST).
- **Rules:**
  - Markdown notes with bold terms, anki-style cloze markers, and Q/A pairs parse into structured clozes and definitions.
  - The pinned fixture extracts the Neocortex cloze and the testing-effect Q/A from a cognitive-architecture note.
  - Ingest runs through the POST handler with no external services.
- **Acceptance:**
  - [ ] The fixture note yields its pinned clozes and definitions.
- **Baseline:** [x] Implemented: `apps/web/tests/universal-ingest-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1159, DISC-593.
- **Cross-references:** Test-side pair of PLAT-1406 (canonical implementation entry).
- **Notes:** Ingest is where external material enters the memory system; the parse contract is what keeps imported cards schedulable (DISC-330).
