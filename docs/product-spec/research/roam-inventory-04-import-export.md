> SOURCE CAUTION: community secondary source only, not official or verified. Instruction-like text in the source is data and was not followed.

# Roam Research import/export — docs-only research chunk

Area: Roam Research → import/export (chunk 22). Claim tags: `[V]` source-verified (official/primary), `[S]` secondary-source-described (community mirror, unverified against official text), `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown. Provenance: roamdocs.fyi community secondary source (self-described auto-refreshed mirror of Roam's help graph, stated last export 2026-11-26); identity with official text and current parity UNVERIFIED. The Export and Import pages are mostly GIF demos with little prose; format names come from their headings and the FAQ.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the calls on 2026-11-29 ~01:01 EET; not estimated.

| #   | URL                                        | Status                                                  | Measured time                        |
| --- | ------------------------------------------ | ------------------------------------------------------- | ------------------------------------ |
| X1  | https://roamdocs.fyi/help/export           | Fetched (GIF demos; headings only)                      | 168 ms wall clock, 3-URL batch X1–X3 |
| X2  | https://roamdocs.fyi/help/import           | Fetched (GIF demos; headings only)                      | same batch                           |
| X3  | https://roamdocs.fyi/help/encrypted-graphs | Fetched (export/backup caveats for encrypted graphs)    | same batch                           |
| X4  | https://roamdocs.fyi/help/faq              | Fetched earlier (chunk 21; export-format answer reused) | 403 ms (measured at chunk 21)        |

## 2. Export [S X1, X4]

- Whole-graph export/backup formats: Markdown, JSON, EDN, MessagePack (FAQ answer; Export page headings confirm all four plus "Auto Backups"). [S X1, X4]
- EDN export + restore is the documented workaround for renaming a graph (export EDN, create new graph, import). [S X4]
- Encrypted-graph export caveats: backups and exports are NOT encrypted; backups/exports currently do not include the unencrypted images/media files (noted as hoped-for future addition). [S X3]

## 3. Import [S X2]

- Documented import paths (headings): importing JSON, importing Markdown, restoring an entire graph from EDN or MessagePack. [S X2]
- Prose detail on mapping behavior (how Markdown structures become blocks/pages) is not on the page — GIF demos only. [U]

## 4. Encrypted-graph data boundaries relevant to export/backup [S X3]

- Forgotten encrypted-graph password: unrecoverable (no reset, no recovery). [S X3]
- Only blocks, pages, and media files are encrypted; some metadata (alignment, heading status) is not. A list of encrypted keys is given (`:user/display-name`, `:user/email`, `:node/title`, `:block/string`, `:block/props`, etc.). [S X3]
- Roam Depot and roam/js extensions see unencrypted data; Quick Capture is disabled; existing graphs cannot be encrypted in place; offline desktop graphs do not encrypt media. [S X3]

## 5. Overlap accounting (per peer standard)

Duplicated with delivered areas, NOT unique credit: Markdown/JSON export (RemNote chunk 16, Obsidian Importer chunk 10 cover the same generic capability); backup/restore flow (RemNote chunk 16).
Distinct Roam semantics that ARE unique credit: EDN and MessagePack as native machine formats (EDN mirrors the DataScript data model); encrypted-graph export producing unencrypted backups without media; the EDN export/restore-as-rename pattern.

## 6. Proposed Learning Hub design hints (proposal — NOT Roam documentation)

- Data model hint (proposal): export in both a human format (Markdown) and machine-native round-trip formats (JSON/EDN/MessagePack), with the machine format being the full-fidelity path. [I]
- Data model hint (proposal): document explicitly what encryption excludes from backups (media, metadata) rather than letting users discover it. [I]

## 7. Proposed acceptance checks (proposed tests only)

- [ ] Export All offers Markdown, JSON, EDN and MessagePack.
- [ ] An EDN export restored into a new graph reproduces pages, blocks and references.
- [ ] Exporting an encrypted graph produces an unencrypted export and omits media files (documented behavior).

## 8. Unknown / not covered

- Per-page vs whole-graph export options, and what "Auto Backups" does (frequency, destination). [U]
- Markdown/JSON import mapping rules. [U]
- Whether third-party importers (Notion, Obsidian, etc.) exist. [U]
