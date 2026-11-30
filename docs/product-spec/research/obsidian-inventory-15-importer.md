# Obsidian Importer — docs-only research chunk

Area: Obsidian → Importer (chunk 10). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:52 EET; not estimated.

| #   | URL                                           | Status                                                                                                                      | Measured time                                       |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| M1  | https://help.obsidian.md/import               | Fetched (Import notes overview)                                                                                             | 1033 ms wall clock, 5-URL batch (M1–M4 + 1 failure) |
| M2  | https://help.obsidian.md/import/notion        | Fetched (Import from Notion)                                                                                                | part of M1 batch                                    |
| M3  | https://help.obsidian.md/import/evernote      | Fetched (Import from Evernote)                                                                                              | part of M1 batch                                    |
| M4  | https://help.obsidian.md/import/apple-notes   | Fetched (Import from Apple Notes)                                                                                           | part of M1 batch                                    |
| M5  | https://help.obsidian.md/import/templates     | Fetched (Importer templates)                                                                                                | 540 ms wall clock, two-URL call with M6             |
| M6  | https://help.obsidian.md/plugins/importer     | Fetched (Importer plugin page)                                                                                              | same call as M5                                     |
| —   | https://help.obsidian.md/import/roam-research | INACCESSIBLE: CRAWL_NOT_FOUND (wrong slug guess); Roam is listed as supported on M1 but its per-source page was not fetched | part of M1 batch                                    |

Depth note: M1 documents 17 supported import routes; only Notion, Evernote, and Apple Notes were fetched at full depth in this chunk. The remaining per-source pages exist but their content is unverified here. [U]

## 2. Supported imports [V M1]

- Documented formats: Notion, Airtable, Microsoft OneNote, Evernote, Apple Notes, Apple Journal, Google Keep, Bear, Craft, Roam Research, Logseq, Samsung Notes, Tomboy and Gnote, HTML files, CSV files, Markdown files, Textbundle files. [V M1]
- More formats can be requested or contributed to the open-source obsidian-importer repo; community guides exist for Day One, Diaro, Remnote, TiddlyWiki, TheBrain, Ulysses, Zim, zkn3. [V M1]
- Importer is an official Obsidian-made COMMUNITY plugin (not a core plugin), installed from Community plugins, open source with a contribution guide for new formats. [V M6]

## 3. Import from Notion [V M2]

- Two methods: Notion account (recommended) via a Notion integration token with internet — preserves Databases and formulas by converting them to Bases; or File import of Notion's `.zip` HTML export — no databases, no token/internet needed. [V M2]
- API flow: create a connection at Notion's Connections dashboard (Access token auth, token starts `ntn_`), grant content access to pages/databases, then in Importer choose "Notion (API)", store the token as a named secret, Load, pick content, review, Import. [V M2]
- Documented API limitations: the API importer is new; Notion rate limits can make large workspaces slow; database views other than boards are not imported and boards lose filters/sorts/sub-groups; multi-select/person/relation-grouped boards merge multi-value cards into one combination column; linked data sources are not imported (Notion API does not support them); unsupported functions: People `name()`/`email()`, Text `style()`/`unstyle()`. [V M2]
- Import reshaping: pages without children import as `[filename].md` (not `[filename]/[filename].md`); databases become folders named after the database containing a `[database name].base` file with a table view of every property, plus (in Obsidian 1.14+) a Kanban view per Notion board grouped by the same property. [D M2]
- ZIP flow: export from Notion in HTML format (docs explicitly recommend AGAINST Notion's Markdown export — it omits data), Include everything + "Create folders for subpages", requires admin access; import the whole workspace at once so internal links reconcile; optional target folder; "Save parent pages in subfolders" keeps structure (Notion folder content becomes a subpage). [V M2]
- Troubleshooting: use HTML export; disable community plugins if Obsidian appears to freeze; multi-GB exports contain nested zips that error (`Import failed {id}.zip/{id}-Part-1.zip undefined`) — unzip and import the nested part zips. [V M2]

## 4. Import from Evernote [V M3]

- Uses Evernote's `.enex` export (per-notebook from the desktop client). [V M3]
- Tag hierarchy is lost in export; documented workaround is renaming tags to `ParentTag/ChildTag` before import to recreate hierarchy as nested tags. [V M3]
- Notebook stacks aren't in the export; the importer recreates stacks as folders when the `.enex` FILE is renamed `Stack1@@@NotebookA.enex`. [V M3]

## 5. Import from Apple Notes [V M4]

- macOS only, not available on iOS ("yet", per the docs). Flow: select "Apple Notes", grant access to the `group.com.apple.notes` folder via the system popup, review preview, import. [V M4]
- Supported content: "virtually all" Apple Notes content types — tables, images, drawings, scans, PDFs, and iOS 17 links. Password-protected notes are encrypted by Apple and are SKIPPED unless unlocked. [V M4]
- Scans export differently by origin OS age: uncropped image series (older), cropped images (newer), PDFs (iOS 17 scan edits). [V M4]
- Source-specific template variable: `{{isPinned}}`. [V M4]

## 6. Importer templates [V M5]

- Templates control title, properties, and content of imported notes; edited inline above the preview, remembered per format for future imports, or loaded from a Markdown file in the vault. [V M5]
- Preview shows up to ten samples with arrow navigation; settings/template edits update the preview before anything is written; some attachments, remote items, and cross-note references can't resolve until the real import and may show source links or placeholders. [V M5]
- Syntax: the same Knap system as Web Clipper — variables `{{...}}`, the same Filters, the same Logic (conditionals, loops, assignment). [V M5, M6]
- Variables: `{{body}}` (Markdown without frontmatter), `{{content}}` (complete Markdown pre-template), `{{ctime}}` / `{{mtime}}` (ISO 8601 source timestamps, empty when unavailable), `{{date}}` / `{{time}}` (render time, alias pair), `{{importer}}` (e.g. `keep`, `html`, `notion-api`), `{{folder}}`, `{{noteName}}` (post-sanitization/dedup), `{{path}}` (vault-relative incl. `.md`), `{{properties}}`, `{{source}}` (generated + source-specific values), `{{sourceId}}` (stable source id when provided), `{{title}}` (pre-sanitization original). [V M5]
- Source property values surface as top-level variables; name collisions resolve through `{{source.<name>}}`; bracket notation for names with spaces/punctuation. [V M5]
- Documented example emits frontmatter `created`/`modified`/`source` from `{{ctime|date:...}}` etc. and a conditional tags section via `{% if %}/{% for %}`. [V M5]

## 7. Overlap notes

- Web Clipper chunk: Knap logic and filters are the same system; referenced, not re-derived. Importer's template-variable set is distinct and listed here. [V M5, M6]
- Bases chunk: Notion database → `.base` conversion is the only Bases tie. [V M2]
- Daily notes / Properties chunks: no new interaction beyond importer templates writing frontmatter.
- Notion/AppFlowy chunks: this is the Obsidian-side migration path from Notion; complements, does not repeat, the Notion feature research. [I]

## 8. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): an importer registry keyed by format id, each with a converter and a default Knap template. [I]
- Data model hint (proposal): a two-phase import — resolve/preview (sample-limited) then commit — with placeholders for unresolved references. [I]
- Data model hint (proposal): per-format template memory so user edits persist across runs of the same importer. [I]
- Data model hint (proposal): name sanitization + dedup suffixing as a distinct step exposing both original and final names. [I]
- Data model hint (proposal): secrets store for API tokens keyed by a user-chosen ID. [I]

## 9. Proposed acceptance checks (proposed tests only)

- [ ] Preview edits change only the preview until the final Import is confirmed.
- [ ] `{{title}}` shows the original title while `{{noteName}}` shows the sanitized, deduplicated one.
- [ ] A source property named `content` is reachable via `{{source.content}}` without shadowing `{{content}}`.
- [ ] A locked (encrypted) source note is skipped, not failed on.
- [ ] Database imports produce a folder with a `.base` file containing a table view of all properties.
- [ ] A token secret saved under an ID can be reused across imports.

## 10. Unknown / not covered

- Per-source details for the other 14 formats are unverified (pages not fetched). [U]
- Whether imports are resumable or incremental (re-import updates) is not stated on these pages. [U]
- CSV import semantics (row→note mapping) are not stated on M1. [U]
