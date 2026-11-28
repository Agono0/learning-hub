# Learning Hub research: Mochi chunk 1 — Cards, templates, markdown, spaced repetition

Area: Mochi Cards (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Mochi documentation at mochi.cards/docs. No version pin available (hosted docs, no repo found); retrieved 2026-11-29. [V][D]
- mochi.cards/docs/llms.txt does not exist (CRAWL_NOT_FOUND). No other source was inaccessible. [V]
- Measured fetch times (wall clock, `date`, EET = UTC+2, 2026-11-29):
  - Batch M1, 5 pages (docs index, getting started, cards, reviewing, FSRS): 01:01:20.826–01:01:21.432 (0.61 s). [V]
  - Batch M2, 4 pages (templates intro, API reference, pricing, llms.txt [failed]): 01:01:21.433–01:01:22.482 (1.05 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What Mochi documents

### 2.1 Cards as the single entity

- One entity for notes and flashcards: a card is a Markdown document (headings, lists, blockquotes, images, code blocks) that can also carry structured fields, links, and tags. [V — cards]
- Flashcard syntax inside the Markdown: a line of `---` splits a card into sides; multiple `---` lines create multi-sided cards; review shows one side and prompts recall of the next. [V — cards]
- Note-only usage: archive the card or deck to remove it from the New and Due queues while keeping it editable, linkable, and tagged. [V — cards, reviewing]
- References: `[[double bracket]]` links between cards with automatic backlinks; card name derives from the template's primary field or the first Markdown line. Tags inline (`#biology`) or as footer metadata. [V — cards]
- Review history per card: remembered/forgot, timestamps, assigned intervals, review duration; resettable to new state. Multiple histories per card exist when Review Reverse is on (one per direction) or a card has multiple hidden-text sets (one per set). [V — cards]
- Deletion: trash, then permanent on empty; recovery only from backup/export. [V — cards]

### 2.2 Templates

- Template = fields + Markdown + placeholders (`<<field>>`), separating content from presentation. Basic field types: Text, Checkbox, Number; several dynamic field types also exist (dynamic fields are a Pro feature per the pricing page). Every template has a primary field that names its cards. [V — templates/intro, pricing]
- Conditional sections: `<<#field>> ... <</field>>` render only when the field has a value. [V — templates/intro]
- Applying a template to an existing card ignores but preserves the card's own Markdown; applying one without the required fields renders blank. New cards in the deck use the template by default. [V — templates/intro]

### 2.3 Spaced repetition (default algorithm)

- Two-step pipeline: a Learn phase for new cards (user decides readiness), then the Review phase schedules automatically. Remembered lengthens the interval; Forgot shortens it; the default algorithm adjusts by fixed multipliers. [V — reviewing]
- Card states: New, Learned, Archived (archiving a Learned card keeps its state and history). [V — reviewing]
- Re-review queue: forgetting once in review moves the card to re-review; forgetting again there resets the interval and restarts learning; remembering there keeps a short interval and continues. [V — reviewing]
- Queue management guidance: cap new cards per day in Review Settings (docs recommend ~10/day average max), archive aggressively, split sessions, cramming sessions for short-term goals. [V — reviewing]

### 2.4 FSRS option

- Switchable per-installation in Review Settings (default algorithm stays available; switching back allowed). Migration is immediate and non-destructive: existing Learned cards move onto FSRS with stability and difficulty derived from each card's existing review history; nothing resets. [V — reviewing/fsrs]
- Grading stays binary: Remembered / Forgot, documented as mapping onto FSRS's Good and Again; the docs explicitly note the loss of Hard/Easy information for Anki migrants. [V — reviewing/fsrs]
- Stability and difficulty are documented as the two per-card values FSRS tracks; target retention rate is user-settable (lower = fewer reviews). [V — reviewing/fsrs]
- No built-in optimizer: custom parameters come from an external FSRS optimizer run over the user's own history, exported via `.mochi` deck export (only format preserving review history: date, due, interval, remembered; Markdown/CSV exports lose it) or `GET /api/cards` (per-card `reviews` array). Docs caution against importing parameters fitted on someone else's material. [V — reviewing/fsrs]

## 3. Proposed Learning Hub design (proposal, not Mochi documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Single-content-entity: notes and flashcards as one document type; a lightweight in-text separator (`---`) derives multi-sided cards from ordinary Markdown, so any note is one edit away from being a card. [I — informed by 2.1]
- Archival as the scheduling opt-out (keeps content, drops queues) rather than deletion or a separate notes area. [I — informed by 2.1, 2.3]
- Template rendering as a pure function over (template markdown, field map) with the card's raw markdown preserved underneath — non-destructive by construction. [I — informed by 2.2]
- Two-phase scheduling (explicit Learn gate before long-term scheduling) plus a re-review queue that absorbs single lapses without resetting progress. [I — informed by 2.3]
- Scheduler abstraction with hot-swappable algorithms that reinterpret existing review history instead of resetting it; binary grading as the floor every algorithm must accept. [I — informed by 2.4]
- Review history as a first-class export (`reviews` arrays in API and backup format) so users can fit their own scheduler parameters externally. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] `A --- B --- C` yields a three-sided card; review prompts side-by-side recall. (Tests 2.1)
- [ ] Archiving a Learned card removes it from queues and restores state/history on unarchive. (Tests 2.1, 2.3)
- [ ] Applying a template hides but preserves the card's markdown; removing the template restores rendering. (Tests 2.2)
- [ ] `<<#field>>` sections vanish when the field is empty. (Tests 2.2)
- [ ] Forget once in review: re-review queue, interval intact; forget twice: interval reset. (Tests 2.3)
- [ ] Switching schedulers keeps every card's interval trajectory derived from its history. (Tests 2.4)
- [ ] Review Reverse produces two independently scheduled histories for one card. (Tests 2.1)
- [ ] `.mochi` export includes per-review date/due/interval/remembered; Markdown export does not. (Tests 2.4)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- `[[wikilink]]` backlinks: same semantics as Obsidian links chunk (259) and Logseq chunk 1; not restated beyond naming the syntax.
- `#tag` inline organization: duplicates Obsidian tags chunk; noted once.
- FSRS core (stability/difficulty/target retention): concept introduced in Anki chunk 2; this chunk records only Mochi's distinct deltas (binary grading mapped to Good/Again, non-destructive algorithm switching, no built-in optimizer, external-fitting export paths).
- Templates: Anki chunk 3 covers note-type templates; Mochi's distinct semantics are field maps with IDs, primary-field naming, conditional sections, non-destructive application.
- Markdown-as-content: Wonderspace/Obsidian editing chunks cover markdown editing generally; only the `---` card-splitting extension is Mochi-distinct.
- Mochi chunk 2 (mine, following): sync, pricing, API.

Distinct content in this chunk: `---` multi-side cards, archive-as-opt-out, Learn-then-Review pipeline, re-review queue, multiple review histories per card, template engine semantics.

## 6. Source ledger (exact URLs)

Official Mochi docs (no version pin available; retrieved 2026-11-29):

1. https://mochi.cards/docs/
2. https://mochi.cards/docs/getting-started/
3. https://www.mochi.cards/docs/cards/
4. https://mochi.cards/docs/reviewing/
5. https://mochi.cards/docs/reviewing/fsrs
6. https://mochi.cards/docs/templates/intro-to-templates/
