# 10.71 Importing cards from a CSV

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the simplest door into the learning lane: a two-column file of fronts and backs. Anki package import is `13-anki-import.md` (IMP-001's family); the card model is CRD-001's family; the starter-deck precedent for repo-local definitions is DKC-008.

Read in the tree before writing:

- IMP-001's family handles Anki packages with scheduling data; a CSV has no scheduling, no media structure and no note types, so its rules are smaller and must not borrow Anki's.
- `cards` carries `source` and `sourceKey`; a CSV import assigns both per row, so re-import updates in place per CRD-001 rule 4 instead of duplicating.

### CIM-001 The learner picks a CSV, maps its columns to fields in a preview, and sees exactly what will be created before anything is written

- **Parent / sub-features:** root of 10.71. Children CIM-002 (the write), CIM-003 (re-import and updates).
- **What it does:** The import flow reads the file, guesses the column mapping, shows the first rows as cards in a preview with the count, and imports only on confirm.
- **Rules and edge cases:**
  - 1. The parser honors RFC 4180 quoting and lets the learner state the delimiter when the guess is wrong, because a comma inside an answer is ordinary text and a wrong delimiter guess is a silent scramble.
  - 2. The preview shows the first several rows mapped to front and back, the total count and the target deck, because importing two hundred rows on a wrong mapping is a cleanup nobody should have to do.
  - 3. An optional tag column and an optional extra column map to the card's tags and a named extra field, stated in the mapping step, because vocabulary lists carry more than two facts and dropping them silently loses data.
  - 4. Rows that fail validation (empty front, over-length fields) are listed with their line numbers before import, and the learner chooses to skip them or fix the file, per CRD-001's validator, because a half-failed import that says nothing strands the learner between two states.
  - 5. Everything runs locally on the file the learner picked; no upload to any service, per the learning lane's local-first rule, because a word list is content and content does not leave the device without a reason.
  - 6. A test imports a quoted, comma-bearing file and asserts the parsed cards.
  - 7. A test imports with failing rows and asserts the listed lines and the skip path.
- **Data:** no new tables; the import reads the file in memory.
- **API and events:** the local import path. Event `deck.csv_imported` with the count.
- **UI:** the file picker, the mapping step and the preview.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`), the import page, tests (`new`).
- **Dependencies:** CRD-001, DKC-001.
- **Acceptance:**
  - [ ] Real CSV parsing with a stated delimiter.
  - [ ] Preview with mapping and count.
  - [ ] Failing rows listed by line.
  - [ ] Fully local.
- **Test plan:** a parsing test; a failing-rows test.
- **Sources:** our design.
- **Baseline:** `[ ]` no CSV import exists; 13's file owns Anki packages only.
- **Arabic and RTL:** The mapping step and preview mirror, and Arabic content in the file is preserved byte for byte.

### CIM-002 Importing creates new cards in the stated deck with a recorded source, never touching existing cards

- **Parent / sub-features:** CIM-001. Children CIM-002.1 (the write), CIM-002.2 (the report).
- **What it does:** Confirming writes the mapped rows as new cards with `source` naming the import and a per-row `sourceKey`; the summary states created and skipped counts.
- **Rules and edge cases:**
  - 1. Each row writes one card through the ordinary validation path (CRD-001's validator), never a side door, because imported cards must satisfy the same invariants as typed ones.
  - 2. Every created card carries `source` naming the file and date and a `sourceKey` scoped to the file and row, per CRD-001's shared-field rule, because re-import and provenance (PRV-001's family) both stand on it.
  - 3. The import is one transaction per stated batch with a resume-safe report, because a crashed import that leaves no record of how far it got invites a duplicate-creating retry.
  - 4. The summary states created, skipped and their reasons, with the deck linked, per the honest-counts discipline, because "import complete" with no numbers is a guess dressed as a result.
  - 5. Created cards enter the new-card queue under the deck's ordinary intake (DKC-004's family), because an import must not dump two hundred due cards on today's session.
  - 6. A test imports and asserts the counts, the sources and the queue state.
  - 7. A test interrupts mid-import and asserts the report permits a safe resume.
- **Data:** writes `cards` with `source`, `sourceKey`; an import report row (`new`, migration placeholder).
- **API and events:** the import write path. Events per CIM-001 plus `deck.cards_created`.
- **UI:** the progress and the summary.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`), tests (`new`).
- **Dependencies:** CIM-001, CRD-001, DKC-004, PRV-001.
- **Acceptance:**
  - [ ] One validator path.
  - [ ] Source and sourceKey on every card.
  - [ ] Honest counts; ordinary intake.
- **Test plan:** a write test; a resume test.
- **Sources:** our design.
- **Baseline:** `[ ]` no CSV write path exists.
- **Arabic and RTL:** The summary and progress are translated with localized counts.

### CIM-003 Re-importing a changed file updates matching rows by `sourceKey` and reports new, changed and gone, never duplicating

- **Parent / sub-features:** CIM-001. Children CIM-003.1 (the match), CIM-003.2 (the three buckets).
- **What it does:** Importing the same file again after edits matches rows to existing cards by `sourceKey`; the preview names new, changed and missing rows, and the write applies exactly those facts.
- **Rules and edge cases:**
  - 1. Matching is by `sourceKey` alone, per CRD-001 rule 4's re-import discipline, because content matching mistakes an edit for a new card and duplicates it.
  - 2. A changed row updates the card's content and keeps its scheduling state, per the shared rule, because fixing a typo in the file must not reset a year of learning.
  - 3. A row the learner edited in-app is flagged in the preview as locally changed, with the choice to keep the local version or take the file's, because silently overwriting the learner's fix is the import that teaches people never to import again.
  - 4. Rows missing from the new file are listed as gone with the choice to remove or keep the cards, never auto-deleted, because an absent row is an ambiguous signal and deletion is the learner's call (DKC-005's discipline).
  - 5. The report states new, updated, kept-local and removed counts, per the honest-counts discipline.
  - 6. A test re-imports with edits and asserts the three buckets and the scheduling preservation.
  - 7. A test with a locally edited card asserts the flag and both choices.
- **Data:** the import report row (CIM-002).
- **API and events:** the import write path. Event `deck.csv_reimported` with the bucket counts.
- **UI:** the re-import preview with its three buckets and the local-change choices.
- **Repo placement:** core `packages/core/src/csv-import/` (`new`), tests (`new`).
- **Dependencies:** CIM-002, CRD-001, DKC-005.
- **Acceptance:**
  - [ ] Match by sourceKey only.
  - [ ] Updates preserve scheduling.
  - [ ] Local edits flagged, never overwritten silently.
  - [ ] Gone rows never auto-delete.
- **Test plan:** a bucket test; a local-edit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no CSV re-import exists.
- **Arabic and RTL:** The bucket labels and choices are translated.
