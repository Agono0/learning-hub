# Chunk 28 — Tana Outliner: import and export

Scope: native importers, Tana Intermediate Format 2.1 (TIF2), Tana Paste, copy/export paths, workspace export. Sources: outliner.tana.inc official docs (primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Native importers [V]

- Supported natively: Notion, Roam, Logseq, Workflowy/OPML. Other tools via community converters that emit TIF2 (public tana-import-tools repository).
- Every native import creates a new, separate workspace; imported content may land in the Library; cross-workspace access requires "Allow content from..." on the workspace home node.
- Notion: Markdown or CSV exports, up to 1,500 Markdown files per import. Included: page content/subpages, linked databases as CSV, inline images, attachments (page text says PDFs/videos "will" — sentence truncated on the page [U]), inter-page links converted to references (links to non-exported pages keep Notion URLs). Excluded: relational database links, custom views (cards/galleries), workspace structures/automations. Tana recommends importing in sections.
- Roam: Export-all JSON zip from Roam, then User icon > Import content > Roam; preprocessing of the Roam graph suggested.
- Logseq: Export graph as JSON or OPML, then Import content > Logseq.
- Workflowy: OPML file via Import content > Workflowy/OPML.
- Markdown files cannot be imported directly; Tana Paste (a markdown-based plain-text format) is the paste-in route. Google Sheets/CSV: copy-paste cells directly (renders as a table), or a community CSV converter.

## 2. Tana Intermediate Format 2.1 (TIF2) [V]

- JSON format for bulk import; exact version string `TanaIntermediateFile V2.1`; filename convention `*.tif.json`. Imported via User menu > Import content > Tana Intermediate Format.
- Every TIF2 import creates a new workspace with fresh node IDs; importing never updates existing nodes; re-importing the same file creates another workspace of copies; external references keep pointing at originals (and show as unknown links if inaccessible, with a warning; no access grant, no cross-workspace search).
- Top-level `contents` members (all optional): `workspace`, `inbox`, `library`, `schema`, `additionalRoots`.
- Nodes: `name`, `children`, `description`, `isSection`, `isDone` (false = unchecked todo, true = checked, omitted = no checkbox). `uid` gives a file-local label for references (`{ "isRef": true, "uid": ... }` in outlines, `[[uid]]` in names); definitions may appear after references. `id` links to existing nodes; a reference has exactly one of `id`/`uid` — no name-based lookup.
- Schema: `type: "supertag"`, `type: "fieldDefinition"` (with `dataType`: list, number, integer, boolean, date, user, instance, formula, url, email, options), and `type: "field"` occurrences with a `field` reference and `values` array. Strings/numbers import literally; booleans become Yes/No; empty `values` = empty field. Supertag `extends` supported; `inlineNodes` declares owned definitions (e.g. a field definition local to a supertag, or fixed options for an options field). Reuse existing schema by real IDs (findable via Show API schema).
- Formatting: `nameParts` (structured names with mentions/dates/users/links — mutually exclusive with `name`); code blocks via `type: "codeBlock"` (`plainText: true` keeps literal source, otherwise HTML entities are decoded); `type: "url"` and `type: "visual"` nodes (media stays URL-linked; TIF2 never embeds attachment bytes).
- Import conversions/warnings: computed values become plain text; search/chat/journal parts become static outlines; transcripts keep speaker text but drop timing; unknown field data types become plain fields. Not restored: views, automations, workspace settings, membership, appearance metadata.
- Hard failures (no workspace created): invalid JSON, duplicate definitions, missing local references, invalid schema roles, nesting deeper than 1,000 levels.

## 3. Export [V]

- Workspace export (home node ellipsis menu): Markdown or JSON. Markdown ZIP does not contain media — files appear as links; Tana publishes a Python helper (`localize-tana-media.py`) that streams Tana-hosted media into an `_media` folder and rewrites links (only follows Tana's Google Storage hosts; other links untouched).
- JSON export has two formats: TIF2 (readable content + schema, re-importable as a new workspace) and "Tana JSON" (full stored representation for technical use, not importable via the TIF importer).
- A support-oriented scrambler (`scramble_tana.py`) anonymizes a JSON export (replaces node text/code/AI messages/emails, keeps structure, IDs, timestamps; word lengths/digit counts remain visible; verification pass does not guarantee anonymity).
- Partial export: select nodes (cursor on title exports titles only; Select children includes content) > command line > "Download as" markdown / markdown-no-fields-no-tags / Tana Paste, delivered as a zip; or "Export plain HTML" for the selected content.

## 4. Copy/paste semantics [V]

- `copy-ref`/`paste` inside Tana creates references (mirrors of the original — editing one edits all; deleting a reference leaves the original); `Duplicate` creates an independent copy (supertags and fields included). `Cmd/Ctrl+C/V` behaves conventionally when crossing app boundaries.
- Copy flavors (command line / right-click): copy node link (requires workspace access; use Tana Publish for outsiders), copy link address (URL nodes), copy link HTML-formatted (ID + title), copy full content (plain text; not for large selections), copy as markdown, copy as markdown no fields no tags (strips supertags/fields for external readers), copy as Tana Paste.
- Paste: Tana Paste pasted into Tana is parsed into objects (supertags with spaces/irregular characters need `#[[...]]` or `[[#...]]` wrapping); "Paste as code" / "Paste code as" create monospaced blocks with language highlighting; Google Sheets cell paste becomes a table.
- iOS Capture "scan text" uses Live Text (iOS 15.4+, enabled system-wide in Settings). [D]

## 5. Proposal-marked Learning Hub hints

- (proposal) Copy-as-reference by default (with an explicit Duplicate for independence) encodes the single-source-of-truth graph model at the clipboard level.
- (proposal) An intermediate JSON format with file-local `uid`s, fresh-ID semantics, and a strict failure table is a clean bulk-import contract.
- (proposal) "Markdown without fields/tags" export flavors acknowledge portability to structure-less tools.

## 6. Proposed acceptance checks

- [ ] Importing a small TIF2 file creates a new workspace and references resolve by uid.
- [ ] A markdown workspace export links rather than embeds media.
- [ ] Copy-paste of a node inside Tana yields a reference; Duplicate yields an independent node.
- [ ] A TIF2 file nested deeper than 1,000 levels is rejected without creating a workspace.

## 7. Overlap with delivered chunks

- Duplicates: chunk 24 (reference/mirror semantics, fresh-ID mention) cross-referenced; chunk 25 (search-node results downloadable — the Download-as path is the export side, counted as distinct); Roam import/export chunk 22 covers Roam's own export, not Tana's Roam importer (distinct). RemNote/Anki importers are other products. Distinct semantics: TIF2 specification, native importer matrix, copy flavor inventory, scrambler/media-helper tooling, paste parsing rules.

## 8. Sources

- https://outliner.tana.inc/help/import-and-export [V]
- https://outliner.tana.inc/learn/features/import-data-into-tana [V]
- https://outliner.tana.inc/learn/features/copy-paste-and-export [V]
- https://outliner.tana.inc/learn/features/tana-intermediate-format [V]
