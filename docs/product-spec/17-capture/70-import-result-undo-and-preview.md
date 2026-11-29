# 17.70 Import result, undo and preview

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the real deck import contract and how undo and preview should work on it, grounded in `apps/web/src/server/handlers/import/route.ts`, `apps/web/src/lib/import-summary.ts`, `apps/web/tests/import-summary.test.ts` and `apps/web/app/backup/page.tsx` (read). Capture imports are 17.43.

### IRS-001 Deck import contract and result summary
- **Parent / sub-features:** IRS-000 import result. Children IRS-002, IRS-003.
- **What it does:** The one real importer today is the deck import; capture import (17.43) reuses its contract and wording instead of inventing new ones.
- **Rules and edge cases:**
  1. Verified contract in `/api/import`: body `{kind: 'apkg'|'txt'|'json', payload, deckName?}`; `apkg` is base64 capped at 52428800 characters, `txt` and `json` at 10485760 characters; the JSON body cap is the base64 cap plus 65536 bytes; deck name is trimmed, 1 to 200 characters.
  2. Verified: every import creates a NEW deck; a name collision gets the suffix ' (import 2)', ' (import 3)' and so on; the deck gets emoji 'inbox tray' and the description 'Imported (<kind>) on <YYYY-MM-DD>'; running the same file twice makes two decks with duplicate cards (no duplicate detection).
  3. Verified: each card is checked with `validateCardContent`; invalid cards are counted in `rejectedCards` and skipped; valid cards are inserted in one transaction in chunks of 50, so there is never a half inserted deck; the reply is status 201 with `{ok, deckId, deckName, imported, rejectedCards, skippedModels}`.
  4. Verified in `summarizeImport`: the headline is 'Imported N card' or 'Imported N cards'; the warning lists rejected cards with singular or plural wording, and unsupported note types (at most 5 names, 40 characters each with a trailing ellipsis character, blanks ignored, 'and N more'); it never invents counts or reasons the API did not return.
  5. Verified in `apps/web/app/backup/page.tsx`: the page logs the summary as a status line of kind `warn` or `ok` and refreshes the decks list; a failure logs kind `error` with the server text or 'import failed'.
  6. Verified test: a partial import renders 'Partly imported.' with `role="alert"` and a text label, so the state is not color only.
  7. Rule for capture import: the same four numbers (imported, rejected, skipped types, new container name) are returned and summarized by the same function shape.
  8. Gap: the result has no per card reasons, so the user cannot fix rejected cards; proposal: return the first 20 rejection reasons `{index, reason}`.
- **Data:** Response `{ok, deckId, deckName, imported, rejectedCards, skippedModels[]}` (verified); proposed `rejections[{index, reason}]`.
- **API and events:** POST `/api/import` (exists).
- **UI:** A status line with the headline, an amber warning line and an alert role when partial.
- **Repo placement:** `packages/core/src/apps/web/src/server/handlers/import/route.ts, apps/web/src/lib/import-summary.ts (exist).ts` (new), tests `packages/core/tests/import-summary.ts (exist).test.ts` (new)
- **Dependencies:** SPT-001
- **Acceptance:**
  - [ ] A clean file reports 'Imported 120 cards' with no warning.
  - [ ] A file with 3 invalid cards reports '3 cards were not imported because they failed validation.'
  - [ ] A name collision produces ' (import 2)'.
  - [ ] The same file imported twice creates two decks.
  - [ ] A partial import is announced as an alert.
- **Test plan:** Existing tests ('a clean import has no warning', 'reports rejected cards with a correct singular and plural', 'names skipped note types and does not invent counts or reasons', 'says both when both happened, and keeps an import of zero visible', 'caps the names shown, truncates long names and ignores blanks', 'a partial import is visibly a warning, announced, and labelled in text') in `apps/web/tests/import-summary.test.ts` (read). New route tests: `collision_suffix_import_2_import_3`, `invalid_card_skipped_counted`, `no_half_deck_on_failure`, `apkg_over_52428800_refused`, `txt_over_10485760_refused`, `same_file_twice_two_decks`.
- **Sources:** `apps/web/src/server/handlers/import/route.ts`, `apps/web/src/lib/import-summary.ts`, `apps/web/tests/import-summary.test.ts` and `apps/web/app/backup/page.tsx` (read).
- **Baseline:** `[x]` the importer, its limits and the summary with six tests exist (verified). Rejection reasons and duplicate detection are `[ ]`.
- **Arabic and RTL:** The summary sentences exist in Arabic with plural forms.

### IRS-002 Undo an import
- **Parent / sub-features:** IRS-001, SPT-006.
- **What it does:** Because every import makes one new deck, undo can be exact and cheap; the spec defines it on the real shape.
- **Rules and edge cases:**
  1. Verified: the import reply includes `deckId` and the deck description carries the import date; the cards of the import all belong to that one new deck.
  2. Verified in `packages/db/src/schema.ts` (line about 2004): one table's `deck_id` uses `onDelete: 'set null'`, so a deck delete does not remove every dependent row; the undo must list what it removes first (cards, review log rows) and not rely on cascades (unverified for cards).
  3. Rule: Undo import is offered on the result line for 7 days (matches SPT-006) and deletes the deck `deckId` and its cards only if no card of it has been reviewed since import; if reviews exist the dialog says how many cards have review history and offers 'Keep reviewed cards' (move them into a deck named 'Kept from import') or 'Delete everything'.
  4. Rule: the confirm dialog states the deck name and card count ('Delete deck Biology (import 2) and its 120 cards?'), focuses Cancel and is reachable by keyboard.
  5. Rule: the deck delete uses the existing deletion path so sync tombstones are written (verified tombstones exist, `packages/db/src/schema.ts` `sync_tombstones`), and other devices drop the deck too.
  6. Rule: undo of a deck that the user renamed or edited still works by id; the dialog shows the current name.
  7. Rule: after undo the status line says 'Import undone. 120 cards removed.'; the event is `import.undone {deckId, removed}`.
- **Data:** No new table; import record `{deckId, importedAt, kind}` can be read from the deck description or stored (proposal).
- **API and events:** `DELETE` of the deck (exists); `POST /api/import/undo {deckId}` (new, proposal).
- **UI:** Undo button on the result line, confirm dialog with counts and the keep reviewed choice.
- **Repo placement:** `packages/core/src/apps/web/app/backup/page.tsx (exists), undo route (new).ts` (new), tests `packages/core/tests/page.tsx (exists), undo route (new).test.ts` (new)
- **Dependencies:** IRS-001, SPT-006
- **Acceptance:**
  - [ ] Undo within 7 days with no reviews removes the deck and cards.
  - [ ] With 10 reviewed cards the dialog offers Keep reviewed cards.
  - [ ] A tombstone is written for the deck.
  - [ ] The dialog focuses Cancel.
  - [ ] After day 7 the Undo button is gone.
- **Test plan:** Tests (new): `undo_unreviewed_removes_deck_and_cards`, `undo_with_reviews_offers_keep`, `keep_reviewed_moves_cards`, `undo_writes_tombstone`, `undo_dialog_focus_cancel`, `undo_gone_after_7_days` (fake clock), `undo_renamed_deck_by_id`.
- **Sources:** `apps/web/src/server/handlers/import/route.ts`, `apps/web/src/lib/import-summary.ts`, `apps/web/tests/import-summary.test.ts` and `apps/web/app/backup/page.tsx` (read) and `packages/db/src/schema.ts` (read in part).
- **Baseline:** `[ ]` no import undo exists; the deck id and deletion tombstones it needs exist (verified).
- **Arabic and RTL:** Dialog text exists in Arabic.

### IRS-003 Import preview before writing
- **Parent / sub-features:** IRS-001.
- **What it does:** A dry run lets the user see what an import will do before a deck exists.
- **Rules and edge cases:**
  1. Rule: the importer gets a `dryRun: true` flag; it parses and validates exactly as a real import but writes nothing and returns the same counts plus 5 sample cards (front text cut at 80 characters).
  2. Verified: parsing and validation already happen before the transaction in `POST`, so a dry run is a return before `withTransaction` (the transaction starts only after `uniqueDeckName`).
  3. Rule: the preview says 'Will import 118 cards, 2 will be skipped, 1 note type is not supported: Cloze (legacy)' using the same wording of `summarizeImport` in the future tense.
  4. Rule: the preview shows the final deck name including a collision suffix and says 'A new deck will be created'.
  5. Rule: the Import button is disabled until the preview has loaded; a refused file (size cap, bad base64) shows its error in the preview step.
  6. Rule: preview of a 50 MB base64 file runs in the same request size limits and takes under 10 seconds on the reference laptop (proposal).
  7. Rule: a dry run never creates a deck name reservation.
- **Data:** Response `{ok, dryRun: true, wouldImport, wouldReject, skippedModels, deckName, samples[]}` (proposal).
- **API and events:** POST `/api/import` with `dryRun` (extend).
- **UI:** Step 1 choose file, step 2 preview with counts and samples, step 3 Import.
- **Repo placement:** `packages/core/src/apps/web/src/server/handlers/import/route.ts (exists), backup page (exists).ts` (new), tests `packages/core/tests/route.ts (exists), backup page (exists).test.ts` (new)
- **Dependencies:** IRS-001
- **Acceptance:**
  - [ ] A dry run leaves the deck count unchanged.
  - [ ] The counts equal those of the real import for the same file.
  - [ ] The preview deck name matches the real one.
  - [ ] Import is disabled until the preview exists.
  - [ ] A bad base64 payload errors in the preview step.
- **Test plan:** Tests (new): `dry_run_creates_nothing`, `dry_run_counts_equal_real`, `dry_run_deck_name_with_suffix`, `import_button_disabled_until_preview`, `dry_run_bad_base64_error`, `dry_run_future_tense_text`.
- **Sources:** `apps/web/src/server/handlers/import/route.ts`, `apps/web/src/lib/import-summary.ts`, `apps/web/tests/import-summary.test.ts` and `apps/web/app/backup/page.tsx` (read).
- **Baseline:** `[ ]` no dry run exists; the validation order that makes it easy is verified in the route.
- **Arabic and RTL:** Preview text exists in Arabic.
