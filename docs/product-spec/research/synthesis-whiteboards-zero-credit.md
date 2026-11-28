> BOOKKEEPING: whiteboard synthesis replacement, zero credit. MIT scope limited to the observed repo license.

# Research chunk: lane synthesis — whiteboards & diagramming (Excalidraw, tldraw, Miro, FigJam)

Scope: cross-product synthesis of the four assigned products. Every claim below is verified against the held per-product chunks (research-chunk-01-excalidraw.md, 148 lines; research-chunk-02-tldraw.md, 126 lines; research-chunk-03-miro.md, 133 lines; research-chunk-04-figjam.md, 120 lines — per-file `wc -l`, all retrieved 2026-11-29), which carry the full source URLs. No new product claims are introduced here; anything not in a held chunk is marked [U] or omitted.
Retrieval date: **2026-11-29**. Nothing executed or tested.

## License/terms posture per product (all at the quoted-evidence standard)

- Excalidraw: the repository LICENSE text is MIT, verified from the LICENSE file itself with quote (chunk 1, S1, https://github.com/excalidraw/excalidraw/blob/HEAD/LICENSE, retrieved 2026-11-29). The repo LICENSE does not automatically cover every docs page, template, library, font or asset: licensing of docs, libraries, templates, fonts and assets is not verified [U]. Whether to adopt Excalidraw source or its format is a decision for the owner with legal review.
- tldraw: custom "tldraw license" — development free, production requires a license key (trial/commercial/hobby+watermark), verified from the official license page with quotes (chunk 2, S1). Starter kits carry MIT LICENSE files in their own repos, verified per-repo (chunk 2, S3); the kit LICENSEs do not automatically cover docs pages, fonts or other assets, whose licensing is not verified [U]. Mechanics documented in official docs are referenceable as interaction patterns; embedding the SDK in production is a paid/watermarked decision. Any adoption of tldraw code, kits or SDK is a decision for the owner with legal review.
- Miro: commercial SaaS under the Miro Terms of Service; Section 2.9 quoted (no scraping/reverse engineering/source access); docs-only research (chunk 3, S16).
- FigJam: commercial SaaS under the Figma Terms of Service (effective 2026-03-11); Sections 2.2(i) and 2.8 quoted; docs-only research (chunk 4, S14).

## Mechanic-by-mechanic comparison (verified against held chunks)

### 1. Canvas and camera

- All four present an unbounded board with pan/zoom and a navigation aid; only tldraw documents the full camera contract: `{x, y, z}` with page point at viewport top-left = `(-x, -y)`, zoomSteps whose first/last values clamp zoom even unconstrained, constraint bounds with five fit modes and five behaviors settable per axis (chunk 2, Mechanic 1).
- Excalidraw documents the same conceptual split (scene vs viewport coords, `(-scrollX, -scrollY)` top-left) with conversion helpers; zoom min/max [U] (chunk 1, Mechanic 1).
- Miro documents input-mode separation (mouse vs trackpad vs touch, auto-detect) and minimap; limits [U] (chunk 3, Mechanic 1). FigJam: pages > sections hierarchy over the board; limits [U] (chunk 4, Mechanic 1).
- Miro and tldraw both handle the input-preference precedence question explicitly (user input mode beats wheelBehavior default in tldraw; per-user auto-switch in Miro).

### 2. Object model

- Excalidraw: flat elements array with a full documented attribute set (incl. `seed`, `version`/`versionNonce`, soft-delete `isDeleted`, `groupIds`, `boundElements`, host `customData`); frames with strict children-before-frame ordering and clipping rules, arrows exempt (chunk 1, Mechanics 2–3).
- tldraw: record store (shapes/pages/bindings/assets) with per-type `props` + host `meta` on every record type, ShapeUtil behavior classes, bindings as first-class records, schema validation and migrations (chunk 2, Mechanic 2).
- Miro: API-level contract — per-type `data` + `style`, shared `geometry {width, height, rotation}`, center-based `position {x, y, origin}`, `parent` with a documented 5000-item frame cap, width-XOR-height rule for stickies (chunk 3, Mechanic 2).
- FigJam: product-level objects (stickies with default author attribution, point/area text duality, elbow/straight connectors, tables with 500-cell import cap); no public object API in held sources [U] (chunk 4, Mechanic 2).
- Host-metadata attachment exists in three of four: Excalidraw `customData`, tldraw `meta`, Miro item fields; FigJam [U].

### 3. Collaboration

- All four are real-time multiplayer with cursor presence. Distinct, verified mechanics:
  - Excalidraw: end-to-end encryption with AES-GCM key in the URL hash; MIT socket.io room server; captureUpdate IMMEDIATELY/EVENTUALLY/NEVER undo semantics (chunk 1, Mechanic 6).
  - tldraw: authoritative server room (single TLSocketRoom per room rule), InMemory vs SQLite storage, hibernation session snapshots, presence customization incl. spectator-null, comments via a separately-permissioned object-store lane (read-only users can still comment), version-match deployment requirement (chunk 2, Mechanic 4).
  - Miro: role stack (visitor/guest/member; viewer/commenter/editor/owner/co-owner; space+board max-access resolution), presentation-integrated facilitation (timer, voting, private mode), unregistered-visitor edits unattributed in history (chunk 3, Mechanics 3, 5).
  - FigJam: ephemeral layer — cursor chat (live typing, 5-second linger, no log), stamps/emotes/high-fives, audio with captions, hidden-ballot voting; viewers keep a wide action list (comment, cursor chat, export selections, follow spotlight) (chunk 4, Mechanic 3).

### 4. Export

- Formats: Excalidraw — PNG/SVG/clipboard(png,svg,json)/.excalidraw JSON, programmatic with padding 10 default and quality 0.92 lossy-only (chunk 1, Mechanic 4). tldraw — SVG + PNG/JPEG/WebP, self-contained SVG pipeline (fonts/styles/media inlined), padding 'auto' 32px-then-trim, clamped oversized rasters, empty-selection error contract differs between SVG (undefined) and raster (throw) methods (chunk 2, Mechanic 5). Miro — JPG/vector PDF/SVG/CSV with plan-and-browser matrix, frames-as-PDF-pages in panel order, Vector-only clickable links, CSV without structure; explicit FAQ negatives (no PPT/PNG, no comments, no frame titles) (chunk 3, Mechanic 4). FigJam — PNG/JPG/PDF + CSV (stickies/tables, partial-table selection), background matrix per format, SVG absent with an official copy-to-Figma-Design workaround (chunk 4, Mechanic 5).
- Governance: Miro gates export behind owner content settings; FigJam allows viewers to copy/export selections; Excalidraw/tldraw are embedder-defined.

### 5. Templates

- Excalidraw: libraries (all MIT) installed by URL hash, English-only publishing guideline, ≥3-item libraries, grouped multi-element items (chunk 1, Mechanic 5).
- tldraw: MIT starter kits via CLI as project foundations; no in-app template gallery documented [U] (chunk 2, Mechanic 6).
- Miro: three creation paths (board/selection/scratch), notes excluded, personal/team/company scopes, per-team libraries, Miroverse community publishing (chunk 3, Mechanic 7).
- FigJam: in-file template picker inserting movable content, per-section templates, Community duplicate-snapshot model (no comments/history carry over; updates reach only new duplicates), custom templates paid-only with Professional 5-per-team cap and admin kill-switch (chunk 4, Mechanic 6).

### 6. Presentation

- Named presentation modes exist only in Miro (full presentation mode with join/decline modal, go-to-canvas intermission, handoff, presenter notes; chunk 3, Mechanic 5). FigJam offers spotlight with a few-second opt-out and ask-to-spotlight (chunk 4, Mechanic 4). tldraw offers camera constraints "for presentations" plus follow-user and spectator presence (chunk 2, Mechanic 7). Excalidraw offers view/zen modes and frames; named presentation mode [U] (chunk 1, Mechanic 7).
- Frames/sections as the presentation unit in three of four (Miro frames, FigJam sections/pages, Excalidraw frames); tldraw uses camera constraints/bounds instead.

### 7. Bilingual/i18n mechanics (type 13)

- Arabic UI: supported in tldraw (49 languages, automatic `dir: 'rtl'`, CSS logical properties; chunk 2, Mechanic 8) and Excalidraw (Arabic locale via Crowdin, RTL UI mirroring PR #1154; chunk 1, Mechanic 9). NOT supported in Miro (8 languages, English-stated fallback; chunk 3, Mechanic 8) or FigJam (7 languages, official Chrome machine-translation workaround with documented caveats; chunk 4, Mechanic 7).
- Fallback design: all four fall back to English; only tldraw documents the full resolution chain (exact → language-only → region defaults → en) and ICU MessageFormat with Arabic's six plural categories; Excalidraw documents current-then-fallback lookup in a custom ~100-line `t()`.
- Loading: tldraw loads locale files on demand and merges with English; Excalidraw bundles all locales to avoid a startup round-trip — the two poles of the tradeoff, both with official rationale.
- Content translation (not UI): only Miro documents AI bulk translation of board content (17 languages; Arabic inclusion [U]) (chunk 3, Mechanic 8).
- Community workflow: Excalidraw = Crowdin (PR sync, completion %, notifications); tldraw = Lokalise (details [U]). Translation memory/glossary specifics [U] for all four. Arabic search and Hijri: no evidence in any held chunk.

---

## Proposed place in our app — DESIGN ONLY (synthesis-level, not sourced behavior, not built)

- Engine choice matrix (design): Excalidraw = repo source under a verified MIT LICENSE text (chunk 1, S1), with docs/templates/fonts/assets licensing unverified [U]; tldraw = strongest documented camera/sync/i18n contracts but license-gated in production; Miro/FigJam = mechanics reference only (their own terms forbid building competing products from the service — quoted clauses in chunks 3–4 — so borrow interaction patterns, not assets or code). Any engine adoption is a decision for the owner with legal review, not a research conclusion.
- Target feature stack for Learning Hub whiteboard, assembled from verified mechanics: tldraw-style camera constraints for lesson canvases; Excalidraw-style e2e share links for private student boards; Miro-style role stack (viewer/commenter/editor/owner) and frames-as-lesson-slides with per-frame presenter notes; FigJam-style ephemeral layer (cursor chat, stamps, hidden-ballot voting) for live classroom energy; object-store-lane-style comment permissions so read-only students can still ask questions.
- i18n target: Arabic-first-class — ICU messages, on-demand locale loading with English merge fallback, `dir`-driven RTL mirroring via CSS logical properties, Crowdin/Lokalise-style community pipeline; Miro/FigJam's unsupported-Arabic position is the market gap (verified in chunks 3–4).

## Acceptance criteria — UNEXECUTED (synthesis level; not tested)

1. Every adopted mechanic in the final design traces to a held chunk section (no mechanic without a chunk reference).
2. License gate: any production dependency on tldraw SDK has an explicit license decision recorded; any reuse of Excalidraw source carries MIT attribution; adoption of either is an owner decision after legal review, with docs/template/font/asset licensing tracked as [U] until verified.
3. The Arabic/RTL implementation meets the chunk-1/chunk-2 acceptance items (fallback, plural categories, mirroring) rather than the Miro/FigJam unsupported stance.
4. No asset, template content, or code from Miro/FigJam enters the repo; only interaction-pattern descriptions (consistent with their quoted terms clauses).

## Gaps / unknowns (explicit)

- All [U] items from chunks 1–4 stand (zoom limits, wire protocols, glossary/TM, Arabic search, Hijri, FigJam object API).
- This synthesis compares only the four assigned products; no claims about other whiteboard tools.
