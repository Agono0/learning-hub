# Learning Hub research: Logseq chunk 6 — Publishing and export

Area: Logseq (docs-only). Self-contained; numbering starts at 1. Chunk 5 of this Logseq series covered plugins and themes.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Logseq docs repo `logseq/docs`, raw Markdown via commit-pinned paths at `db1d242dfb09b56013bfd8c16d55fba0788c48de` (authored 2026-11-27T10:33:48Z). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible.
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch Q2, 5 pages (Custom theme, theme modes, Publishing, Publishing (Desktop App Only), Publish Web): 00:58:56.772–00:58:58.320 (1.55 s). [V]
  - Batch Q3, 4 pages (Export, export.css, Marketplace demo, Plugins 02): 00:58:58.320–00:59:00.534 (2.21 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Logseq documents

### 2.1 Publishing (Publish Web)

- Publishing exports a graph as a single-page application ("Publish Web"), a read-only version of the Web platform supporting a subset of its features; the export is desktop-only ("Export public pages" / `Export public graph pages as html` command, or Export graph flow). [V — Publishing.md, Publish Web.md, Publishing (Desktop App Only).md]
- Public/private control: per page, via a boolean page property, layered over a graph-level default. With "Set pages to public by default" on (config.edn `:publishing/all-pages-public?`), all pages export unless a page's property opts out; with it off, only pages explicitly opted in export. Default: no pages public. [V — Publishing.md]
- Docs-internal inconsistency: Publishing.md's Configuration section names the property `public` (explicitly set to `true`/`false`), while its own Functionality section writes the property as `publish:: true` / `publish:: false`. The tutorial page describes a "Make it public for publishing" page menu action instead. [V — verbatim inconsistency reported; U — which property name current builds honor]
- Published apps read optional user config files: config.edn (required), custom.css, custom.js, export.css. Most reading features work (search, block links, page links); anything involving editing does not. The docs embed a live query listing features excluded from Publish Web. Themes (being plugins) do not run; CSS @import is the documented workaround. [V — Publishing.md]
- URL scheme: routes start `/#/`; pages at `/#/page/:NAME`; heading blocks at `/#/page/:NAME/block/:HEADING-CONTENT` (case-insensitive first line of the heading, GitHub-markdown-anchor style); referenced blocks at `#/page/:BLOCK-ID`. Non-referenced blocks have temporary IDs that change on the next publish. [V — Publishing.md]
- Hosting: the export is static assets; the tutorial serves it with `python3 -m http.server` and points to GitHub Pages and Vercel; an official GitHub Action/CLI (logseq/publish-spa) publishes a graph as an SPA. [V — Publishing (Desktop App Only).md, Publishing.md]

### 2.2 Export

- Scopes: whole graph, single page or whiteboard, single block (with nested blocks), or a text/block selection. [V — Export.md]
- Graph formats: EDN, JSON, Standard Markdown (block properties not included), OPML, Roam JSON, HTML. [V — Export.md]
- Content-specific formats (selection/block/page/whiteboard): Text (hierarchy via bullet indentation), OPML, HTML (formatting preserved), PNG (visual capture, optional transparent background). [V — Export.md]
- Options: remove `[[brackets]]` (page links become plain text), remove emphasis, remove #tags, block depth cap (all or 1-9), text indentation style (dashes/spaces/none), newline after block, remove properties (text) or include properties (HTML). Output goes to clipboard or file. [V — Export.md]
- export.css: a `logseq/export.css` file styles only the published app and takes precedence over custom.css. [V — export.css.md]

## 3. Proposed Learning Hub design (proposal, not Logseq documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Publication as a static export, not a hosted service: a filtered snapshot (public pages only) rendered as a read-only SPA; per-page boolean overriding a graph-wide default as the entire ACL model. [I — informed by 2.1]
- Stable anchor scheme: page routes by name, heading anchors derived from heading text, block deep links only for blocks with a persistent ID (referenced blocks); document that unreferenced block links are ephemeral across republish. [I — informed by 2.1]
- Export as a scope x format matrix (graph/page/block/selection x EDN/JSON/MD/OPML/HTML/PNG/text) with per-format transform options (bracket stripping, depth cap, property inclusion), clipboard or file output. [I — informed by 2.2]
- Lossy-format warnings at the point of export: standard Markdown drops block properties — state it where the user picks the format. [I — informed by 2.2]

## 4. Acceptance checks (proposed tests only)

- [ ] With all-pages-public off, only pages with the opt-in property appear in the export; with it on, all pages except opted-out ones appear. (Tests 2.1)
- [ ] The published app is read-only: search and links work, editing affordances are absent. (Tests 2.1)
- [ ] A link to a heading survives republish; a link to an unreferenced block does not. (Tests 2.1)
- [ ] Graph export to Standard Markdown contains no block properties; HTML export with include-properties does. (Tests 2.2)
- [ ] Block export with depth 2 includes exactly two nesting levels; bracket removal converts `[[page]]` to `page`. (Tests 2.2)
- [ ] A whiteboard exports to PNG with optional transparent background. (Tests 2.2)

## 5. Overlap with already delivered chunks

- Obsidian publish chunk (123): Obsidian Publish (hosted service) covered there; Logseq's static-SPA self-hosted model is disjoint and recorded without re-deriving publishing concepts.
- Logseq chunk 5 (mine): the theme/plugin exception on Publish Web stated there; referenced here without repetition.
- Logseq chunk 4 (mine): whiteboard PNG export noted here as an export scope only; whiteboard mechanics in chunk 4.
- Notion sharing chunk (512): public web sharing covered there for Notion; no overlap.
- Anytype chunk 3 (mine): Anytype's web publishing named there; no shared mechanics with Logseq's static export.

## 6. Source ledger (exact URLs, commit-pinned)

Official, `logseq/docs@db1d242dfb09b56013bfd8c16d55fba0788c48de`:

1. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Publishing.md
2. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Publishing%20(Desktop%20App%20Only).md
3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Publish%20Web.md
4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Export.md
5. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/export.css.md
