# 02.21 Markdown exporter and importer internals (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/obsidian-inventory-11-editing-syntax.md` (Obsidian flavor specifics, verified where cited), `../research/logseq-inventory-01-outliner-block-references.md` (outliner Markdown concepts, ideas).

These entries specify the machinery behind BLK-160 to BLK-178: pipeline, envelope, flavors, escaping, reports and the round-trip harness. The per-type mapping entries own what each block becomes; this file owns how the conversion runs.

### BLK-318 Exporter pipeline

- **Parent / sub-features:** BLK-160. Children: BLK-319 to BLK-327.
- **What it does:** serializing a document to Markdown: walk, map, emit, report.
- **Rules and edge cases:**
  1. Stages: tree walk in document order, per-block mapping (the registry hooks, BLK-160), inline run serialization (marks per BLK-200 rule 6 order), line assembly with the whitespace rules (BLK-324), report collection (BLK-322) (proposal; stages are pure functions, tested per stage).
  2. The walker carries context: list depth, quote depth, flavor (BLK-321), so mappings are context-free functions of (block, context) (proposal).
  3. Every mapping may emit envelope items (BLK-320) and report entries (BLK-322); neither is optional bookkeeping, both are first-class outputs (proposal).
  4. The exporter never throws on content: an unmappable construct emits its best degradation plus a report entry (proposal; exports always finish, BLK-178's strictness levels decide the envelope verbosity, not failure).
- **Data:** none.
- **API and events:** `exportMarkdown(documentId, flavor)` (proposal, in core).
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/export/pipeline.ts` (new), tests per stage (new).
- **Dependencies:** BLK-003, BLK-160, BLK-200, BLK-320, BLK-321, BLK-322, BLK-324.
- **Acceptance:**
  - [ ] Stage tests with fixtures.
  - [ ] Never-throws test over the hostile corpus (BLK-220's corpus reused).
- **Test plan:** unit per stage.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** direction metadata flows into the envelope per BLK-320.

### BLK-319 Importer pipeline

- **Parent / sub-features:** BLK-160. Children: BLK-318.
- **What it does:** parsing Markdown into blocks: tokenize, build, normalize, report.
- **Rules and edge cases:**
  1. Stages: a Markdown parser (CommonMark-compliant library choice at implementation, `unknown` which, decision recorded as implementation choice constrained by rule 2) produces a syntax tree; the builder maps it to blocks per BLK-161 to BLK-177; normalization runs (BLK-200 rule 3 family); the report collects unrecognized constructs (proposal).
  2. The parser must be CommonMark-compliant with tables and strikethrough extensions (GFM), and the flavor layer (BLK-321) adds Obsidian constructs (wiki-links, highlights, comments, callouts) as pre or post processing, not a fork (proposal; a forked parser rots).
  3. Envelope items (BLK-320) found in the input restore their metadata (direction, language, block ids where present) and are consumed, not rendered (proposal).
  4. Import is forgiving: unrecognized Markdown stays as text content in the nearest sensible block with a report entry (BLK-178's levels, pinned).
- **Data:** none.
- **API and events:** `importMarkdown(text, flavor)` (proposal, in core).
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/import/pipeline.ts` (new), tests (new).
- **Dependencies:** BLK-160 to BLK-178, BLK-200, BLK-320, BLK-321.
- **Acceptance:**
  - [ ] CommonMark spec fixture subset passes (the relevant sections).
  - [ ] Envelope consumption tested.
- **Test plan:** unit fixtures including the CommonMark reference tests subset.
- **Sources:** Obsidian constructs per `obsidian-inventory-11-editing-syntax.md` (verified); pipeline design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic fixtures in every mapping's set.

### BLK-320 The envelope format

- **Parent / sub-features:** BLK-160. Children: BLK-318, BLK-319.
- **What it does:** HTML comments in the Markdown carry what Markdown cannot: direction, language, block ids, flavor-lossless data.
- **Rules and edge cases:**
  1. Form: an HTML comment immediately before the block it describes: `<!-- lh: {"dir":"rtl","lang":"ar","id":"blk_..."} -->` (proposal; JSON in a comment, one line, key order stable for diff-friendliness).
  2. Envelope is emitted only when the data differs from defaults (direction override set, language tag set, ids only in full-fidelity export, proposal; quiet documents stay clean).
  3. Strict flavors (BLK-178) drop the envelope entirely and count it in the report (proposal).
  4. The importer consumes known keys and preserves unknown keys back into the document model (forward compatibility, BLK-282 rule 3 pattern, proposal).
  5. Envelope data never affects rendering in other tools: it is a comment (proposal; the whole point).
- **Data:** envelope schema (versioned, `v` key) in core.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/export/envelope.ts` (new), tests (new).
- **Dependencies:** BLK-160, BLK-178, BLK-282, BLK-302, BLK-304, BLK-318, BLK-319.
- **Acceptance:**
  - [ ] Emission-only-when-needed tested.
  - [ ] Unknown-key preservation round-trip tested.
  - [ ] Stable key order tested (byte-stable output).
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the envelope is where RTL and Arabic metadata survives the trip.

### BLK-321 Flavor definitions as data

- **Parent / sub-features:** BLK-178. Children: BLK-318, BLK-319.
- **What it does:** each supported flavor is a data record the pipelines read.
- **Rules and edge cases:**
  1. Flavors: `commonmark`, `gfm`, `obsidian` (proposal set; the flavor record lists supported constructs per mapping area: tables, strikethrough, task lists, highlights, wiki-links, callouts, footnotes, comments).
  2. A mapping that needs an unsupported construct degrades per its BLK-161 to BLK-177 entry's fallback and reports it (BLK-322) (proposal; the flavor record drives degradation, no per-flavor code branches outside the record's readers).
  3. The default flavor is `gfm` (proposal; the most portable with the needed constructs).
  4. Adding a flavor is adding a record plus fixtures (proposal; the test harness, BLK-325, runs every flavor against every fixture).
- **Data:** flavor records in core.
- **API and events:** flavor parameter on the import and export APIs.
- **UI:** flavor choice in import and export dialogs.
- **Repo placement:** core `packages/core/src/blocks/flavors.ts` (new), fixtures per flavor (new).
- **Dependencies:** BLK-160 to BLK-178, BLK-318, BLK-319, BLK-325.
- **Acceptance:**
  - [ ] Record-driven degradation tested (a fake flavor with everything off produces the maximal report).
  - [ ] Per-flavor fixture matrix passes.
- **Test plan:** unit fixtures.
- **Sources:** Obsidian constructs per `obsidian-inventory-11-editing-syntax.md` (verified); flavor-as-data design proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** flavor choice is direction-neutral.

### BLK-322 The export and import report

- **Parent / sub-features:** BLK-178. Children: BLK-318, BLK-319.
- **What it does:** every conversion lists what changed, dropped, or approximated.
- **Rules and edge cases:**
  1. Report entries: `{ blockId?, kind ('dropped' | 'approximated' | 'renamed' | 'envelope-dropped'), detail }` (proposal; one shape for export and import).
  2. The report shows in the export and import dialogs with counts per kind and jump-to-block links (proposal).
  3. An empty report shows a success line; there is no silent perfect claim without an empty report (proposal).
  4. The report copies to clipboard as text for support (DBS-279 pattern, proposal).
  5. Reports are not stored (proposal; they are computed at conversion time).
- **Data:** report entry shape in core.
- **API and events:** report in the conversion API responses.
- **UI:** the report panel.
- **Repo placement:** core (new), web dialogs (new), tests (new).
- **Dependencies:** BLK-178, BLK-318, BLK-319, BLK-321.
- **Acceptance:**
  - [ ] Counts match fixture expectations per kind.
  - [ ] Clipboard form tested.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the report localizes and mirrors.

### BLK-323 Escaping rules

- **Parent / sub-features:** BLK-318. Children: BLK-161 to BLK-177 (consumers).
- **What it does:** text that looks like Markdown syntax gets escaped on export, unescaped on import, exactly.
- **Rules and edge cases:**
  1. The escaper handles: leading list markers (`-`, `+`, `1.`), heading hashes, quote `>`, backticks, asterisks, underscores, brackets, pipes in tables, backslashes (proposal set; implemented as one table with fixtures).
  2. Escaping is context-aware: inside code spans and code blocks nothing escapes (BLK-210; pinned); in table cells pipes escape (BLK-167); in link text brackets escape (BLK-169) (proposal).
  3. Import unescapes only what the escaper produces plus standard Markdown escapes (proposal; double-unescaping corrupts).
  4. Round-trip: escape then unescape is identity for the fixture corpus (BLK-325).
- **Data:** the escape table in core.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/export/escape.ts` (new), fixtures (new).
- **Dependencies:** BLK-161 to BLK-177, BLK-210, BLK-318, BLK-325.
- **Acceptance:**
  - [ ] Identity round-trip per fixture.
  - [ ] Context rules tested (code untouched, pipes in tables).
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic text contains no escapable ASCII sequences normally; a fixture asserts Arabic passes through byte-identical.

### BLK-324 Whitespace normalization in output

- **Parent / sub-features:** BLK-318. Children: none.
- **What it does:** the exact blank-line and trailing-space rules of emitted Markdown.
- **Rules and edge cases:**
  1. Blocks separate by one blank line; list items by single newlines; no trailing spaces on any line except intentional soft breaks (BLK-288 rule 4) (proposal; pinned for diff-friendliness).
  2. Headings have exactly one space after the hashes (BLK-161's canonical form, pinned).
  3. The file ends with exactly one newline (proposal).
  4. Consecutive blank lines in content collapse to one (BLK-288 rule 5 normalization happens before export, pinned).
  5. CRLF versus LF: output is LF; import accepts both and normalizes to LF (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core in the pipeline (new), tests (new).
- **Dependencies:** BLK-161, BLK-288, BLK-318.
- **Acceptance:**
  - [ ] Byte-exact expectations per fixture.
  - [ ] CRLF input fixture.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-325 Round-trip test harness

- **Parent / sub-features:** BLK-160. Children: BLK-234 (list fixtures cousin).
- **What it does:** the harness that runs every fixture through import and export in both directions, per flavor.
- **Rules and edge cases:**
  1. Directions: Markdown-to-blocks-to-Markdown (byte-stable per BLK-160 rule 1 where the fixture is canonical) and blocks-to-Markdown-to-blocks (structure-equal per a normalizer, proposal).
  2. The corpus: per-type fixtures from BLK-161 to BLK-177 plus the list fixtures (BLK-234), the Arabic fixtures, the hostile corpus (BLK-220) and the escape fixtures (BLK-323) (proposal; one runner over all of them).
  3. Every fixture runs per flavor (BLK-321 rule 4, pinned).
  4. Failures print the input, expected, actual and the report (proposal; debugging is reading, not rerunning).
  5. The harness runs in CI and blocks merge (BLK-234 rule 5, pinned pattern).
- **Data:** fixture files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests/markdown/` (new runner and fixtures).
- **Dependencies:** BLK-160 to BLK-178, BLK-220, BLK-234, BLK-318 to BLK-324.
- **Acceptance:**
  - [ ] The harness itself is this entry's test plan.
- **Test plan:** this entry is the harness.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the Arabic fixture set is a named section of the corpus.

### BLK-326 Frontmatter export and import

- **Parent / sub-features:** BLK-160. Children: BLK-290 (icon and cover), DBS-306 (row pages cousin).
- **What it does:** page metadata as YAML frontmatter when the flavor allows.
- **Rules and edge cases:**
  1. Exported keys: `title`, `created`, `updated`, `icon`, `tags` when the page has them (proposal set; ISO times, UTC).
  2. Frontmatter exports only in `obsidian` and full-fidelity flavors (proposal; plain `commonmark` and `gfm` exports keep the body clean per their communities' habits).
  3. Import reads frontmatter keys it knows, ignores the rest without a report entry (proposal; frontmatter is a normal place for foreign metadata).
  4. YAML generation is minimal (no anchors, no multiline styles; strings quoted when needed, proposal; the table of cases is a fixture set).
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core (new), fixtures (new).
- **Dependencies:** BLK-160, BLK-290, BLK-321, DBS-306.
- **Acceptance:**
  - [ ] Per-flavor emission rules tested.
  - [ ] Quoting fixtures pass.
- **Test plan:** unit fixtures.
- **Sources:** frontmatter conventions per `obsidian-inventory-11-editing-syntax.md` (verified); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic titles in frontmatter are quoted UTF-8, tested.

### BLK-327 Export performance and streaming

- **Parent / sub-features:** BLK-318. Children: BLK-115.
- **What it does:** large exports finish fast without freezing the tab.
- **Rules and edge cases:**
  1. Budget: a 5,000-block page exports in under 1 second in core (proposal; measured in CI per BLK-115's philosophy).
  2. The pipeline streams lines (generator-based, proposal); the UI shows progress for exports over 1,000 blocks (BLK-221 pattern).
  3. Workspace-level export (many pages) runs as a background job with the DBS-176 family progress and report aggregation (proposal).
  4. Import of very large files (over 5 MB) runs chunked with progress (BLK-034's 5 MB rule cousin, proposal).
- **Data:** none.
- **API and events:** progress events for large jobs.
- **UI:** progress display.
- **Repo placement:** core pipeline (new), web dialogs (new), performance tests (new).
- **Dependencies:** BLK-034, BLK-115, BLK-221, BLK-318, DBS-176.
- **Acceptance:**
  - [ ] CI performance budget test.
  - [ ] Chunked import of a 6 MB fixture completes with progress events.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** progress text localizes.
