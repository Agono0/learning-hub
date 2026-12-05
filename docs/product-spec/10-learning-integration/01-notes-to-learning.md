# 10.01 Notes that feed learning

**Status:** reachable - `packages/core/src/review.ts` exists and the import graph reaches it; `packages/core/tests/review.test.ts` imports it; not driven in a browser.

The product's reason to exist is learning. These features connect the workspace (blocks, databases, pages) to the study engine that already ships: FSRS scheduling, decks, quizzes, the planner, review, leagues and the dashboard. Nothing here is copied from another product, since Notion, Obsidian and AppFlowy do not ship an equivalent scheduler. Existing engine code is in `packages/core/src` (srs, fsrs, review, planner, weakness, gamification).

### LRN-001 [ ] Cards from blocks

Source: Obsidian community spaced-repetition plugins (idea only), Learning HUB
Priority: P0 for the notes story Effort: M Depends on: BLK-001, BLK-060 (toggle), existing deck model
Existing code: deck and card schemas in `packages/core`, card editor in the web app
Summary: Any block can become a card. Three authoring forms: a toggle block (title is the front, children the back), a cloze made from a highlighted range (BLK-029), and an explicit "Q:: A" line. The card keeps a reference to its source block so edits flow both ways.
Data model: `card_sources(card_id, page_id, block_id, range JSON NULL, source_hash, created_at)`. `source_hash` is the hash of the block text at generation time.
UX: a gutter icon on a block that has a card, a "make card" command in the slash menu and selection toolbar, a preview before saving, and a review-mode link back to the page.
Acceptance:

- Editing the source block marks the card "source changed" and offers update, keep old, or detach. Scheduling state (FSRS stability, difficulty) survives an update of the wording, and resets only if the user chooses "treat as new".
- Deleting the source block never deletes the card silently: the card is detached and shown with a notice.
- Cards made from a cloze hide only the marked range and render in right-to-left text correctly.
  Sub-features:
- [ ] LRN-001.1 Toggle to card.
- [ ] LRN-001.2 Cloze range to card with multiple deletions (c1, c2).
- [ ] LRN-001.3 Inline "Q:: A" syntax.
- [ ] LRN-001.4 Source link table and drift detection.
- [ ] LRN-001.5 Bulk "make cards from this page" with a review list before anything is created.
- [ ] LRN-001.6 Duplicate detection: the same front text in the same deck is flagged.

### LRN-002 [ ] Review without leaving the page

Source: Learning HUB
Priority: P1 Effort: M Depends on: LRN-001
Summary: A side panel on any page shows that page's due cards and lets the learner review them in place. The reviewed cards write the same FSRS log entries as the main review screen.
Acceptance: reviewing in the panel and in the main screen produce identical log rows and identical next-due dates for the same grade (shared function, tested); the panel works offline.
Sub-features:

- [ ] LRN-002.1 Panel UI with keyboard grading.
- [ ] LRN-002.2 Per-page due count in the page tree (PGS-001).
- [ ] LRN-002.3 Context mode: the card's page text shown after grading.

### LRN-003 [ ] Study databases

Source: Notion databases (study trackers are a common template), Learning HUB
Priority: P1 Effort: M Depends on: DBS-001, DBS-011
Summary: Built-in database templates: Course tracker (status, due dates, grade), Reading list, Assignment board, Exam countdown, Error log (mistakes by topic with a "turn into card" action).
Acceptance: each template is plain data (a JSON definition) installable from the template picker (PGS-012), has no network dependency, and passes the same schema validation as user databases.
Sub-features:

- [ ] LRN-003.1 Template definitions.
- [ ] LRN-003.2 Exam countdown property (days remaining formula, DBS-060).
- [ ] LRN-003.3 Error log to cards.
- [ ] LRN-003.4 Planner link: a database date property can feed the planner as a deadline.

### LRN-004 [ ] Planner and Today read pages and databases

Source: Learning HUB (planner and Today exist)
Priority: P1 Effort: M Depends on: LRN-003
Existing code: `packages/core/src/planner`, Today page
Summary: Checklist blocks with dates, and database rows with a date and "plan" flag, appear in Today and the planner with their estimated minutes. Completing in either place updates both.
Acceptance: a task has one source of truth (the block or the row); completing it in Today is a write to the source, not a copy. The planner never double-counts the same item.
Sub-features:

- [ ] LRN-004.1 Task extraction from checklist blocks.
- [ ] LRN-004.2 Row to planner item mapping.
- [ ] LRN-004.3 Write-back on completion.

### LRN-005 [ ] Weakness map from notes

Source: Learning HUB (weakness analysis exists)
Priority: P2 Effort: M Depends on: LRN-001, tags (PGS-020)
Existing code: `packages/core/src/weakness`
Summary: Aggregate lapses and low retrievability by page, tag and database property, then show the weakest topics as a dashboard widget and a filter on any database.
Acceptance: the weakness score is computed from review logs only, shown with the number of reviews it rests on, and hidden below a minimum sample (default 10 reviews) rather than shown as noise.
Sub-features:

- [ ] LRN-005.1 Per-page and per-tag aggregation.
- [ ] LRN-005.2 Dashboard widget (DSG-010).
- [ ] LRN-005.3 "Study weak topics" session builder.

### LRN-006 [ ] Focus sessions tied to pages

Source: WonderSpace (focus sessions attached to a task), Learning HUB
Priority: P2 Effort: S Depends on: AMB-010, PGS-001
Existing code: focus timer and sessions in the app
Summary: Start a focus session from a page or task. Time spent is stored on that page and rolled up to parents and databases.
Acceptance: sessions are never lost on a crash (autosave every 15 s); time shown to the user matches the sum of stored sessions.
Sub-features:

- [ ] LRN-006.1 Start from page header.
- [ ] LRN-006.2 Per-page time tracking property (DBS-010 rollup of time).
- [ ] LRN-006.3 Weekly time report widget.

### LRN-007 [ ] Quizzes from pages

Source: Learning HUB (quiz and AI generation exist)
Priority: P2 Effort: M Depends on: COL-040, existing quiz model
Summary: Generate a quiz from selected blocks using the AI actions or a rule-based generator (cloze and term-definition pairs) that works without AI.
Acceptance: rule-based generation works offline; AI generation shows the disclosure from COL-040.3; every generated question links back to its source block.
Sub-features:

- [ ] LRN-007.1 Rule-based generator.
- [ ] LRN-007.2 AI-assisted generator.
- [ ] LRN-007.3 Quiz result writes back to weakness data.

### LRN-008 [ ] Leagues, streaks and notes

Source: Learning HUB (leagues and gamification exist)
Priority: P3 Effort: S Depends on: LRN-002
Summary: Review and focus activity from the page panel counts toward streaks and league points through the existing gamification functions, with no separate scoring path.
Acceptance: a unit test proves the same review gives the same XP from the page panel as from the review screen; points are idempotent per review log id.
Sub-features:

- [ ] LRN-008.1 Shared scoring entry point.
- [ ] LRN-008.2 Idempotency by log id.

## Research input

`../research/anki-inventory-01-core-model-studying.md` (Anki core model and studying; ideas only, AGPL) is the source for comparing LRN-001 and LRN-002 with a mature card model: notes versus cards, note types, decks, and the studying screen. Learning HUB already has FSRS scheduling, so each Anki item must be checked against `packages/core/src` before it is marked missing. Sources are commit-specific Manual pages and no app tests were run.

The Anki scheduling comparison is in `02-scheduling-comparison.md` (SCH IDs), checked against `packages/core/src`.

Research input: `../research/quarantine/readwise-inventory-01-highlight-review.md` (QUARANTINED, no credit) (Readwise Highlights review, not Reader; official docs, no retention guarantees).

Research inputs: `../research/quarantine/readwise-inventory-02-reader-flow.md` (QUARANTINED, no credit) (Reader; sync covers highlights and highlight notes, not document Notebook notes), `../research/memrise-inventory-01-review-srs.md` (historical or platform-scoped rules) and `../research/busuu-inventory-01-grammar-ratings-certificates.md` (CEFR alignment is not an accredited qualification).

## Added entries (LRN-009 onward)

Written at branch head `1233fd7a` in the full template, because the spec's current entry template is `../00-entry-template.md`. The entries above use this file's earlier compact format and are left exactly as they are; the ids below do not touch them. Grounded in `packages/core/src` (`review.ts` `dueQueueSelector` and `buryUntil`, `fsrs.ts`, `weakness`, `planner`, `apps/cli/src/commands/capture.ts`).

### LRN-009 Source drift is a queue, not a badge

- **Parent / sub-features:** LRN-001.4 (source link table and drift detection), now specified as a reviewable queue.
- **What it does:** Every card whose source block changed is listed in one place, grouped by page, with a per-card choice of update, keep old, or detach, and the queue can be worked in bulk.
- **Rules and edge cases:**
  - 1. The drift list is computed from `card_sources.source_hash` against the current block text, so it does not depend on a write hook having fired.
  - 2. The list groups by page and shows how many cards each page contributes, so a single edited template does not produce a thousand unlabelled rows.
  - 3. A card whose source block was deleted is a different state from a card whose source changed, and the list shows the two separately (LRN-001 acceptance 2).
  - 4. Bulk update applies only to cards whose scheduling state the user chose to keep, and the confirmation states how many cards would be treated as new.
  - 5. "Keep old" records that the card was deliberately left, so it leaves the queue instead of returning on every scan.
  - 6. The scan is incremental by page modification time, with a full rescan available from the queue's menu.
  - 7. A card with no `card_sources` row (created before the feature) is listed once as unlinked and never again.
  - 8. A scan never writes to a card; only an explicit choice in the queue does.
  - 9. A test edits a block, deletes another, and asserts the two states and the bulk counts.
  - 10. The queue is empty-state explicit ("no cards drifted"), so an empty screen is not ambiguous.
- **Data:** `card_sources` (LRN-001) plus a `drift_ack_at` column (`new`).
- **API and events:** `GET /api/cards/drift` (`new`). Events `card.drift.detected`.
- **UI:** the drift queue, linked from the page gutter badge and from the deck menu.
- **Repo placement:** core `packages/core/src/cards/drift.ts` (`new`), `card_sources` in `packages/db/src/schema.ts` (`new`), tests (`new`).
- **Dependencies:** LRN-001, BLK-001, LRN-002.
- **Acceptance:**
  - [ ] The list comes from hashes, not from a write hook.
  - [ ] Changed and deleted sources are separate states.
  - [ ] Keep old removes the card from the queue.
  - [ ] A scan writes nothing.
  - [ ] An unlinked card is listed once.
- **Test plan:** an edit-and-delete fixture test; a bulk-count test; a rescan test.
- **Sources:** our design; the hash column is specified in LRN-001.
- **Baseline:** `[ ]` no drift queue exists.
- **Arabic and RTL:** The queue mirrors; a card's front text keeps its direction in the preview.

### LRN-010 A database row becomes a card with mapped fields

- **Parent / sub-features:** LRN-003.3 (error log to cards) generalised to any database.
- **What it does:** A database row can produce a card, with a stated mapping from properties to the front and back, and the card keeps the row id so a property edit can mark it for update (LRN-009).
- **Rules and edge cases:**
  - 1. The mapping is per database: which property is the front, which properties are the back, and in what order.
  - 2. A property with no value is omitted from the back rather than rendered as an empty label.
  - 3. A rollup or formula property is rendered as its computed value at generation time and marked as a snapshot, because a later recompute would change the card silently.
  - 4. A row-to-card link is stored in `card_sources` with the row id, so drift detection works the same way as for blocks.
  - 5. Bulk generation from a filtered view generates only the visible rows and states the count before writing.
  - 6. A row that already produced a card is flagged, so a second bulk run does not duplicate it (LRN-001.6).
  - 7. Deleting a row follows LRN-001 acceptance 2: the card detaches, it is not deleted.
  - 8. A multi-value property renders each value on its own line, and the order is the property's own order.
  - 9. A test maps three properties, including an empty one and a rollup, and asserts the generated front and back.
  - 10. The mapping is stored with the database, so a later generation uses the same rule without asking again.
- **Data:** `db_card_mappings(database_id, front_property, back_properties JSON)` (`new`).
- **API and events:** `POST /api/databases/:id/cards` (`new`). Events `card.generated.from-row`.
- **UI:** the database card mapping panel and a bulk action in the row menu.
- **Repo placement:** core `packages/core/src/cards/from-row.ts` (`new`), tests (`new`).
- **Dependencies:** LRN-003, DBS-001, LRN-009.
- **Acceptance:**
  - [ ] The mapping is per database and stored.
  - [ ] An empty property is omitted, not rendered blank.
  - [ ] A rollup is a snapshot and says so.
  - [ ] Bulk generation states its count first.
  - [ ] A second bulk run does not duplicate.
- **Test plan:** a three-property mapping test; a rollup snapshot test; a duplicate-run test; a row-delete test.
- **Sources:** our design; `card_sources` is the shared link table.
- **Baseline:** `[ ]` no row-to-card path exists.
- **Arabic and RTL:** Property values keep their direction; the mapping panel mirrors.

### LRN-011 The in-page review panel takes a scope, not just a page

- **Parent / sub-features:** LRN-002, extended from one page to a chosen scope.
- **What it does:** The panel reviews the due cards of a page, a page subtree, a tag or a database view, using the same queue selector as the main screen, and states the scope it is reviewing.
- **Rules and edge cases:**
  - 1. The scope is one of page, subtree, tag or saved view, and it is shown in the panel header so a learner knows what the queue is.
  - 2. The queue comes from `dueQueueSelector` with the scope as a filter, so limits and burying behave exactly as in the main screen (`buryUntil` honoured).
  - 3. A scope with no due cards says so and offers the nearest scope that has some, rather than an empty panel.
  - 4. Switching scope mid-session keeps the current card and does not discard the graded log rows.
  - 5. A subtree scope states the number of pages it covers, because a subtree can be large.
  - 6. The panel's grade writes the same `revlog` row as the main screen, which LRN-002 already requires, and a test compares the two paths.
  - 7. A scope that would include another member's private page is refused for a non-owner (PRM-005).
  - 8. The scope is remembered per page, so reopening the panel returns to the last scope.
  - 9. A test builds a page tree with due cards in three places and asserts the four scopes' counts.
  - 10. The panel works offline for a page scope and states that a tag scope needs the index, which is a local file and therefore also works offline.
- **Data:** a per-page panel setting row (`[~]` existing settings).
- **API and events:** `GET /api/review/queue?scope=` (`new`). Events none.
- **UI:** the panel header with a scope picker.
- **Repo placement:** core `packages/core/src/review.ts` (`[~]`, `dueQueueSelector`), panel UI (`[~]`), tests (`new`).
- **Dependencies:** LRN-002, PGS-001, PRM-005.
- **Acceptance:**
  - [ ] Four scopes exist and the header states the current one.
  - [ ] Burying and limits behave as in the main screen.
  - [ ] An empty scope offers the nearest non-empty scope.
  - [ ] Switching scope keeps graded rows.
  - [ ] A private page is refused for a non-owner.
- **Test plan:** a four-scope count test; a bury-parity test; a scope-switch test; a permission test.
- **Sources:** our design; `dueQueueSelector` and `buryUntil` are read in `review.ts`.
- **Baseline:** `[~]` the selector exists; the panel and its scopes do not.
- **Arabic and RTL:** The panel mirrors; card text keeps its direction.

### LRN-012 Capture first, make cards later

- **Parent / sub-features:** the capture path (`apps/cli/src/commands/capture.ts`) feeding LRN-001.
- **What it does:** A quick capture from the CLI or the app lands in one inbox, and the inbox item can be turned into a page, a card or a task later, with the original text preserved.
- **Rules and edge cases:**
  - 1. A capture is one row with text, a timestamp and an optional source, and nothing else is required to save it.
  - 2. The inbox is a single list; there are no separate queues per type, because a second queue is a place things get lost.
  - 3. Turning a capture into a card keeps the capture's text as the front and records the capture id on `card_sources`, so the trail back exists.
  - 4. A capture converted to a page keeps its text as the first block and the capture id as a property.
  - 5. A capture is never deleted by a conversion; it is marked converted with the target id.
  - 6. The CLI capture works offline and writes to the same local store, so the inbox is one list regardless of where it was written.
  - 7. A capture with no text is refused at the boundary, not stored as an empty row.
  - 8. The inbox shows the oldest first, because a capture inbox is a queue to empty, not a feed.
  - 9. A test captures from the CLI and the app, converts one to a card and one to a page, and asserts one list and two conversions.
  - 10. Deleting a capture is a separate action with a confirmation, and a converted capture says what it became before it is deleted.
- **Data:** `captures(id, text, created_at, source, converted_kind, converted_id)` (`new`).
- **API and events:** the capture route and CLI command (`[~]` command exists). Events `capture.created`, `capture.converted`.
- **UI:** the inbox view.
- **Repo placement:** `apps/cli/src/commands/capture.ts` (`[~]`), core `packages/core/src/capture/inbox.ts` (`new`), tests (`new`).
- **Dependencies:** LRN-001, LRN-003, CLX-001.
- **Acceptance:**
  - [ ] A capture needs only text.
  - [ ] One inbox regardless of entry point.
  - [ ] A conversion keeps the capture and records the target.
  - [ ] The CLI works offline into the same store.
  - [ ] An empty capture is refused.
- **Test plan:** a two-entry-point test; a conversion test; an offline CLI test; an empty-capture test.
- **Sources:** our design; the capture command is read in the tree.
- **Baseline:** `[~]` a capture command exists; the inbox and conversion do not.
- **Arabic and RTL:** Captured Arabic text is stored as typed; the inbox mirrors and the text keeps its direction.

### LRN-013 A deleted page does not orphan its cards

- **Parent / sub-features:** LRN-001 acceptance 2, extended to page and workspace deletion (ADX-006).
- **What it does:** Deleting a page detaches its cards with a notice, deleting a workspace deletes the cards with it after the export offer, and neither path leaves a card pointing at a block that no longer exists.
- **Rules and edge cases:**
  - 1. A page delete detaches its cards, and the detach is recorded so the card shows where it came from.
  - 2. A page in the trash keeps its cards attached until the trash is emptied or retention removes it (RET-001), so a restore restores both.
  - 3. A workspace delete removes cards and their `revlog` rows, and the dialog states that study history goes too (ADX-006).
  - 4. An export offered before the delete includes the cards and their sources (XAR-001), so a user can keep the content.
  - 5. A card whose source was deleted and that is later restored with the page re-attaches by source id, not by text match.
  - 6. A detach never changes scheduling state; the card keeps its stability, difficulty and due date.
  - 7. The notice names the page and offers a link to the card's new home in the deck browser.
  - 8. A bulk page delete produces one notice per page with cards, not one per card.
  - 9. A test deletes a page, restores it from trash, and asserts the card re-attached and kept its schedule.
  - 10. A test deletes a workspace and asserts the cards and their `revlog` rows are gone while the audit record remains.
- **Data:** `card_sources` plus a `detached_at` and `detached_reason` (`new`).
- **API and events:** the page and workspace delete paths. Events `card.detached`.
- **UI:** the detach notice and the card's origin line.
- **Repo placement:** core `packages/core/src/cards/detach.ts` (`new`), tests (`new`).
- **Dependencies:** LRN-001, ADX-006, RET-001, XAR-001.
- **Acceptance:**
  - [ ] A page delete detaches and records.
  - [ ] Trash keeps the link until the trash is emptied.
  - [ ] A restore re-attaches by source id.
  - [ ] A detach never changes scheduling state.
  - [ ] A workspace delete removes cards and history, and the dialog says so.
- **Test plan:** a delete-restore test; a trash-then-empty test; a workspace-delete test; a schedule-preservation test.
- **Sources:** our design; ADX-006 and RET-001 own the deletion paths.
- **Baseline:** `[ ]` no detach path exists.
- **Arabic and RTL:** The notice is translated and names the page as authored.
