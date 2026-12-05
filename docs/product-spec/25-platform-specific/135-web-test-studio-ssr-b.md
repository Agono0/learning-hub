# Web test-encoded contracts: SSR studio surfaces (implementation intentions, inquiry, interactivity, interleaving, KST)

Grounded in `apps/web/tests/{implementation-intentions-integration,inquiry-studio-integration,interactivity-studio-integration,interleaving-studio-integration,knowledge-space-studio}.test.ts` (read this session).

### PLAT-1090 Implementation intentions studio contract

- **What it does:** tests/implementation-intentions-integration.test.ts (169 lines) pins the Implementation Intentions and Habit Formation studio: SSR rendering, navigation registration, and handler route behavior.
- **Repo placement:** `apps/web/tests/implementation-intentions-integration.test.ts` over the studio, its page, and route.
- **Rules:**
  - HUD, studio, and page render via SSR from the core engine's structures.
  - The studio is registered in navigation; unreachable studios fail.
  - The handler validates and processes through the core engine; the route is an adapter.
  - The structured if-then fields it manages align with the goals API contract (PLAT-1070).
- **Acceptance:**
  - [ ] Page renders from engine data.
  - [ ] Nav registration exists.
  - [ ] Handler round trip works.
- **Baseline:** [x] Implemented: `apps/web/tests/implementation-intentions-integration.test.ts` shipped.
- **Dependencies:** PLAT-1070, PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1407 (canonical implementation entry).
- **Notes:** The studio is the interactive front end of the same if-then data the goals API stores.

### PLAT-1091 Inquiry studio contract

- **What it does:** tests/inquiry-studio-integration.test.ts (154 lines) pins the Dual-Space Scientific Discovery and Inquiry studio, including `calculateInquiryMetrics`.
- **Repo placement:** `apps/web/tests/inquiry-studio-integration.test.ts` over the inquiry surfaces.
- **Rules:**
  - Metrics come from `calculateInquiryMetrics` in core; the studio displays computed hypotheses-versus-experiments movement, not stored scores.
  - SSR rendering covers the HUD and studio; the page wires them.
  - Handler behavior validates inputs and returns the shared envelope (PLAT-984).
  - The dual-space model (hypothesis space and experiment space) is the engine's; the UI mirrors it.
- **Acceptance:**
  - [ ] Metrics render from engine output.
  - [ ] Handler rejects invalid input with 400.
- **Baseline:** [x] Implemented: `apps/web/tests/inquiry-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1400 (canonical implementation entry).
- **Notes:** Dual-space structure is the research model; pinning metrics to the engine keeps the studio honest about what it measures.

### PLAT-1092 Element interactivity studio contract

- **What it does:** tests/interactivity-studio-integration.test.ts (68 lines) pins the Cognitive Load and Element Interactivity studio.
- **Repo placement:** `apps/web/tests/interactivity-studio-integration.test.ts` over the interactivity surfaces.
- **Rules:**
  - SSR rendering of the HUD and studio from core cognitive-load structures.
  - Element interactivity estimates come from the core engine; the UI never computes its own load scores.
  - The page wires the studio; nav registration is part of the reachable-feature contract (PLAT-1078 doctrine).
- **Acceptance:**
  - [ ] HUD renders engine load estimates.
  - [ ] Studio renders via SSR without crashing.
- **Baseline:** [x] Implemented: `apps/web/tests/interactivity-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1442 (canonical implementation entry).
- **Notes:** Load estimates guide content chunking; engine-sourced scores keep the guidance consistent across surfaces.

### PLAT-1093 Interleaving studio SSR contract

- **What it does:** tests/interleaving-studio-integration.test.ts (122 lines) pins the Rohrer-Taylor Interleaving HUD and Structural Invariance studio components via web SSR.
- **Repo placement:** `apps/web/tests/interleaving-studio-integration.test.ts` over the interleaving and structural-invariance components.
- **Rules:**
  - The HUD renders the interleaving schedule metrics from props; SSR output includes them.
  - Structural Invariance components render the calibrated plan comparators (interleaved versus blocked), matching the API contract (PLAT-1063).
  - Rendering is pure from props; no client-only computation appears in SSR output.
  - Schedule bounds shown (blocking factor) match the engine's bound.
- **Acceptance:**
  - [ ] HUD SSR includes schedule metrics.
  - [ ] Comparator metrics render for both orderings.
- **Baseline:** [x] Implemented: `apps/web/tests/interleaving-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1063, PLAT-987.
- **Notes:** The API and SSR suites pin the same schedule from both directions: what the route returns and what the user sees.

### PLAT-1094 Knowledge space studio contract

- **What it does:** tests/knowledge-space-studio.test.ts (206 lines) pins the Knowledge Space Theory studio handlers, grounded in the Doignon and Falmagne literature it cites.
- **Repo placement:** `apps/web/tests/knowledge-space-studio.test.ts` over the KST studio handlers.
- **Rules:**
  - KST handlers expose state assessment and fringe computation through the shared envelope; the math matches the host-parity suite (PLAT-1066).
  - Markovian adaptive testing behavior follows the cited Falmagne and Doignon basis; the suite pins the documented transitions.
  - FSRS-6 calibrated deck generation from KST states is covered: identified fringes become reviewable decks.
  - Invalid requests are 400 envelopes.
- **Acceptance:**
  - [ ] Assessment output matches the parity anchor.
  - [ ] A fringe generates a valid FSRS-6 deck.
- **Baseline:** [x] Implemented: `apps/web/tests/knowledge-space-studio.test.ts` shipped.
- **Dependencies:** PLAT-1066, DISC-330.
- **Cross-references:** Test-side pair of PLAT-1381 (canonical implementation entry).
- **Notes:** The deck-generation step is where assessment becomes practice; it is pinned so KST never becomes a read-only curiosity.
