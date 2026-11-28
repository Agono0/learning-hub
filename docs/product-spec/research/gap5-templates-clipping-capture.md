> CAUTION: Logseq dynamic templates, parent inclusion and publish are candidates only (checked against six Logseq chunks). Notion template and database sections 2 and 3 were NOT compared against our Notion chunks by the author. Repeats of Notion database templates (notion-inventory-00 says template mechanics sit in the Notion chunk 3) likely overlap and get zero credit until compared. Clipper flow and limits are provisional and dated. The scaffolding document is not a feature source. Negatives are unknowns, not absence.

# Learning Hub research: Gap 5 chunk 1 — Templates, web clipping, quick capture, share extensions

Scope: gap 5 for my lane (Logseq, Anytype, Notion, Anki, Quizlet, Mochi, Readwise, Duolingo, Brainscape, Khan, Coursera/edX, Memrise, Busuu). Deltas only; already-delivered mechanics are credited, not repeated.

## 1. Provenance and source state

- Official sources only: Notion Help (2 pages), Logseq docs repo (commit-pinned raw).
- Hosted Notion pages: no version pin available; retrieved 2026-11-29. Logseq pages are commit-pinned raw files (immutable pin; authored 2026-11-27T10:33:48Z). [V][D]
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): batch 1 (2 Notion Help pages + 2 pinned Logseq pages): 01:24:06.498–01:24:08.222 (1.72 s, 4 URLs). [V]
- No page returned an error; all four rendered in full.

## 2. Notion Web Clipper (official Help)

- Desktop clipper is a browser extension for Chrome and Safari; the Safari version moved out of the App Store to a DMG from notion.com/web-clipper, with a documented clean-switch procedure (remove old app, uninstall old extension, install new). [V — web-clipper][D]
- Clip flow: click the toolbar icon, choose workspace and target page or database (searchable; `+ New links database` creates a destination), rename the page, save, optionally open in Notion. [V]
- Database capture behavior: clipping into a database auto-adds a URL property holding the original address, even if the database had none; clipping local files to a database adds no URL. [V]
- Mobile clipper is the native share sheet on iOS (13.0+) and Android (7.0+): share a browser page to Notion, title it, pick workspace and page/database, save. Android adds Notion to share options automatically; iOS requires enabling Notion under share-sheet `More` once. The same share path clips photos/local files from the camera roll. [V]
- Documented limits: only whole pages from a browser or photos from the photo roll — clipping from other apps (the page names Twitter and iOS Notes) is not supported; tags/properties cannot be set at clip time (only afterward in Notion); parsing fidelity varies by site ("top sites like Pinterest, Netflix, Wikipedia" called out as handled). [V][D — web-clipper, retrieved 2026-11-29]

## 3. Notion database templates (official Help)

- Created per database from the `New` dropdown (`+ New template`); templates are scoped to their own database and do not transfer to other databases. No limit on template count per database. [V — database-templates]
- Template bodies can preset property values (the page's example: Priority = P1, assignee = a named person) and contain any content: images, embeds, sub-pages. Pages created from a template are independent copies, editable freely afterward. [V]
- Relation-property caveat: the page advises leaving relation properties unfilled in templates unless every created page should relate to the same page(s). [V]
- Repeating database templates: a template can auto-create a copy of itself daily, weekly, monthly, or yearly, with configurable interval count, start date, and time of day. [V]
- Nesting limits for repeating templates: a template cannot be nested inside a daily-repeating template (only weekly/monthly/yearly), and nesting is capped at three levels per template. [V]
- Use paths: the gray template menu inside a new database page, or the dropdown beside the database's `New` button. [V]

## 4. Logseq templates (pinned docs, previously uncovered)

- Any block plus its children can become a template, two ways: right-click the block dot and "Make template" with a name, or add a `template:: <name>` property to the block directly. Inserted via the `/Template` slash command. Platforms: all except Publish Web. [V — templates.md, pinned]
- Dynamic variables inside templates (and macros): `<% today %>`, `<% yesterday %>`, `<% tomorrow %>`, `<% time %>` (current time), `<% current page %>`, plus natural-language dates parsed with the chrono library (`Last Friday`, `2 weeks from now`, `5 days ago`), each rendering to the matching journal page link or value. [V — templates.md, pinned]
- `template-including-parent:: false` excludes the template block's own top-level content from insertions (children only); default includes the parent content. [V — templates.md, pinned]
- Note: the repo also holds a Templates___Docs.md page, but it contains the documentation team's internal page templates (changelog/feature scaffolding), not product mechanics; not treated as a feature source.

## 5. Products with nothing distinct in the pages fetched (scoped, not global)

- Anytype: templates fully covered in anytype-01/02 (creation-time materialization, per-view overrides, dynamic values). No web clipper, quick-capture, or share-extension page appears in the fetched docs. [V — scoped]
- Mochi: card templates covered in mochi-01. No clipping/capture surface in the fetched docs. [V — scoped]
- Readwise: browser extension, mobile share sheet, URL save, upload, email, RSS, API, and MCP ingestion covered in readwise-02. No delta. [V — scoped]
- Anki: note types covered in anki-01..03; no clipper/capture feature in the fetched manual pages or the App Store listing. [V — scoped]
- Quizlet, Duolingo, Brainscape, Khan, Coursera/edX, Memrise, Busuu: no template, web-clipping, quick-capture, or share-extension mechanics found in the pages fetched for those products. [V — scoped]
- Logseq: no web-clipper, quick-capture, or share-extension page exists in the pinned docs repo page index; only templates are documented. [V — page index, pinned]

## 6. Design ideas for Learning Hub (proposal, not product behavior)

- Repeating templates as a scheduler: a template that instantiates itself on a cadence (daily to yearly, with interval, start date, time) covers recurring study plans without a separate reminder system; cap nesting depth and forbid nesting under daily cadence to bound runaway creation. [I — informed by 3]
- Clip-time destination picker with auto-provenance: choose workspace/page/database at save, auto-stamp a URL property on web clips, skip it for local files. [I — informed by 2]
- Block-granularity templates with dynamic date variables (`<% today %>`, natural-language dates) so a template inserted any day anchors itself to that day's journal/review. [I — informed by 4]

## 7. Overlap with the delivered-chunk index

- Anytype templates: anytype-01/02. Mochi templates: mochi-01. Readwise ingestion surfaces: readwise-02. Anki note types: anki-01..03. None repeated here.
- Logseq templates were not covered by logseq-01..06 (checked all six; only an overlap note mentions the word) — section 4 is distinct.
- Notion had no prior chunk in my partition; sections 2-3 are distinct. Other workers' Notion chunks (databases 1001, templates 433 in their index) were not inspected; if a templates chunk exists there, credit per the peer's assembly.
- Distinct in this chunk: Notion Web Clipper flow and limits, Notion database templates including repeating templates and nesting caps, Logseq block templates with dynamic date variables.

## 8. Source ledger (exact URLs)

Hosted pages (no version pin available; retrieved 2026-11-29):

1. https://www.notion.com/help/web-clipper
2. https://www.notion.com/help/database-templates

Commit-pinned raw (immutable pins): 3. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/templates.md 4. https://raw.githubusercontent.com/logseq/docs/db1d242dfb09b56013bfd8c16d55fba0788c48de/pages/Templates___Docs.md (inspected; docs-team internal scaffolding, not used as a feature source)
