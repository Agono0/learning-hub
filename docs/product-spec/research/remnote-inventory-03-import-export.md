# RemNote import/export and backups — docs-only research chunk

Area: RemNote → import/export (chunk 16). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:57 EET; not estimated.

| #   | URL                                                                                 | Status                     | Measured time                        |
| --- | ----------------------------------------------------------------------------------- | -------------------------- | ------------------------------------ |
| X1  | https://help.remnote.com/en/articles/7898019-exporting-and-printing-notes           | Fetched (dated 2026-10-06) | 184 ms wall clock, 4-URL batch X1–X4 |
| X2  | https://help.remnote.com/en/articles/6330674-notes-on-remnote-importers             | Fetched (dated 2026-09-14) | same batch                           |
| X3  | https://help.remnote.com/en/articles/6301627-remnote-backups                        | Fetched (dated 2026-08-21) | same batch                           |
| X4  | https://help.remnote.com/en/articles/7868482-moving-content-between-knowledge-bases | Fetched (dated 2026-08-21) | same batch                           |
| —   | one `web_search` call to find articles                                              | succeeded                  | 300 ms                               |

Note: the "Importing from Anki" and "Switching from Anki to RemNote" articles exist (https://help.remnote.com/en/articles/6751471-importing-from-anki, https://help.remnote.com/en/articles/8664083-switching-from-anki-to-remnote) but Anki is assigned to the other worker, so they were not fetched; only the Anki importer summary inside X2 is covered here.

## 2. Exporting [V X1]

- Per document: three-dot menu > Export, or Print for PDF (paper size, margins, optional highlight-free printing). [V X1]
- Whole knowledge base: Settings > Export. [V X1]
- Formats in documented fidelity order: RemNote (Complete) — native, lossless round-trip, but does NOT include images or PDFs (media stays on RemNote's servers; matters mainly for local KBs); OPML; Anki (.apkg, flashcards only — cardless bullets are dropped, hierarchy is embedded into cards for context, multiple-choice correct answers are bolded because Anki lacks that card type); HTML; Markdown; Text (indented plain text); RemNote (Without Text of Notes) — support-use only. [V X1]
- Docs suggest copy-paste over export for small fragments, because the target app can negotiate formatting. [V X1]

## 3. Importing [V X2]

- Entry point: Import at the bottom of the left sidebar, with per-format instructions. Importers covered: Anki, CSV/Excel, Dynalist, Markdown, Obsidian, RemNote, Workflowy. [V X2]
- Markdown: single .md or zip (zip folders become RemNote folders); each paragraph/list item becomes a bullet; dialect is MarkedJS default (similar to, not identical to, CommonMark); `[[Name]]` text becomes a Reference to a top-level document of that exact name, creating it if missing, with folder paths as `[[Folder/Doc]]`; images via public URLs or zip-relative paths. [V X2]
- Obsidian: generally high-fidelity; paragraphs/list items become bullets; RemNote flashcard syntax in the source creates flashcards on import; footnotes move to a Footnotes section with pin references; strikethrough becomes literal `~~`; horizontal rules become empty bullets; YAML front matter is DISCARDED. [V X2]
- Dynalist: high-fidelity; tags become RemNote tags in a "Dynalist Tags" document (`@x` becomes `#@x`); date references link to Daily Docs; crossed-out items become completed todos; strikethrough becomes `~~`; hotlinked images import by URL; uploaded Dynalist images cannot be imported at all. [V X2]
- Workflowy: high-fidelity within Workflowy export limits; tags → "Workflowy Tags" document; completed items → completed todos (incomplete items become plain bullets, not open todos); bullet notes become first child; highlight colors collapse to six standard colors; text colors dropped; images and mirrors cannot be imported (Workflowy doesn't export them; mirrors arrive as duplicate bullets). [V X2]
- CSV/Excel: imports as a table (not bullets); .csv/.tsv/.xlsx; first row = header; formulas, conditional formatting, merged cells not imported. [V X2]
- Anki (summary only, other worker's area): flashcard content and review history import; custom CSS on card templates is not; multi-field note types convert to tables "not perfectly yet". [V X2]
- RemNote-to-RemNote: documented as perfect fidelity except custom-CSS display differences; settings are NOT included; images/PDFs not in the export but remain visible from servers for synced KBs. [V X2]
- Imported flashcards do not become due immediately; they route to a separate "Need to Learn" queue (details in a "Managing New Cards" article, not fetched). [V X2]

## 4. Backups [V X3]

- Daily cloud backups of synced KBs, retained at least 60 days (older ones partially retained, policy may change); downloadable from Settings > Backups. [D X3]
- Local backups (desktop app, both synced and local KBs): dated `.db.zip` files in a `backups` subfolder of the KB's Local Storage Location; Settings > Backups > Local Backups offers View Local Backups, Make Backup Now, and retention settings (daily count, weekly count, max folder size in GB, applied per KB, trimmed at the next backup run). [V X3]
- The KB lives in `remnote.db` (+ `-shm`/`-wal` sidecars) — the working copy, do-not-delete; for a local KB it is the ONLY copy. A `files` folder keeps every uploaded image/PDF/audio, including files since deleted from notes; RemNote cannot tell which are still referenced, so manual cleanup is discouraged. [V X3]
- Restore paths: whole-KB loss → delete all bullets, then import the backup via Settings > Import > RemNote; selective recovery → import the backup into a temporary Local-Only KB and transfer bullets out (copy-paste may lose flashcard review history; RemNote (Complete) export preserves more). [V X3]
- Manual full backup: Settings > Export > Full RemNote (Complete); excludes uploaded files, settings, KB name, themes and plugin installations/settings. [V X3]

## 5. Moving content between knowledge bases [V X4]

- Cut-paste preserves formatting but breaks references to bullets not moved; selecting a parent alone does NOT include children. Copy-paste loses references, portals, and SRS history. Cross-environment (desktop↔web) cut-paste degrades to text-only. [V X4]
- Large migrations: export document/subtree as RemNote (Complete) and import into the other KB; local→synced moves need extra steps to carry images/PDFs. [V X4]

## 6. Overlap notes

- Anki import detail deferred to the other worker's Anki assignment (see §1 note); no duplication intended.
- Import fidelity for flashcards ties to chunk 14 (cards are inline syntax, so Markdown/Obsidian imports can create cards); the "Need to Learn" routing ties to chunk 15 queues.
- Obsidian/Logseq/Notion importer comparisons in earlier chunks are per-product; no repeated content.

## 7. Proposed Learning Hub design hints (proposal — NOT RemNote documentation)

- Data model hint (proposal): a native lossless export format distinct from interchange formats, with documented per-format fidelity expectations (media excluded, settings excluded). [I]
- Data model hint (proposal): importers that map foreign structures onto native primitives (paragraphs → bullets, note types → tables, tags → tag documents) and document their known losses per source. [I]
- Data model hint (proposal): layered backups — server-side daily snapshots with retention guarantees plus user-controlled local snapshot retention — and a safe selective-restore path via a throwaway KB. [I]
- Data model hint (proposal): imported flashcards start in a "need to learn" state rather than as due reviews, preserving the integrity of the existing schedule. [I]

## 8. Proposed acceptance checks (proposed tests only)

- [ ] Exporting a KB as RemNote (Complete) and re-importing reproduces all documents, bullets and flashcards (media and settings excluded as documented).
- [ ] An Anki-format export drops cardless bullets and bolds the correct multiple-choice answer.
- [ ] Importing a Markdown zip maps zip folders to folders, list items to bullets, and `[[A/B]]` to a reference to document B inside folder A (creating targets as needed).
- [ ] Importing Obsidian notes with YAML front matter discards the front matter without breaking the body.
- [ ] Imported flashcards land in a separate new-cards queue instead of appearing as due reviews.
- [ ] Lowering backup retention to N days results in no more than N daily `.db.zip` files after the next backup run.
- [ ] Copy-pasting a bullet into another KB preserves text but not its SRS history; exporting as RemNote (Complete) preserves it.

## 9. Unknown / not covered here

- "Managing New Cards" (Need to Learn queue mechanics) — referenced, not fetched. [U]
- "Importing and Exporting Tables" and "How to Import Flashcards from Text" — referenced, not fetched. [U]
- Exact daily-backup retention beyond the 60-day guarantee ("some older backups retained, details may change"). [D X3]
- Whether export/import is paywalled on any plan — pricing chunk next. [U]
