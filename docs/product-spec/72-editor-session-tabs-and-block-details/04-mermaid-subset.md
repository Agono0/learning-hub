# 72.4 The mermaid subset (AS BUILT)

**Status:** reachable - `apps/web/src/components/pages/editor/renderers/MermaidBlock.tsx` exists and the import graph reaches it; `packages/core/tests/blocks-mermaid-lite.test.ts` imports it; not driven in a browser.

Header: read at `origin/main` `16a06ea13e61649d8dfd4b29c2e7480225160483`. Files: `packages/core/src/blocks/mermaid-lite.ts` (472 lines), `apps/web/src/components/pages/editor/renderers/MermaidBlock.tsx` (246). Nothing was run.

### EDX-105 The mermaid subset grammar and its layout model

- **Status:** AS BUILT.
- **Parent / sub-features:** EDX. Siblings: EDX-101 to EDX-104, EDX-106. Children: none.
- **What it does:** Turns the text of a mermaid code block into a positioned diagram model, or into an explicit "unsupported" answer, without adding a dependency. Drawing that model as SVG is the renderer's job (OBX-104 rule 8 owns the plug and the fallback).
- **Rules and edge cases:**
  1. Two diagram families are read: a flow chart (`flowchart` or `graph`, with direction `TB`, `TD` as its alias, `BT`, `LR` or `RL`) and a sequence diagram (`sequenceDiagram`), matched by header regexes (`mermaid-lite.ts` lines 92 to 93, 433 to 462).
  2. Flow nodes accept `A`, `A[label]`, `A(label)`, `A{label}` and quoted labels, which makes three shapes: `rect`, `rounded` and `diamond` (lines 28 to 30, 124 to 146).
  3. Flow edges accept `A --> B`, `A -- text --> B`, `A -->|text| B`, `A -.-> B` and `A ==> B`, with three styles: solid, dotted and thick. Chains such as `A --> B --> C` are read as successive edges, and `;` separates several statements on one line (lines 147 to 254).
  4. A sequence diagram reads `participant A` and `participant A as Label`, registers an actor on first mention, and reads `A->>B`, `A-->>B`, `A->B` and `A-->B`, plus self messages `A->>A` (lines 60 to 84, 353 to 431).
  5. Everything outside the subset is reported, not guessed: class, state, gantt, pie, er, `note`, `loop`, `alt`, `subgraph` and styling all return `{ kind: 'unsupported', reason }` from a known list (`KNOWN_UNSUPPORTED`, lines 94 to 96, 460 to 463).
  6. The parser never throws. Any trouble degrades to unsupported, so the renderer can show the code with a note instead of breaking the page (stated in the file header and relied on by `MermaidBlock.tsx` lines 219 to 233).
  7. The output is a model with coordinates, not markup: `MermaidFlowchart` carries `nodes` (id, label, shape, x, y, w, h) and `edges` (from, to, label, style, points), and `MermaidSequence` carries actors (x, w) and messages (y, text, arrows) with a canvas width and height (lines 32 to 90).
  8. Layout is deterministic and dependency free: `layoutFlow` assigns ranks along the direction and centres each rank, and `parseSequence` stacks messages at a fixed step (lines 255 to 356, 357 to 431).
  9. Measuring counts code points, not UTF-16 units or bytes (`codePoints`, lines 97 to 101), so an Arabic or emoji label sizes correctly instead of twice.
  10. The renderer draws `role="presentation"` SVG scaled to the container width (`h-auto w-full`), edges with one shared arrow marker whose stroke width follows the style and whose dash pattern marks a dotted edge, and node labels with `unicodeBidi: 'plaintext'` (`MermaidBlock.tsx` lines 22 to 107, 109 to 210).
  11. The diagram container is `role="img"` with a translated label and `dir="ltr"`, because a diagram is notation, not prose. An unsupported diagram shows a translated note over the code in a `pre` with `dir="ltr"` (lines 212 to 246).
  12. Gap: no pan, zoom, click-through or export. The drawing is static SVG at a fixed 11px font, coloured only by `currentColor`.
  13. Gap: the layout is a simple rank and stack pass. Crossing edges are not minimised, long labels are not wrapped, and a very large diagram grows wide instead of scrolling inside a fixed box.
- **Data:** none persisted. The block stores only its code; the model is computed on every render and memoised on the meta (`MermaidBlock.tsx` lines 215 to 218).
- **API and events:** none.
- **UI:** the drawn diagram inside an inactive mermaid block in the live preview; the active block shows the raw fenced code instead (OBX-102).
- **Repo placement:** grammar and layout `packages/core/src/blocks/mermaid-lite.ts`; drawing `apps/web/src/components/pages/editor/renderers/MermaidBlock.tsx`. Tests: `packages/core/tests/blocks-mermaid-lite.test.ts` (118 lines), `apps/web/tests/editor-renderers.test.ts` (98).
- **Dependencies:** none at runtime, which is the point of the module. Consumed through the renderer contract in `editor/contract.ts` (OBX-104).
- **Acceptance:**
  - [ ] `flowchart LR` with three chained edges produces three nodes and three edges laid out left to right.
  - [ ] `A -.-> B` draws a dotted edge and `A ==> B` a thick one.
  - [ ] A `sequenceDiagram` with `participant A as Label` shows the label.
  - [ ] `gantt` returns unsupported with a reason and the block shows its code.
  - [ ] An Arabic node label is sized by code points, not UTF-16 units.
- **Test plan:** `packages/core/tests/blocks-mermaid-lite.test.ts` covers the grammar and the unsupported list; `editor-renderers.test.ts` covers the renderer set. Add a case for `;` separated statements and one for a self message.
- **Sources:** `mermaid-lite.ts` and `MermaidBlock.tsx` (read); the two test files (listed, not run).
- **Baseline:** [x] shipped on main at `16a06ea1`.
- **Arabic and RTL:** labels are measured in code points and drawn with `unicodeBidi: 'plaintext'`, so an Arabic label keeps its own order inside a left-to-right diagram. The diagram is never mirrored, because a flow direction is a graph property, not a text direction; the surrounding block still takes the page's direction.
