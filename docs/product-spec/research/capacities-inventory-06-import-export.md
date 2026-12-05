# Chunk 34 — Capacities: import and export

Scope: import paths, bulk import, export formats, automated export. Source: official docs (docs.capacities.io, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Import [V]

- Single-file import (object's `...` menu > Import) converts Markdown (.md), Word (.doc/.docx), LaTeX (.tex), text (.txt), HTML (.html) into the object's text; a dropped/imported PDF becomes a PDF object (readable in place) rather than text. Audio playback supports .mp3/.ogg.
- Copy/paste is the recommended lightweight path (strong cross-format paste support).
- Command-palette paste: up to 5 files/images/PDFs/text items at once; each becomes a typed object; same-type batches can go straight into a collection; pasted markdown/text files auto-convert to pages.
- Bulk Import (desktop app only, all plans; Settings > Import Content): imports directories of Markdown files plus media assets, or backups from other note-taking apps; documented workflow = sanitize content first, create/confirm target object types, run importer, review mappings before finishing; keep the app open for large sets; a full Bulk Import Reference covers formats, mapping behavior, limits, and error states (separate page, not fetched here [U]).
- No native one-click importers for specific competitors (e.g. Notion/Roam) are listed on the import page — migration goes through Markdown/directories and mapping. [V — absence on the cited page]

## 2. Export [V]

- Full-space export (Settings > Full Export): human- and machine-readable simultaneously — properties become frontmatter, collections become CSV files, folders/filenames human-readable, media in separate folders with readable names, links rewritten as local links so the graph structure survives in markdown-directory apps.
- Automated export: scheduled daily/weekly (Monday)/monthly (1st), midday local time; requires Capacities to be open at the scheduled time, a chosen file location, and an active (green) flag; retention configurable up to 99 kept exports; status indicator in settings and window corner.
- Manual export: on-demand with customizable options to the downloads folder.
- Single-object export: PDF, Markdown, Word, LaTeX (PDF/Word/LaTeX require internet); PDF export styles (Pro/Believer, experimental): Notes (keeps page look), Essay (single-column), Academic (compact two-column, numbered headings — "a layout choice, not a journal or citation format"); options to include mentioned/included pages, media, and an All-properties toggle.
- View export: queries, tag pages, collections, and per-type All views export to CSV; sub-pages and media attachable as markdown/media files; selected-object subsets exportable from table/gallery/wall/list views.
- Media caveat everywhere: media must be downloaded locally (Settings > Offline & Sync > Media loading = Everything) to be included; exports never overwrite previous exports.

## 3. Proposal-marked Learning Hub hints

- (proposal) Export fidelity goals stated as product promises (frontmatter properties, CSV collections, local links, readable names) set a portability bar.
- (proposal) Scheduled local exports (daily/weekly/monthly with retention count) give continuous backup without a sync service.
- (proposal) Gating bulk import to desktop (not web) is a defensible resource/sovereignty split.

## 4. Proposed acceptance checks

- [ ] A full export yields markdown with frontmatter properties and local links.
- [ ] An automated export skips silently (with status) when the app is closed at the scheduled time.
- [ ] A PDF export offers Notes/Essay/Academic styles on Pro.
- [ ] Bulk import is absent from the web app's settings.

## 5. Overlap with delivered chunks

- Duplicates: markdown/CSV export overlaps Tana (chunk 28), Roam (chunk 22), RemNote (chunk 16), Obsidian importer; paste-based capture overlaps Tana paste. Distinct semantics counted: frontmatter+CSV full-export shape, automated scheduled exports with retention, PDF style presets, desktop-only bulk import with mapping review, 5-file palette paste import, no first-party competitor importers.

## 6. Sources

- https://docs.capacities.io/raw/reference/import.md [V]
- https://docs.capacities.io/raw/reference/export.md [V]
- https://docs.capacities.io/raw/reference/bulk-import.md [U — listed in the docs index, not fetched; referenced for the mapping/limits detail]
