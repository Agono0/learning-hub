# 02.34 Code block runtime and Mermaid details (full template entries)

**Status:** reachable - `packages/core/src/html-scan.ts` exists and the import graph reaches it; `packages/core/tests/html-scan.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 0599f25. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-02-blocks.md` (code block and Mermaid concepts, ideas).

These entries expand BLK-045 (code block with languages and Mermaid). Settings and editing are pinned in BLK-141 and BLK-296; Markdown mapping in BLK-164. This file owns the runtime: the highlighter registry, Mermaid rendering, and the output surfaces. All dependencies must be permissively licensed (LANES rule; Mermaid is MIT, highlighter choice verified at implementation).

### BLK-448 The syntax highlighting engine

- **Parent / sub-features:** BLK-045, BLK-141. Children: BLK-455.
- **What it does:** local, offline syntax highlighting.
- **Rules and edge cases:**
  1. Highlighting is fully local (BLK-141 rule 4's offline state, pinned); the engine bundles with the app, no CDN, no network (proposal; the BLK-428 dataset philosophy).
  2. Engine choice at implementation from permissively licensed options (proposal candidates: Shiki or Prism; license verified then; no paid dependency per LANES).
  3. Highlighting runs in a web worker (proposal; a 5,000-line highlight on the main thread freezes typing).
  4. The visible-window rule (BLK-141 rule 6, pinned) is implemented as worker jobs per viewport chunk, cached by content hash (proposal; re-typing re-highlights the changed chunk only).
  5. The engine's theme maps to the app's design tokens: the inherit setting follows the app theme (BLK-141 rule 1, pinned), with a token-mapped palette per light and dark (proposal; contrast per BLK-364's matrix).
- **Data:** the highlight cache (session-local).
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** web worker (new), token theme map (new), tests (new).
- **Dependencies:** BLK-045, BLK-141, BLK-364, BLK-455.
- **Acceptance:**
  - [ ] Worker-off-main-thread test.
  - [ ] Chunk cache test.
  - [ ] Theme token mapping test.
- **Test plan:** unit; performance.
- **Sources:** offline highlighting per BLK-141 rule 4 (verified); engine choice open per rule 2.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code stays LTR always (per the BLK-117 family, pinned).

### BLK-449 The language registry

- **Parent / sub-features:** BLK-448. Children: BLK-124 (alias family pinned), BLK-296 (picker pinned).
- **What it does:** which languages exist, how they load, how unknowns behave.
- **Rules and edge cases:**
  1. The registry ships a core set of 40 languages in the main bundle; the remaining engine languages lazy-load on first use (proposal; the bundle budget is 300 KB for highlighting, stated and measured).
  2. Language ids normalize through the alias table (BLK-124's family, pinned: `js` and `javascript` are one language).
  3. Unknown languages render plain and keep the typed label (BLK-141 rule 2, pinned); the label round-trips through export (BLK-164's family).
  4. `mermaid` is a registry language with a rendering side-effect (the BLK-450 family); it is not special-cased in the highlighter (proposal; it highlights as plain text in Source view).
  5. The registry lists its languages in the picker with search (BLK-296 rule 2, pinned); the full engine list is available, the core 40 pinned to the top (proposal).
- **Data:** the registry (code).
- **API and events:** none.
- **UI:** the picker ordering.
- **Repo placement:** core registry `packages/core/src/blocks/code-languages.ts` (new), tests (new).
- **Dependencies:** BLK-124, BLK-141, BLK-164, BLK-296, BLK-448.
- **Acceptance:**
  - [ ] Bundle budget test.
  - [ ] Alias normalization test.
  - [ ] Lazy-load test.
- **Test plan:** unit.
- **Sources:** proposal within BLK-141 and BLK-296 pins.
- **Baseline:** [ ] new.
- **Arabic and RTL:** language names stay LTR.

### BLK-450 The Mermaid renderer

- **Parent / sub-features:** BLK-045, BLK-141 rule 3. Children: BLK-451, BLK-452.
- **What it does:** Mermaid source renders as a diagram, locally.
- **Rules and edge cases:**
  1. The Mermaid library bundles locally (proposal; MIT licensed, verified against the LANES no-paid rule at implementation; no CDN per BLK-448 rule 1's posture).
  2. Rendering is async with a rendering state: the block shows a diagram skeleton while rendering (proposal; never a flash of raw source or a blank).
  3. Render is sandboxed: diagrams render as SVG with scripts stripped and `securityLevel` strict (proposal; Mermaid parses HTML labels, a stored XSS vector if naive; the sanitizer decision is tested, and `packages/core/src/html-scan.ts` is a scanner, not a sanitizer, per its own comment, so the SVG sanitize step is new code, coordinate).
  4. Source and Diagram views per BLK-141 rule 3 (pinned); the view choice is per block, session-local (proposal).
  5. Rendering re-runs on source change, debounced 500 ms after typing stops (proposal; per-keystroke Mermaid parses are expensive and error-noisy).
- **Data:** the view choice (session-local).
- **API and events:** none.
- **UI:** the skeleton, the view switch.
- **Repo placement:** web renderer (new), tests (new).
- **Dependencies:** BLK-045, BLK-141, BLK-451, BLK-452.
- **Acceptance:**
  - [ ] SVG sanitize test (script injection fixture).
  - [ ] Debounce test.
  - [ ] Skeleton state test.
- **Test plan:** unit; security fixtures.
- **Sources:** the Source and Diagram views per BLK-141 rule 3 (verified); sandboxing proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** diagram labels render as authored (Mermaid layout is direction-agnostic, documented).

### BLK-451 Mermaid errors and diagram interactions

- **Parent / sub-features:** BLK-450. Children: BLK-141 rule 3 (error state pinned).
- **What it does:** broken diagrams and working ones.
- **Rules and edge cases:**
  1. A parse or render error shows the source with the parser's message and line (BLK-141 rule 3, pinned: never a blank block); the message is Mermaid's own, quoted, not paraphrased (proposal; parser messages are precise, paraphrases are not).
  2. The error state keeps the last good render visible behind a "source has errors" banner when one exists (proposal; a transient typo must not vanish the diagram everyone was looking at).
  3. Diagram interactions: pan by drag, zoom by scroll and pinch, fit-to-block button, actual-size button (proposal; the diagram lives in a fixed-height viewport, 400 px default, resizable by the block's height handle).
  4. Large diagrams (over 500 nodes) render with a "simplified render" notice and interactivity intact (proposal; full-fidelity giant renders are a memory trap, the notice is honest).
  5. Clicking a diagram node with a Mermaid `click` directive does nothing in v1 (proposal; directives are stripped by the BLK-450 rule 3 sandbox, documented).
- **Data:** viewport size in props (proposal).
- **API and events:** none.
- **UI:** the banner, the viewport controls.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-141, BLK-364, BLK-450.
- **Acceptance:**
  - [ ] Error-with-last-good-render test.
  - [ ] Interaction test (pan, zoom, fit).
  - [ ] Click-directive stripping test.
- **Test plan:** UI tests.
- **Sources:** error display per BLK-141 rule 3 (verified); interactions proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the banner localizes.

### BLK-452 Mermaid theming and dark mode

- **Parent / sub-features:** BLK-450. Children: BLK-364 (contrast family pinned).
- **What it does:** diagrams match the app theme.
- **Rules and edge cases:**
  1. The block's theme setting (BLK-141 rule 1: inherit, light, dark) drives Mermaid's theme (pinned setting; mapping proposal: inherit follows the app theme live).
  2. The Mermaid theme config derives from design tokens (proposal; node backgrounds, borders and text map to the token palette, no hardcoded hex).
  3. Theme switches re-render open diagrams without losing viewport state (proposal; pan and zoom survive a theme flip).
  4. Contrast: token-mapped diagram colors pass the BLK-364 matrix in both themes (pinned standard, tested with the matrix's fixtures).
  5. Author-specified Mermaid theme directives in source are honored only in non-inherit modes (proposal; in inherit mode they are overridden, documented, because app-theme consistency wins).
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** web theme config (new), tests (new).
- **Dependencies:** BLK-141, BLK-364, BLK-450.
- **Acceptance:**
  - [ ] Live theme switch test.
  - [ ] Contrast matrix test.
  - [ ] Directive-override test.
- **Test plan:** unit; visual.
- **Sources:** theme setting per BLK-141 rule 1 (verified); mapping proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-453 Mermaid export and print

- **Parent / sub-features:** BLK-160 (contract pinned). Children: BLK-164 (source mapping pinned).
- **What it does:** diagrams across export surfaces.
- **Rules and edge cases:**
  1. Markdown export carries the fenced mermaid block (BLK-164's family, pinned; the source is the portable form).
  2. HTML export embeds the rendered SVG inline with the source in a details element (proposal; readers see the diagram, developers get the source).
  3. PDF export rasterizes the SVG at 2x (proposal; vector-in-PDF is fragile across viewers, raster is reliable; budget: under 2 seconds per diagram).
  4. Print renders per PDF rules (proposal; one pipeline, the BLK-424 family posture).
  5. A diagram that fails to render exports its source with the error noted in the manifest (proposal; the DBS-463 family honesty about what export could not do).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** exporters (new), tests (new).
- **Dependencies:** BLK-160, BLK-164, BLK-424, BLK-450, BLK-451.
- **Acceptance:**
  - [ ] SVG-in-HTML test.
  - [ ] Raster budget test.
  - [ ] Failed-render manifest test.
- **Test plan:** golden-file; performance.
- **Sources:** proposal extending BLK-160 and BLK-164.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rasterized diagrams render as composed.

### BLK-454 Code and diagram accessibility

- **Parent / sub-features:** BLK-107. Children: BLK-448, BLK-450.
- **What it does:** code blocks and diagrams for keyboard and reader users.
- **Rules and edge cases:**
  1. The code block's focus model follows BLK-296 rule 1 (pinned: Tab indents, Escape-then-Tab exits); the exit is discoverable via the block's hint text (proposal).
  2. Line numbers are presentation, excluded from the accessible text (proposal; readers announce code lines without number prefix noise).
  3. Mermaid diagrams expose their source as the accessible alternative: the diagram SVG is `aria-hidden` when the source is present, with a "diagram, source available" announcement (proposal; BLK-358 catalog row; auto-generated descriptions are out of scope for v1, documented).
  4. Diagram viewport controls are keyboard operable (zoom in, out, fit, actual size) (proposal).
  5. The copy action announces "code copied" (proposal; BLK-358 catalog row).
- **Data:** none.
- **API and events:** none.
- **UI:** announcements, hints.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-296, BLK-358, BLK-367, BLK-448, BLK-450, BLK-451.
- **Acceptance:**
  - [ ] Focus-exit discoverability test.
  - [ ] SVG-hiding and announcement test.
  - [ ] axe inclusion per BLK-367.
- **Test plan:** UI tests; axe.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [ ] new.
- **Arabic and RTL:** announcements localize; code remains LTR.

### BLK-455 Code block performance budgets

- **Parent / sub-features:** BLK-276 (budget family). Children: BLK-448, BLK-449.
- **What it does:** code blocks stay cheap at scale.
- **Rules and edge cases:**
  1. A page with 50 code blocks highlights all visible ones within 200 ms of first paint (proposal; worker parallelism per BLK-448 rule 3, CI-measured per BLK-115's philosophy).
  2. Typing in a code block re-highlights within 16 ms for blocks under 1,000 lines (proposal; chunk-local work only).
  3. Mermaid diagrams render within 1 second for typical diagrams (under 100 nodes) (proposal; CI-measured).
  4. Offscreen code blocks unmount their highlight layer, keeping the plain text (proposal; the BLK-112 family virtualization posture).
  5. The worker pool caps at 2 workers (proposal; highlighting never competes with editing for cores).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** web (new), performance tests (new).
- **Dependencies:** BLK-112, BLK-115, BLK-276, BLK-448, BLK-449, BLK-450.
- **Acceptance:**
  - [ ] First-paint budget test.
  - [ ] Typing budget test.
  - [ ] Worker cap test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-456 Code and diagram blocks on mobile

- **Parent / sub-features:** BLK-322 (mobile families pinned). Children: BLK-448, BLK-450.
- **What it does:** this file's runtime on touch devices.
- **Rules and edge cases:**
  1. Code blocks render fully on mobile with horizontal scroll when wrap is off (proposal; the BLK-322 family adaptation, code is the block where horizontal scroll is correct).
  2. The language picker and settings open as sheets (proposal; the BLK-322 sheet family).
  3. The copy action sits in the block toolbar with haptic confirmation where the platform offers it (proposal; BLK-358 announcement parity).
  4. Mermaid diagrams on mobile: pan and pinch per BLK-451 rule 3's touch variants; the viewport defaults to 300 px height on phones (proposal).
  5. Editing code on mobile keeps the software keyboard's symbol row accessible; no custom keyboard in v1 (proposal; documented limitation, code editing on phones is survival-mode by design).
- **Data:** none.
- **API and events:** none.
- **UI:** sheets, toolbar.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-322, BLK-358, BLK-448, BLK-450, BLK-451.
- **Acceptance:**
  - [ ] Scroll and wrap test.
  - [ ] Sheet test.
  - [ ] Pinch test.
- **Test plan:** UI tests.
- **Sources:** proposal extending BLK-322.
- **Baseline:** [ ] new.
- **Arabic and RTL:** sheets mirror; code stays LTR.

### BLK-457 Code block print rendering

- **Parent / sub-features:** BLK-424 (print family pinned). Children: BLK-448.
- **What it does:** code on paper.
- **Rules and edge cases:**
  1. Code prints with the light theme palette regardless of app theme (proposal; dark backgrounds on paper are ink-waste and smudge; the BLK-424 print-adjustment philosophy).
  2. Line numbers print when the block shows them (proposal; print matches the block's display settings).
  3. Long lines wrap in print regardless of the wrap setting (proposal; clipped code on paper is lost content, paper has no scroll).
  4. Page breaks avoid splitting a code block under 20 lines when possible (proposal; the print engine's keep-together pass, BLK-420's pagination family).
  5. The copy affordance and interactive chrome never print (proposal; the BLK-266 family print-chrome rule).
- **Data:** none.
- **API and events:** none.
- **UI:** print rendering.
- **Repo placement:** print stylesheet (new), tests (new).
- **Dependencies:** BLK-266, BLK-420, BLK-424, BLK-448.
- **Acceptance:**
  - [ ] Light-palette print test.
  - [ ] Forced-wrap test.
  - [ ] Keep-together test.
- **Test plan:** print rendering tests.
- **Sources:** proposal extending BLK-424.
- **Baseline:** [ ] new.
- **Arabic and RTL:** code prints LTR on any page direction.
