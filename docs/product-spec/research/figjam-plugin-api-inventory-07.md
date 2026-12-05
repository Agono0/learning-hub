> EVIDENCE: FigJam plugin API, docs only. Arabic text behavior unknown.

# Research chunk 07 — FigJam: plugin API node contracts

Lane: whiteboards & diagramming (mechanics research). Continuation item 2 of the approved whiteboard continuation (FigJam plugin-node contracts). Official Figma developer docs only. Nothing tested; no accounts; API contracts quoted as facts, no code copied. Arabic/RTL assessed for the PRODUCT where documented.
Dedup note: FigJam product mechanics (sections, templates, cursor chat, spotlight, export, language support) are in research-chunk-04-figjam.md (120 lines, held) and are not repeated here; this chunk covers only the official plugin-API object contracts.

## Terms/license header

- FigJam and the Figma plugin API are commercial SaaS under the Figma Terms of Service (effective 2026-03-11); the exact quoted clauses (Section 2.2(i) restrictions and Section 2.8) with URL are held in chunk 4, S14: https://www.figma.com/legal/tos/, retrieved 2026-11-29. Under those quoted restrictions this research references official documentation only; no scraping of the service, no reverse engineering, no asset or code copying.
- Licensing of the developer documentation pages themselves is not verified [U]. API signatures and enum values below are quoted as factual interface contracts, not as code reuse. Any implementation against this API is a decision for the owner with legal review.

## Sources

- S1: Working in FigJam, https://developers.figma.com/docs/plugins/working-in-figjam/, retrieved 2026-11-29.
- S2: Setting Editor Type, https://developers.figma.com/docs/plugins/setting-editor-type/, retrieved 2026-11-29.
- S3: figma global object (create* functions, editorType, mode), https://developers.figma.com/docs/plugins/api/figma/, retrieved 2026-11-29.
- S4: createSticky, https://developers.figma.com/docs/plugins/api/properties/figma-createsticky/, retrieved 2026-11-29.
- S5: createConnector, https://developers.figma.com/docs/plugins/api/properties/figma-createconnector/, retrieved 2026-11-29.
- S6: StickyNode, https://developers.figma.com/docs/plugins/api/StickyNode/, retrieved 2026-11-29.
- S7: ConnectorNode, https://developers.figma.com/docs/plugins/api/ConnectorNode/, retrieved 2026-11-29.
- S8: ConnectorEndpoint, https://developers.figma.com/docs/plugins/api/ConnectorEndpoint/, retrieved 2026-11-29.
- S9: ShapeWithTextNode, https://developers.figma.com/docs/plugins/api/ShapeWithTextNode/, retrieved 2026-11-29.
- S10: TableNode, https://developers.figma.com/docs/plugins/api/TableNode/, retrieved 2026-11-29.
- S11: CodeBlockNode, https://developers.figma.com/docs/plugins/api/CodeBlockNode/, retrieved 2026-11-29.
- S12: MediaNode, https://developers.figma.com/docs/plugins/api/MediaNode/, retrieved 2026-11-29.
- S13: StampNode, https://developers.figma.com/docs/plugins/api/StampNode/, retrieved 2026-11-29.
- S14: figma.timer, https://developers.figma.com/docs/plugins/api/figma-timer/, retrieved 2026-11-29.
- S15: Plugin API update introducing editorType (version-1-update-31, 2021-08-24), https://developers.figma.com/docs/plugins/updates/2021/08/24/version-1-update-31/, retrieved 2026-11-29.

## Mechanic 1 — Editor gating and manifest contract (S2/S3/S15)

- `editorType` is a required manifest field (required since the 2021-08-24 API update, S15); values: `figma`, `figjam`, `dev`, `slides`, `buzz`, in any combination except `dev` + `figjam` together, which is explicitly forbidden (S2).
- At runtime `figma.editorType` returns the current editor as a string; plugins branch on it (S2/S3). `figma.mode` separately reports context: `default`, `textreview`, `inspect`, `codegen`, `linkpreview`, `auth` (the last two are partner/Figma-owned only) (S3).
- Capability enforcement is manifest-driven: if `editorType` does not include `figjam`, the FigJam-only functions are unavailable: `figma.createSticky()`, `figma.createShapeWithText()`, `figma.createConnector()`, `figma.createCodeBlock()`, `figma.createGif()`, `figma.createTable(numRows, numColumns)`, and the entire `figma.timer` object with its events and properties (S1).

## Mechanic 2 — What plugins can and cannot do in FigJam files (S1)

- FigJam-only node types, creatable and modifiable only in FigJam: `StickyNode`, `ShapeWithTextNode`, `ConnectorNode`, `CodeBlockNode`, `MediaNode`, `TableNode`. In a Figma design file these types cannot be created but existing ones can be read and modified (S1).
- Read/modify-only in FigJam (never creatable via API): `BooleanOperationNode`, `StampNode`, `WidgetNode` (S1).
- Figma-design node types that the FigJam UI cannot create but the plugin API can create inside FigJam: `LineNode`, `PolygonNode`, `RectangleNode`, `SliceNode`, `StarNode`, `TextNode`, `VectorNode` (S1).
- Components: no `createComponent()`, no `combineAsVariants()` in FigJam; existing components from libraries or pasted designs are usable, and `InstanceNode`s of existing components can be created (S1).
- Styles: read-only in FigJam — no `createPaintStyle/TextStyle/EffectStyle/GridStyle` and none of the six `moveLocal*` management functions (S1).

## Mechanic 3 — Sticky node contract (S4/S6)

- Creation: `figma.createSticky()`; behavior documented as "similar to using the S shortcut followed by a click"; default size constant 240x240, parented under `figma.currentPage` (S4).
- Fields (S6): `type: 'STICKY'`; `text` is a `TextSublayerNode` (font must be loaded via `figma.loadFontAsync` before setting characters, S4); `authorVisible: boolean`; `authorName: string`; `isWideWidth: boolean` (wide rectangle vs square).
- Authorship mechanic (S6): "When created, a sticky's author will be set to the current user's name." — attribution is automatic and first-class in the data model, matching the product's show/hide authors feature (chunk 4).

## Mechanic 4 — Shape-with-text and code block contracts (S9/S11)

- `ShapeWithTextNode` (S9): `type: 'SHAPE_WITH_TEXT'`; `shapeType` is a 28-value enum spanning basic geometry (SQUARE, ELLIPSE, ROUNDED_RECTANGLE, DIAMOND, triangles, parallelograms, trapezoid, hexagon, chevron, pentagon, octagon, star, plus, arrows) and flowchart/system symbols (PREDEFINED_PROCESS, MANUAL_INPUT, DOCUMENT_SINGLE/MULTIPLE, ENG_DATABASE, ENG_QUEUE, ENG_FILE, ENG_FOLDER, INTERNAL_STORAGE, SUMMING_JUNCTION, OR, SHIELD, SPEECH_BUBBLE); `text` sublayer; `cornerRadius` readonly; `resize(width, height)` and `rescale(scale)`.
- `CodeBlockNode` (S11): `type: 'CODE_BLOCK'`; `code: string`; `codeLanguage` is a 17-value enum: TYPESCRIPT, CPP, RUBY, CSS, JAVASCRIPT, HTML, JSON, GRAPHQL, PYTHON, GO, SQL, SWIFT, KOTLIN, RUST, BASH, PLAINTEXT, DART. Created via `figma.createCodeBlock()`.

## Mechanic 5 — Connector contract: endpoints, magnets, line types (S5/S7/S8)

- Creation: `figma.createConnector()`; default width 200, parented under `figma.currentPage` (S5).
- `connectorLineType`: `ELBOWED | STRAIGHT | CURVED` (S7). Endpoints are a `ConnectorEndpoint` union of three forms (S8):
  1. Attached with magnet: `{endpointNodeId, magnet}` where magnet is `NONE | AUTO | TOP | LEFT | BOTTOM | RIGHT | CENTER`.
  2. Attached at fixed position: `{endpointNodeId, position: {x, y}}` relative to the node.
  3. Unattached, fixed to canvas: `{position: {x, y}}`.
- Magnet rules (S8): elbowed connectors may use all magnets except CENTER; straight connectors may use only CENTER or NONE; setting `position` automatically sets magnet NONE. Documented behavior change: "Starting in 2024, straight connectors will only be able to attach to CENTER and NONE magnets" (S8) — an official example of Figma evolving the wire contract under existing files.
- Other fields (S7): `text` and `textBackground` sublayers (connector labels), `cornerRadius` readonly, `connectorStartStrokeCap`/`connectorEndStrokeCap` (arrowheads), rotation in degrees (-180..180).
- Inverse links on every SceneNode (S7): `stuckNodes` (stamps, highlights and some widgets that were dragged onto the node) and `attachedConnectors` — the scene graph itself answers "what is attached to this node" without a spatial search.

## Mechanic 6 — Table, media, stamp, timer contracts (S10/S12/S13/S14)

- `TableNode` (S10): created via `figma.createTable(numRows, numColumns)`; `numRows`/`numColumns` readonly; `cellAt(row, col)` returns a `TableCellNode`; row/column ops: `insertRow/insertColumn` (before index), `removeRow/removeColumn`, `moveRow/moveColumn(from, to)`, `resizeRow/resizeColumn` — with the documented edge case "Rows cannot be resized to be smaller than their minimum size" (same for columns). TableNode's export surface includes animated `exportAsync` settings (MP4/GIF/WEBM) [observed on the TableNode page; whether animated export applies to other node types not verified — U].
- `MediaNode` (S12): `type: 'MEDIA'`; `mediaData: MediaData` readonly; `resize` and `resizeWithoutConstraints`; created via `figma.createGif()`. Internals of `MediaData` not expanded on the fetched page [U].
- `StampNode` (S13): `type: 'STAMP'`; `getAuthorAsync(): Promise<BaseUser | null>` — stamps carry author identity like stickies; stamps are the read/modify-only type that "sticks" to other nodes via `stuckNodes` (S1/S7).
- Timer (S14, FigJam-only): `figma.timer` exposes `remaining` (s), `total` (s), `state: STOPPED | PAUSED | RUNNING`, and `pause()/resume()/start(seconds)/stop()`. Semantics with edge cases: `start` on a running timer sets remaining to the new value and adjusts total by the delta; `start` also unpauses; `pause`/`resume`/`stop` are no-ops in the states where they do not apply; before first start, remaining and total are 0. Product-level: "The timer is visible to everyone with at least view access to the FigJam file" (S1).

## Mechanic 7 — Type 13: bilingual/i18n in the API contracts

- The node contracts carry no localization fields: text lives in plain `characters` on text sublayers with no direction/locale property in any fetched contract [U for RTL handling of Arabic text in stickies/connectors/code blocks]. Product UI language support (7 languages, no Arabic) is verified in chunk 4 and not repeated.

## Proposed place in our app — DESIGN ONLY (not sourced behavior, not built)

- Object taxonomy for the Learning Hub board (design): sticky with automatic author attribution and show/hide-author toggle; shape-with-text whose shape enum includes flowchart/system symbols for CS lessons; code block with a fixed language enum; table with cell addressing and min-size constraints; stamps as author-carrying reactions that bind to objects.
- Connector model (design): adopt the three-form endpoint union (magnet / fixed-on-node / free-canvas) plus the magnet matrix per line type; store inverse attachment links (`attachedConnectors`, `stuckNodes`) on objects so deletion/reattachment is O(1) and no spatial scan is needed.
- Classroom timer (design): replicate the timer state machine verbatim (STOPPED/PAUSED/RUNNING, start-adjusts-total, no-op guards) with the visibility rule "everyone with at least view access".
- Capability gating (design): the manifest-driven editorType model maps to per-surface feature flags in our API (lesson canvas vs homework review surface), with capabilities denied at the API layer, not just the UI.

## Acceptance criteria — UNEXECUTED (design review only)

1. The board data model includes author attribution on sticky-equivalent and stamp-equivalent objects, matching Mechanic 3/6.
2. Connector endpoints implement the three-form union and the straight-vs-elbowed magnet matrix, including the auto-NONE rule when a fixed position is set (Mechanic 5).
3. The activity timer implements the exact state machine and no-op edge cases from Mechanic 6.
4. Every surface-gated capability is enforced server-side per the editorType gating pattern (Mechanic 1).

## Gaps

- `MediaData` internals, `TableCellNode` contract, and `WidgetNode` API surface not fetched [U].
- `SectionNode` (shared Figma/FigJam) contract not covered this chunk [U].
- REST API equivalents of these node types (for server-side integrations) not covered [U].
- Animated exportAsync availability beyond TableNode [U].
- Arabic/RTL text handling inside API-created text sublayers [U].
