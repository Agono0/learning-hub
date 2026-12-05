# Learning Hub research: Anki chunk 1 — Core model (notes, cards, decks) and studying flow

Area: Anki manual (docs-only). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anki Manual, maintained as Markdown in `ankitects/anki-manual`, fetched raw via commit-pinned paths at `5e42c2c4bfc6ef3af87a995920137c8d4ca6771e` (main head, authored 2026-11-13T12:21:21Z, "update copyright (#506)"). Commit-pinned paths are immutable. [V][D]
- The manual renders at docs.ankiweb.net; the repo is the same content, version-pinnable. [V]
- No source was inaccessible.
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - Commit metadata: 00:54:03.892–00:54:04.887 (1.00 s). Source tree listing (57 files): 00:54:04.890–00:54:05.905 (1.02 s). [V]
  - Batch A1, 3 pages (getting-started, studying, deck-options): 00:54:11.150–00:54:13.162 (2.01 s). [V]
  - Batch A2, 4 pages (editing, templates/intro, templates/generation, templates/fields): 00:54:13.162–00:54:15.761 (2.60 s). [V]
  - Batch A3, 4 pages (addons, syncing, sync-server, filtered-decks): 00:54:15.762–00:54:16.826 (1.06 s). [V]
  - Per-URL splits are not measurable from one batched call. [V]

## 2. What the Anki manual documents

### 2.1 Core entities

- Card: a question/answer pair; the answer is revealed under the still-visible question. After answering, the user grades recall and Anki chooses when to show the card again; the delay is the card's interval. [V — getting-started.md]
- Card states: New (never studied), Learning (seen recently, still in learning steps), Review (graduated; shown after its interval; "young" < 21 days, "mature" >= 21 days), Relearn (forgotten in review, returned to learning). [V — getting-started.md]
- Note: the user enters notes, not cards. A note is a set of related fields (e.g. French, English, Page). Anki generates cards from notes and keeps them updated on later edits. [V — getting-started.md, editing.md]
- Card type: a blueprint saying which fields appear on the front/back of a card; a note type can have several card types, and one card is created per card type per note. Each card type has a question template and an answer template with `{{Field}}` replacements; HTML templates, CSS styling. [V — getting-started.md, templates/intro.md]
- Note type: a set of fields plus card types for a kind of material. Built-ins: Basic; Basic (and reversed card); Basic (optional reversed card, via a third "Add Reverse" field); Basic (type in the answer); Cloze; Image Occlusion. Note types are collection-wide, not per-deck; note type and deck are chosen independently when adding; a note's type can be changed later. [V — getting-started.md]
- Deck: a group of cards with its own study settings; decks nest via `::` in names ("Chinese::Hanzi") or drag-and-drop; selecting a parent includes subdeck cards. A "Default" deck catches orphaned cards and hides itself when empty. Deck list sorts alphabetically ("My Deck 10" before "My Deck 9"). Manual guidance: decks for broad categories, not fine topics. [V — getting-started.md]
- Collection: everything stored in Anki: cards, notes, decks, note types, deck options. [V — getting-started.md]

### 2.2 Adding and organizing

- Adding: Add window picks note type (top left) and deck (top right) independently; fields editable via "Fields..."; tags are space-separated labels on notes. [V — editing.md]
- Duplicate check: automatic only on the first field and only within the current note type; other fields need the browser's periodic "Find Duplicates". [V — editing.md]
- Organizing alternatives: tags, colored flags (renamable since Anki 2.1.45), the "marked" tag; the manual steers fine-grained organization to tags/fields rather than deep deck trees. [V — editing.md; D]

### 2.3 Studying flow

- Study is scoped to the selected deck plus its subdecks. The deck list shows per-deck New/Learn/Due counts; the deck overview splits due cards into New, Learning, To Review (plus a grey buried count when sibling burying is on). [V — studying.md]
- Answering: Show Answer (Space), then four buttons with shortcuts: Again (1, failure; manual's expected usage 5-20%), Hard (2), Good (3/Space/Enter; expected 80-95%), Easy (4). Each button previews the next review time. Two-button usage (Again/Good) is supported. [V — studying.md]
- Fuzz: review intervals get small random fuzz so same-day, same-rating cards do not cluster; learning cards get up to 5 minutes extra delay for order variation; cannot be disabled. [V — studying.md]
- During study: edit the current note; flag/bury/suspend card or note; reset card (to end of new queue, optionally zeroing repetition/lapse counters without deleting review history); set due date; mark note; create copy; delete note (deletes all its cards); audio replay/voice recording tools. [V — studying.md]
- Bury vs suspend: bury hides until the next day; suspend hides until manual unsuspend; a card cannot be both; suspending a buried card unburies it. [V — studying.md]
- Sibling burying: cards from the same note are siblings; Anki can auto-bury siblings after one is answered, even across decks (e.g. with deck override); separate options for new, review, and interday-learning siblings. Learning cards are not buried; studying a learning card buries its new/review siblings. Gather order interacts: intraday learning, then interday learning, then review, then new; earlier types cannot be buried by later ones. [V — studying.md, deck-options.md]
- Falling behind: default review order prioritizes longest-waiting cards; Anki factors lateness into the next interval, so returning after a break does not restart progress. [V — studying.md]

### 2.4 Display order

- New-card gather order options: Deck (subdecks in order, ascending position; fastest in large collections; `-`/`~`/numeric prefixes control deck order); Deck then random notes; Ascending/Descending position (due #); Random notes; Random cards. [V — deck-options.md]
- New-card sort after gather: Card type then order gathered; Order gathered; Card type then random; Random note then card type; Random. [V — deck-options.md]
- Mixing: New/Review order (mix, before, after) and Interday Learning/Review order (mix, before, after) are separate options. [V — deck-options.md]
- Review sort orders: Due date then random (default; longest waiting first); Due date then deck; Deck then due date (not recommended, context-guessing); Ascending/Descending intervals; Ascending/Descending ease; Relative overdueness (for large backlogs; under SM-2 it compares overdueness against interval length; removed under FSRS, replaced by Ascending retrievability). [V — deck-options.md]
- Display-order options come from the deck selected for study, not the card's own deck. [V — deck-options.md]

### 2.5 Filtered decks and custom study

- Filtered decks gather cards outside normal limits for cramming, previewing, tag-focused study, backlog catch-up, or reviewing ahead. Custom Study button presets: increase today's new card limit; increase today's review card limit (these two modify the current deck, no new deck); review forgotten cards (answered Again within N days); review ahead (due within N days); preview new cards; study by card state or tag. [V — filtered-decks.md]
- Home deck: a card moved to a filtered deck links back to its home deck and automatically returns after being studied (after one or more reviews depending on settings). [V — filtered-decks.md]

## 3. Proposed Learning Hub design (proposal, not Anki documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Note/field/card split: notes hold field values; card types hold (front template, back template, generation condition); cards are generated entities with their own scheduling state, regenerated on note edits. This separates content from presentation and enables one-to-many study items per fact. [I — informed by 2.1]
- Card state machine: new -> learning -> review, with relearn on lapse; young/mature as derived interval classes. Store state, interval, due timestamp, and counters (repetitions, lapses) per card. [I — informed by 2.1]
- Decks as a naming-tree (`::` path segments) with per-deck settings inherited downward; tags/flags as orthogonal, non-hierarchical organization. [I — informed by 2.1, 2.2]
- Sibling suppression: bury edges between cards of one note, applied at gather time with a documented type precedence order. [I — informed by 2.3]
- Filtered deck as a saved search that temporarily relocates cards, each card holding a home-deck reference for automatic return. [I — informed by 2.5]
- Interval fuzz as a scheduler post-step so due dates spread; keep it non-configurable like Anki's. [I — informed by 2.3]

## 4. Acceptance checks (proposed tests only)

- [ ] Editing a note's field updates every card generated from that note. (Tests 2.1)
- [ ] A note type with two card types yields two independently scheduled cards per note. (Tests 2.1)
- [ ] Selecting a parent deck studies its subdeck cards with the parent's display-order settings. (Tests 2.3, 2.4)
- [ ] With sibling burying on, answering one cloze card hides its sibling until the next day; suspending a buried card unburies it. (Tests 2.3)
- [ ] Two cards introduced and rated identically get different due dates (fuzz). (Tests 2.3)
- [ ] A filtered deck returns its cards to their home decks after study. (Tests 2.5)
- [ ] Adding a note whose first field duplicates an existing note of the same note type warns; the same value under a different note type does not. (Tests 2.2)

## 5. Overlap with already delivered chunks

- Obsidian tags/folders/bookmarks/outline chunks (delivered): tagging concepts live there; Anki's tags/flags/marked are noted only as scoped to notes and browser search, no generic tagging repetition.
- Wonderspace chunks (focus, themes, audio, tasks, stats/journal, accounts): no overlap; Anki's stats/timer pages are not covered in this chunk series, noted once here to prevent re-derivation.
- Notion chunks: no overlap.
- Logseq chunk 4 (my flashcards/whiteboards file, queued for delivery): Logseq's card model (tagged blocks) is far thinner than Anki's note/card split; contrast belongs to synthesis, not repeated here.
- RemNote chunks (next in my queue): will cover RemNote's flashcard model; Anki here is the reference model.
- Anki chunks 2-3 (mine, following): scheduling/FSRS and templates/add-ons/sync; sectioned to avoid repetition.

## 6. Source ledger (exact URLs, commit-pinned)

Official Anki Manual, `ankitects/anki-manual@5e42c2c4bfc6ef3af87a995920137c8d4ca6771e`:

1. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/getting-started.md
2. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/studying.md
3. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/editing.md
4. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/filtered-decks.md
5. Commit metadata: https://api.github.com/repos/ankitects/anki-manual/commits/main
6. Source tree: https://api.github.com/repos/ankitects/anki-manual/git/trees/main:src?recursive=1
