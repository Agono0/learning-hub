# 10.01 Notes that feed learning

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

Research input: `../research/readwise-inventory-01-highlight-review.md` (Readwise Highlights review, not Reader; official docs, no retention guarantees).

Research inputs: `../research/readwise-inventory-02-reader-flow.md` (Reader; sync covers highlights and highlight notes, not document Notebook notes), `../research/memrise-inventory-01-review-srs.md` (historical or platform-scoped rules) and `../research/busuu-inventory-01-grammar-ratings-certificates.md` (CEFR alignment is not an accredited qualification).
