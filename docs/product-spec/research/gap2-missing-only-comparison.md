> BOOKKEEPING, ZERO FEATURE CREDIT. Eleven recovery candidates are provisional, not approved unique mechanics. Replaces the excluded RemNote recovery chunk. Our own comparison (this repo): Anytype 01 to 04 contain no Bin retention, Bin location, Bin search, cleanup suggestion, per-delete confirmation or block-removal wording, so those stay documented-provisional candidates. No RemNote file here covers Complete Trash, Drawing Trash or Check Orphans (RemNote 03 is import and export only). Anki 03 has no backups page, deleted.txt or force-direction preference. Obsidian 05 comparison is still open on the author side.

# Gap 2 — missing-only comparison against RemNote71, Anytype04, Anki03

Purpose: decide credit, not restate research. Each row is either `owned by <file, section>` (zero
credit from me) or `not found in that file` (surviving candidate). No new sources, no rewrites.

## 1. RemNote, against `remnote-import-export-research-a0877e27.md` (71 lines, chunk 16)

| Item                                                                                                                                   | Verdict                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Cloud daily backups, unchanged days skipped, at least 60 days                                                                          | owned by RemNote71 §4 (zero credit)                                                                                             |
| Local `.db.zip` backups and the daily/weekly/max-size retention controls                                                               | owned by RemNote71 §4 (zero credit)                                                                                             |
| Temporary Local Only KB for selective restore, and the near-duplicate warning                                                          | owned by RemNote71 §4 (zero credit)                                                                                             |
| Copy-paste lossiness, flashcard review history named                                                                                   | owned by RemNote71 §4 and §5 (zero credit)                                                                                      |
| Manual Full RemNote export exclusions (files, settings, KB name, themes, plugins)                                                      | owned by RemNote71 §4 (zero credit)                                                                                             |
| `files` folder keeps deleted attachments and RemNote cannot tell which are referenced                                                  | owned by RemNote71 §4 (zero credit)                                                                                             |
| **Complete Trash** for "bullets that were incorrectly programmatically deleted"                                                        | not found in RemNote71 → candidate                                                                                              |
| **Drawing Trash**, per document, for erased strokes on handwritten docs and PDFs                                                       | not found in RemNote71 → candidate                                                                                              |
| **Check Orphans** as a recovery route                                                                                                  | not found in RemNote71 → candidate                                                                                              |
| **Recovery ordered as seven routes**, with "missing" treated as distinct from "deleted" (search before restore, sync named as a cause) | not found in RemNote71 → candidate                                                                                              |
| Global Trash and its "at least two weeks" floor, restore to original location                                                          | not found in RemNote71 → candidate, but RemNote71 is chunk 16 (import/export); whether another RemNote chunk owns trash is open |

## 2. Anytype, against `anytype-04-sync-encryption-api-dd983ac4.md` (91 lines)

| Item                                                                                                       | Verdict                                                 |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Delete archives an object, and archived objects are restorable (API)                                       | owned by Anytype04 §2.4 (zero credit for the bare fact) |
| **Bin retention is indefinite** ("All Objects stay in the Bin indefinitely")                               | not found in Anytype04 → candidate                      |
| **Bin locations** (`Channel Settings > Preferences > Bin`; `Sidebar > Manage Sections > Bin`)              | not found in Anytype04 → candidate                      |
| **Restore fidelity**: returns links and settings, including Types, Properties and Templates                | not found in Anytype04 → candidate                      |
| **Bin search and sort by deletion date**, with objects that have no deletion date                          | not found in Anytype04 → candidate                      |
| **Cleanup suggestions** (`Created In`, `Link Removed From`), dismiss or delete permanently                 | not found in Anytype04 → candidate                      |
| Deleting a Type prompts to delete all Objects with it; deleting a Query or Collection can preserve entries | not found in Anytype04 → candidate                      |
| Block is a link to an Object, so deleting a block leaves the Object alive                                  | not found in Anytype04 → candidate                      |
| Permanent delete confirms every time                                                                       | not found in Anytype04 → candidate                      |

## 3. Anki, against `anki-03-templates-addons-sync-ec878adf.md` (96 lines)

| Item                                                                                                                                                                                                                                                                                              | Verdict                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Normal merge, both reviews recorded, latest-answered state, schema one-way choice, media add/remove/replace rules                                                                                                                                                                                 | owned by Anki03 §2.5 (zero credit)                |
| **Automatic backups**: 30-minute default, card text and scheduling only, no media, forced by a one-way download or `.colpkg` import or Check Database, pruned after two days with configurable daily/weekly/monthly counts, local only, restore disables automatic sync and backups until restart | not found in Anki03 (no backups page) → candidate |
| **`deleted.txt`** deletion log, importable, per profile                                                                                                                                                                                                                                           | not found in Anki03 → candidate                   |
| **Force-direction preference** (`Tools > Preferences > Network`, "force changes in one direction") as the documented way to undo a mistaken deletion                                                                                                                                              | not found in Anki03 §2.5 → candidate              |

## 4. Comparisons still open

- Obsidian File Recovery and Sync version history (P2B): chunk-05 not available. Open.
- Anytype01 and Anytype02: not available. Any Anytype item above that they already own cannot be
  ruled out, so the Anytype candidates stay provisional.
- RemNote trash, undo and orphan tools: RemNote71 is chunk 16 only. If another RemNote chunk covers
  them, those candidates drop.

## 5. Surviving candidates, in one line each

1. RemNote Complete Trash for programmatic deletion.
2. RemNote per-document Drawing Trash for strokes.
3. RemNote Check Orphans.
4. RemNote's seven-route recovery ordering, with "missing" separated from "deleted".
5. Anytype Bin: indefinite retention, locations, search and sort.
6. Anytype restore fidelity: links, settings, Types, Properties, Templates.
7. Anytype Cleanup suggestions and the two orphan rules.
8. Anytype structural deletion rules: Type prompt, Query/Collection entry preservation, block-as-link.
9. Anki backup mechanics: interval, media exclusion, forced triggers, pruning, local-only, automation paused on restore.
10. Anki `deleted.txt` importable deletion log.
11. Anki's force-direction preference as the recovery route for a mistaken deletion.

Eleven candidates, all single-product, none credited until the three open comparisons close.
