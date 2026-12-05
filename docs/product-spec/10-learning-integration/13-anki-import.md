# 10.13 Anki package import

**Status:** reachable - `packages/core/src/anki-export.ts` exists and the import graph reaches it; `packages/core/tests/anki-export-math.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `8f1ee6a9` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file is the full-template form of the import bullets that were in `03-import-tts-card-stats.md` (IMP-001 to IMP-012); the ids are unchanged and the brief is now an index. Text to speech and per-card stats are `14-tts-and-card-stats.md`.

Read in the tree before writing:

- `packages/core/src/anki-import/`, `anki-import.ts`, `anki.ts`, `anki-export.ts` and `anki-connect/` exist. What they preserve is not verified here; IMP-004 is where that gets pinned by a fixture.
- `packages/db/src/backup.ts` provides `backupAll`, which IMP-001 uses before a write.
- `packages/core/src/media.ts` and `html-scan.ts` are the existing media and HTML handling; a card field is HTML and is scanned before it is stored.
- Review history lives in `revlog`, and its `id` is an epoch-millisecond value, which matters for IMP-007.
- `../research/gap8-learning-mechanics-detail.md` is docs only; its revlog numeric mappings are unconfirmed and are not adopted (STC-007 keeps that rule).

### IMP-001 An import takes a backup first and refuses to start if it fails

- **Parent / sub-features:** root of 10.13. Children IMP-002 (preview), IMP-008 (transaction).
- **What it does:** Before writing anything, the import takes a whole-database backup through `backupAll`, shows the file path, and aborts if the backup fails.
- **Rules and edge cases:**
  - 1. The backup is the existing `backupAll` envelope, so a restore path already exists for it (XAR-005).
  - 2. The path is shown to the user and kept in the import report, so a later question about the pre-import state has an answer.
  - 3. A failed backup aborts before any write, with the failure named, and nothing is left half-done.
  - 4. The backup is taken even for a small package, because a small package can still merge into a large deck.
  - 5. The backup is not deleted by the import; cleanup is the user's choice or a stated retention rule.
  - 6. A disk-space failure is distinguished from a permission failure in the message, because the fix differs.
  - 7. The backup completes before the package is even fully parsed, so a parse failure also leaves a backup in place.
  - 8. A test forces a backup failure and asserts no write reached the database.
  - 9. The import report states the backup path and its size.
  - 10. A user who declines the backup cannot proceed, and the screen says why rather than disabling the button silently.
- **Data:** reads nothing new; writes through `backupAll`.
- **API and events:** the import route. Events `import.backup.taken`.
- **UI:** the import screen's first step with the path.
- **Repo placement:** `packages/db/src/backup.ts` (exists), `packages/core/src/anki-import/` (exists), tests (`new`).
- **Dependencies:** IMP-002, IMP-008, XAR-005.
- **Acceptance:**
  - [ ] A failed backup aborts before any write.
  - [ ] The path is shown and recorded.
  - [ ] A disk-space failure and a permission failure have different messages.
  - [ ] Declining the backup stops the import with a reason.
  - [ ] The report names the backup path and size.
- **Test plan:** a forced-backup-failure test; a path-recording test; a message test; a decline test.
- **Sources:** our design; `backupAll` is read in `packages/db/src/backup.ts`.
- **Baseline:** `[~]` the importer and `backupAll` both exist; the backup-first rule is not enforced.
- **Arabic and RTL:** The path is shown as a path; Arabic deck names inside the package keep their direction.

### IMP-002 A preview before writing, with the numbers that matter

- **Parent / sub-features:** IMP-001. Children IMP-003 (merge), IMP-005 (media).
- **What it does:** The import shows note count, card count, note types, deck names, media count and size, and duplicates found, before anything is written.
- **Rules and edge cases:**
  - 1. The preview is produced by parsing the package without writing, in the same shape as the dry run in IPT-001.
  - 2. Duplicate detection uses the stated rule (same note type and same first field after normalization) and reports the count it would skip.
  - 3. An unsupported construct is counted and listed with the card it came from (IMP-006).
  - 4. Media is counted and its total size shown, because it is the part that can fill a device.
  - 5. A package with more notes than a stated limit is refused at preview with the limit named, not during the write.
  - 6. The preview is cancellable and leaves nothing behind.
  - 7. A corrupt package fails at preview with the failing entry named.
  - 8. The numbers in the preview are compared with the result after import, and a mismatch is recorded in the report.
  - 9. The preview is required; there is no fast path that skips it.
  - 10. A test parses a fixture package and asserts each headline number.
- **Data:** none new.
- **API and events:** `POST /api/import/anki/preview`. Events `import.preview.ready`.
- **UI:** the preview screen with the counts and the duplicate list.
- **Repo placement:** `packages/core/src/anki-import/` (exists), tests with a fixture package (`new`).
- **Dependencies:** IMP-001, IMP-003, IPT-001.
- **Acceptance:**
  - [ ] Every headline number is shown before a write.
  - [ ] A duplicate count uses the stated rule.
  - [ ] An oversized package is refused at preview with the limit named.
  - [ ] A corrupt package names the failing entry.
  - [ ] Preview numbers are compared with the result.
- **Test plan:** a fixture preview test; an oversize test; a corrupt-package test; a preview-versus-result test.
- **Sources:** our design; the importer modules are read in the tree.
- **Baseline:** `[~]` the importer exists; the preview contract is not written down.
- **Arabic and RTL:** Deck and note-type names keep their script; the counts use the reader's digits.

### IMP-003 Merge or replace is an explicit choice, and duplicate detection is stated

- **Parent / sub-features:** IMP-002. Children IMP-003.1 (merge), IMP-003.2 (update), IMP-003.3 (replace).
- **What it does:** The user chooses merge or replace, merge is the default, and an update-existing option is separate from add-new, with the duplicate rule written where the choice is made.
- **Rules and edge cases:**
  - 1. The duplicate rule is: same note type and same first field, compared after the normalization stated in ARB-001.
  - 2. Merge adds new notes, skips duplicates, and updates an existing note only when the separate update option is on.
  - 3. Replace removes the target deck's cards before writing, and requires a typed confirmation because the backup is the only way back.
  - 4. The choice is shown with its effect on the counts from the preview, so a user sees how many notes each choice would add.
  - 5. A merge into a deck that has been renamed matches by deck identity, not by name, so a rename does not create a second deck.
  - 6. An update overwrites the fields the package provides and leaves fields the package does not, and the report lists the overwritten fields.
  - 7. A duplicate detected on the second field but not the first is not treated as a duplicate, and the report says the rule used.
  - 8. Re-importing the same package under merge is idempotent (IMP-011).
  - 9. The chosen option is stored with the report, so a later question about what an import did can be answered.
  - 10. A test runs all three choices on one fixture and asserts the resulting counts.
- **Data:** import report fields (`new`).
- **API and events:** the import route. Events `import.merged`, `import.replaced`.
- **UI:** the choice with the per-option counts.
- **Repo placement:** `packages/core/src/anki-import/` (exists), tests (`new`).
- **Dependencies:** IMP-002, IMP-011, ARB-001.
- **Acceptance:**
  - [ ] Merge is the default.
  - [ ] Update-existing is separate from add-new.
  - [ ] Replace requires a typed confirmation.
  - [ ] Matching uses deck identity, not name.
  - [ ] The rule used is stated in the report.
  - [ ] All three choices produce pinned counts on one fixture.
- **Test plan:** a three-choice fixture test; a renamed-deck test; a second-field duplicate test; a confirmation test.
- **Sources:** our design; the brief's rule is kept and made precise.
- **Baseline:** `[ ]` the choice and the duplicate rule are not implemented as a stated contract.
- **Arabic and RTL:** Normalization for duplicate detection must not strip Arabic diacritics that change the word; the rule states what it normalizes, and a test covers an Arabic first field.

### IMP-004 Queue enrollment and due-state preservation are separate options

- **Parent / sub-features:** IMP-002. Children IMP-004.1 (enroll), IMP-004.2 (preserve), IMP-004.3 (approximation).
- **What it does:** An imported card either enters the new queue or keeps its due date, interval and lapse count, and the two are separate choices with the approximation stated when preserving.
- **Rules and edge cases:**
  - 1. Enroll only puts every imported card in the new queue, regardless of what the package says.
  - 2. Preserve carries due date, interval, stability or ease, and lapse count, and states "scheduling approximated" because the source scheduler is not FSRS.
  - 3. The conversion from an SM-2 style state to FSRS state is documented, labeled an approximation, and kept in one function.
  - 4. A card with no review history preserves nothing and enrolls, whatever the option says, and the report counts those.
  - 5. A preserved due date in the past is scheduled at the next session rather than flooding the queue, and the report says how many were moved.
  - 6. Lapse counts carry over as counts, and they feed the leech rule (STC-004), so a leech stays a leech.
  - 7. The two options are independent of merge or replace (IMP-003), so all four combinations are valid and tested.
  - 8. A test imports a fixture with known due state and asserts each field after import.
  - 9. The report states the option chosen and how many cards were approximated.
  - 10. Preserving never writes a review into `revlog`; only the card state changes, because a fabricated review would corrupt stats (STC-001).
- **Data:** card scheduling fields; no new table.
- **API and events:** the import route. Events `import.state.preserved`.
- **UI:** the two toggles with the approximation note.
- **Repo placement:** `packages/core/src/anki-import/` (exists), `packages/core/src/fsrs.ts` (exists), tests (`new`).
- **Dependencies:** IMP-003, IMP-007, STC-001.
- **Acceptance:**
  - [ ] Enroll and preserve are separate and both work with merge and replace.
  - [ ] The approximation is shown before the import.
  - [ ] A card with no history enrolls under either option.
  - [ ] A past due date moves to the next session and is counted.
  - [ ] No fabricated `revlog` row is written.
  - [ ] Each field is asserted from a known fixture.
- **Test plan:** a fixture state test per field; a four-combination test; a no-history test; a revlog-absence check.
- **Sources:** our design; `fsrs.ts` is the scheduler of record.
- **Baseline:** `[ ]` the two options are not implemented as separate choices.
- **Arabic and RTL:** No direction-specific behavior beyond field text preservation.

### IMP-005 Media is checked, renamed and referenced, never silently dropped

- **Parent / sub-features:** IMP-002. Children IMP-005.1 (type), IMP-005.2 (collision), IMP-005.3 (missing).
- **What it does:** Imported media is checked against the allowed types and size, renamed on collision, and its references in card fields are rewritten; a missing file is reported.
- **Rules and edge cases:**
  - 1. The media type allow-list is the one the upload route already enforces, not a second list.
  - 2. A file over the size cap is skipped with a report line naming the card, and the card still imports without it.
  - 3. A name collision is resolved with a suffix and every reference in every field is rewritten to the new name.
  - 4. A reference to a file not in the package is reported and left as a broken reference, not removed, so the user can see what is missing.
  - 5. The rewriting uses the existing HTML handling in `html-scan.ts`, so a reference inside an attribute is found as well as one in text.
  - 6. A media file whose extension disagrees with its content is refused and reported, rather than stored under a misleading type.
  - 7. The report counts imported, skipped and missing media separately.
  - 8. A test imports a fixture with a collision, a missing file and an oversized file, and asserts the resulting fields.
  - 9. Media is written inside the same transaction as the deck it belongs to (IMP-008).
  - 10. Media import never fetches a remote URL; a field pointing at a URL is left as a URL and counted in the report.
- **Data:** media rows through the existing media path.
- **API and events:** the import route. Events `import.media.imported`, `import.media.skipped`.
- **UI:** the report's media section.
- **Repo placement:** `packages/core/src/anki-import/` (exists), `packages/core/src/media.ts`, `html-scan.ts` (exist), tests (`new`).
- **Dependencies:** IMP-002, IMP-008, the media path in `packages/core/src/media.ts`.
- **Acceptance:**
  - [ ] The type allow-list is shared with the upload route.
  - [ ] A collision renames and rewrites every reference.
  - [ ] A missing file is reported and left broken.
  - [ ] An extension mismatch is refused.
  - [ ] No remote URL is fetched.
- **Test plan:** a fixture with collision, missing and oversize files; an attribute-reference test; a URL test.
- **Sources:** our design; `media.ts` and `html-scan.ts` are read in the tree.
- **Baseline:** `[~]` media handling exists for uploads; the import path is not pinned by tests.
- **Arabic and RTL:** File names keep their script; a reference inside an Arabic field is still found.

### IMP-006 An unsupported construct imports as text with a visible marker

- **Parent / sub-features:** IMP-002. Children IMP-006.1 (supported set), IMP-006.2 (marker).
- **What it does:** Cloze, image occlusion and conditional template fields import as far as our card types support them, and anything unsupported becomes plain text with a marker and a report count.
- **Rules and edge cases:**
  - 1. The supported set is stated per card type, next to the card-type definitions, so it is one list rather than a comment in the importer.
  - 2. A cloze note imports as our cloze card, with the deletions preserved and the syntax converted to ours.
  - 3. An image occlusion note imports as our occlusion card when the image is present, and as an image plus text when it is not.
  - 4. A conditional template field is evaluated once at import with the stated rule, and the raw template is kept in the report, because a re-evaluation later would change the card silently.
  - 5. An unsupported construct becomes plain text with a visible marker in the field, so a reader sees that something was lost.
  - 6. The report counts each unsupported construct by kind, so a package with fifty of them is obvious.
  - 7. The marker text is translated, and the raw original is kept in the report, not in the card.
  - 8. A test imports one fixture per supported construct and one per unsupported kind, and asserts the result and the count.
  - 9. A construct that would change the meaning if flattened is called out separately in the report, so the user can decide whether to keep the card.
  - 10. No construct is dropped silently, including one the importer does not recognize at all.
- **Data:** none new.
- **API and events:** the import route. Events `import.unsupported`.
- **UI:** the report's unsupported section.
- **Repo placement:** `packages/core/src/anki-import/` (exists), `packages/core/src/cards.ts` (exists), tests (`new`).
- **Dependencies:** IMP-002, CRD-001.
- **Acceptance:**
  - [ ] The supported set is one list next to the card types.
  - [ ] Cloze and occlusion import into our card types.
  - [ ] A conditional template is evaluated once and the raw kept in the report.
  - [ ] An unsupported construct gets a marker and a count.
  - [ ] An unrecognized construct is counted, not dropped.
- **Test plan:** a fixture per construct; an unsupported-count test; a conditional-template test.
- **Sources:** our design; `cards.ts` holds the card types.
- **Baseline:** `[~]` card types exist; the per-type supported set is not written down.
- **Arabic and RTL:** Markers are translated and render inside the field's own direction.

### IMP-007 Review history import is optional and never faked

- **Parent / sub-features:** IMP-004. Children IMP-007.1 (events), IMP-007.2 (merge).
- **What it does:** A package's review history can be imported as events, and it is never merged into live scheduler state unless the preserve option is on.
- **Rules and edge cases:**
  - 1. Imported history lands in `revlog` as events with a stated `source` value, so a stats query can separate it from real reviews (STC-001).
  - 2. The event time comes from the package, not from the import time, so a heatmap shows the real history.
  - 3. The `revlog` id is an epoch-millisecond value; imported events take an id derived from their own timestamp plus a suffix, and a collision is resolved rather than overwriting a real review.
  - 4. Imported events never change a card's scheduling state on their own; only the preserve option does that (IMP-004 rule 10).
  - 5. A grade in the package maps to our grade scale through one stated table, and an unmappable grade is recorded as a stated default with a report line.
  - 6. The import report counts imported events and unmapped grades.
  - 7. A package with no history imports cleanly and the report says history was absent rather than zero.
  - 8. A test imports a fixture with history and asserts the event count, the times and the source value.
  - 9. Stats and readiness ignore imported events where a real review is required, and the rule is stated in the stats entry (STA-001).
  - 10. Deleting an imported deck deletes its imported events with it, and the report says so.
- **Data:** `revlog` rows with a `source` value (`new` field).
- **API and events:** the import route. Events `import.history.imported`.
- **UI:** the history option with its warning.
- **Repo placement:** `packages/core/src/anki-import/` (exists), `packages/db/src/schema.ts` `revlog` (exists), tests (`new`).
- **Dependencies:** IMP-004, STC-001, STA-001.
- **Acceptance:**
  - [ ] Imported events carry a distinct source value.
  - [ ] Event times come from the package.
  - [ ] An id collision does not overwrite a real review.
  - [ ] History alone does not change scheduling.
  - [ ] An unmappable grade is recorded with a report line.
- **Test plan:** a fixture history test; an id-collision test; a no-history test; a stats-separation test.
- **Sources:** our design; the `revlog` shape is read in `schema.ts`.
- **Baseline:** `[~]` `revlog` exists; there is no source field and no import path for history.
- **Arabic and RTL:** No direction-specific behavior.

### IMP-008 One transaction per deck, and a failure names the deck

- **Parent / sub-features:** IMP-001. Children IMP-008.1 (scope), IMP-008.2 (report).
- **What it does:** Each deck imports in its own transaction, so a failure rolls back that deck only and the report names it.
- **Rules and edge cases:**
  - 1. The transaction boundary is the deck, including its cards, its media rows and its imported events.
  - 2. A failure in one deck does not roll back a deck that already committed, and the report lists both.
  - 3. The failure message names the deck, the card and the failing step, because a deck name alone is not enough to act on.
  - 4. A rolled-back deck leaves no media file behind, because the media write is inside the transaction.
  - 5. A partial import is stated as partial in the report, with the counts that did land.
  - 6. The import does not retry automatically; a retry is the user's choice and is idempotent under merge (IMP-011).
  - 7. A nested package with a shared media pool writes each file once, and a failure does not leave a file referenced by a rolled-back deck.
  - 8. A test forces a failure on the second of three decks and asserts the first stayed and the third was not attempted.
  - 9. The report is written even when the import fails entirely, so a user has a record.
  - 10. The transaction uses the same defer-foreign-keys pattern the restore path uses, so a circular reference inside one deck does not fail spuriously.
- **Data:** none new.
- **API and events:** the import route. Events `import.deck.failed`.
- **UI:** the report with per-deck status.
- **Repo placement:** `packages/core/src/anki-import/` (exists), `packages/db/src/backup.ts` (the defer pattern, exists), tests (`new`).
- **Dependencies:** IMP-001, IMP-005, IMP-011.
- **Acceptance:**
  - [ ] A failure rolls back only its deck.
  - [ ] The message names the deck, the card and the step.
  - [ ] No media file is left behind by a rollback.
  - [ ] A partial import is labeled partial with counts.
  - [ ] The report exists even on total failure.
- **Test plan:** a three-deck forced-failure test; a media-leftover check; a report-on-failure test.
- **Sources:** our design; the defer-foreign-keys pattern is read in `packages/db/src/backup.ts`.
- **Baseline:** `[ ]` no per-deck transaction boundary is stated.
- **Arabic and RTL:** Deck names in the report keep their script and direction.

### IMP-009 Add-ons and scripts are ignored and listed

- **Parent / sub-features:** IMP-002. Children IMP-009.1 (ignore), IMP-009.2 (report).
- **What it does:** Add-ons, scripts and anything executable inside a package are ignored, and the report lists what was ignored so the user knows the package expected them.
- **Rules and edge cases:**
  - 1. Nothing in a package is executed, ever, including a file that looks like a template script.
  - 2. Ignored entries are listed by path and kind in the report.
  - 3. A card that depends on an add-on for its rendering imports as plain text with the marker rule (IMP-006 rule 5).
  - 4. A package containing an executable is not refused; it is imported with the executable ignored, because refusing would block a legitimate export.
  - 5. The ignore rule is stated on the import screen before the import, not only in the report.
  - 6. A test imports a fixture containing a script and asserts nothing ran and the report lists it.
  - 7. The report distinguishes ignored, unsupported and missing, so the three are not conflated.
  - 8. No file from a package is written to a location it could be executed from.
  - 9. A package path with a traversal sequence is refused at parse time, and the refusal names the entry.
  - 10. The ignore list is part of the report the user can download.
- **Data:** none new.
- **API and events:** the import route. Events `import.entry.ignored`.
- **UI:** the report's ignored section and the note on the import screen.
- **Repo placement:** `packages/core/src/anki-import/` (exists), tests (`new`).
- **Dependencies:** IMP-002, IMP-006.
- **Acceptance:**
  - [ ] No package content is executed.
  - [ ] Ignored entries are listed by path and kind.
  - [ ] A path traversal is refused with the entry named.
  - [ ] The ignore rule is shown before the import.
  - [ ] Ignored, unsupported and missing are reported separately.
- **Test plan:** a script-containing fixture; a traversal fixture; a report-section test.
- **Sources:** our design.
- **Baseline:** `[ ]` the ignore rule is not stated as a contract.
- **Arabic and RTL:** File paths stay as written; the note is translated.

### IMP-010 Large packages stream, with limits against a decompression bomb

- **Parent / sub-features:** IMP-002. Children IMP-010.1 (stream), IMP-010.2 (limits).
- **What it does:** A large package is read as a stream with progress, and entry-count and decompressed-size limits stop a package that would expand without bound.
- **Rules and edge cases:**
  - 1. The package is read entry by entry, never fully decompressed into memory.
  - 2. The decompressed size is counted as it is read and stops at a stated cap, with the cap named in the refusal.
  - 3. The entry count has its own cap, because a package with a million tiny entries is a different attack from one huge file.
  - 4. A per-entry size cap stops a single enormous file, and the report names the entry.
  - 5. The numeric caps are `[unverified]` in the brief and stay `proposal` here until measured on a real large package.
  - 6. Progress is a phase and a percentage, and the preview stage shows its own progress.
  - 7. A refused package leaves nothing written and reports which cap was hit.
  - 8. A test uses a package with a high compression ratio and asserts the cap fires before the write.
  - 9. The caps are configurable in one place and a change is audited.
  - 10. Memory use during a large import is measured in a test, so a regression is visible.
- **Data:** none new.
- **API and events:** the import route. Events `import.limit.refused`.
- **UI:** progress and the refusal message.
- **Repo placement:** `packages/core/src/anki-import/` (exists), tests (`new` with a generated bomb fixture).
- **Dependencies:** IMP-002, IMP-009.
- **Acceptance:**
  - [ ] The package is streamed, not fully loaded.
  - [ ] Each of the three caps fires with its own message.
  - [ ] A refused package writes nothing.
  - [ ] Progress is shown per phase.
  - [ ] Memory use is measured.
- **Test plan:** a bomb fixture; a many-entries fixture; a big-single-entry fixture; a memory measurement.
- **Sources:** our design; the brief marks the numbers unverified and they stay proposal.
- **Baseline:** `[ ]` no caps are stated.
- **Arabic and RTL:** No direction-specific behavior.

### IMP-011 Re-importing the same package under merge is idempotent

- **Parent / sub-features:** IMP-003. Children IMP-011.1 (identity), IMP-011.2 (result).
- **What it does:** Importing the same package twice under merge changes nothing the second time, because every note is matched by the duplicate rule and skipped.
- **Rules and edge cases:**
  - 1. Identity is the note type plus the normalized first field, the same rule the duplicate detection uses (IMP-003 rule 1).
  - 2. The second import reports every note as skipped and writes no card, no media and no event.
  - 3. Media files already present are not rewritten, because a rewrite would change the modification time for no reason.
  - 4. Under replace, a second import replaces again, which is not idempotent by design and the report says so.
  - 5. Under update-existing, a second import overwrites the same fields with the same values and writes no new row, which is idempotent in effect.
  - 6. A note whose first field was edited by the user after the first import is not a duplicate any more, so a second import adds it; the report states the rule so this is not a surprise.
  - 7. A test imports a fixture twice and asserts the counts and the row counts are unchanged.
  - 8. The report for the second import is kept, so the pair can be compared.
  - 9. An idempotency check does not rely on a file hash, because the same content can be packaged differently.
  - 10. A user can see, before confirming, how many notes would be skipped as duplicates (IMP-002).
- **Data:** none new.
- **API and events:** the import route. Events `import.completed` with a skipped count.
- **UI:** the report's skipped count.
- **Repo placement:** `packages/core/src/anki-import/` (exists), tests (`new`).
- **Dependencies:** IMP-003, IMP-005.
- **Acceptance:**
  - [ ] A second merge import writes nothing.
  - [ ] Media is not rewritten.
  - [ ] Replace is stated as not idempotent.
  - [ ] An edited first field makes the note a new note, and the report says so.
  - [ ] Row counts are asserted unchanged after the second import.
- **Test plan:** a double-import test; an edited-first-field test; a media-mtime check.
- **Sources:** our design.
- **Baseline:** `[ ]` idempotency is not stated or tested.
- **Arabic and RTL:** The normalization in the duplicate rule must keep Arabic diacritics, so an Arabic first field is matched exactly; a test covers it.

### IMP-012 Export back to a package, after writing down what it preserves

- **Parent / sub-features:** root of 10.13, export side. Related IMP-004, XAR-002.
- **What it does:** Export back to a package is a separate item: `anki-export.ts` exists, and before it is offered as a feature, what it preserves and what it loses is written down and tested.
- **Rules and edge cases:**
  - 1. The export preserves the fields it can map, and the mapping is listed in the docs next to the card types.
  - 2. Scheduling state is exported only in the form the target format supports, and the loss is stated when it does not.
  - 3. Media is included and its references are rewritten to the package's own names.
  - 4. Our review history is not exported unless the target format can carry it, and the report says which events were left out.
  - 5. An occlusion card exports as an image plus its mask, because the target format has no mask concept, and the loss is stated.
  - 6. A round trip through the export and back into our importer is tested, and the differences are the documented ones only.
  - 7. The export runs as a job with an expiring link when it is large (XAR-003).
  - 8. The export states the format version it writes and refuses to write one this build cannot read back.
  - 9. The feature is listed in the UI only after the loss list and the round-trip test exist, so it is not offered as complete before it is.
  - 10. The existing `anki-export.ts` is read and its actual behavior is recorded before any change, because the brief says what it preserves was never verified.
- **Data:** none new.
- **API and events:** `GET /api/export/anki` (`new`). Events `export.completed`.
- **UI:** the export option with the loss note.
- **Repo placement:** `packages/core/src/anki-export.ts` (exists, unverified behavior), tests (`new`).
- **Dependencies:** IMP-004, IMP-006, XAR-002, XAR-003.
- **Acceptance:**
  - [ ] The loss list exists before the feature is offered.
  - [ ] Media is included and references rewritten.
  - [ ] A round trip differs only in the documented ways.
  - [ ] The format version is written and checked.
  - [ ] The existing behavior is recorded, not assumed.
- **Test plan:** a round-trip test; a media test; a version test; a documented-differences test.
- **Sources:** our design; the brief's warning that `anki-export.ts` behavior is unverified is carried forward.
- **Baseline:** `[~]` `anki-export.ts` exists; what it preserves is unverified.
- **Arabic and RTL:** Arabic fields and Arabic deck names round-trip unchanged, and the test uses them.
