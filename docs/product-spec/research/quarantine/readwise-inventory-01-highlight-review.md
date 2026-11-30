> QUARANTINED (Readwise hold, 2026-11-29): no credit, no reuse, no retrieval. Provenance kept.

> SCOPE: this covers Readwise Highlights (highlight review), not Readwise Reader. Official docs, no retention guarantees.

# Learning Hub research: Readwise chunk 1 — Highlight resurfacing, Daily Review, Mastery

Area: Readwise (Highlights + Reader docs). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Readwise docs (docs.readwise.io, Highlights section). No version pin available; retrieved 2026-11-29. [V][D]
- No source was inaccessible.
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): batch W1, 4 pages (reviewing-highlights FAQ, mastery guide, themed reviews, action tags): 01:05:36.196–01:05:36.665 (0.47 s). [V]

## 2. What Readwise documents

### 2.1 Daily Review resurfacing algorithm

- Sampling is proportional to highlight count per document: 100 highlights in a 500-highlight library gives that document a 20% appearance chance per review. Each shown highlight's resurfacing probability then drops significantly, making rapid repeats unlikely. [V — reviewing-highlights FAQ]
- Frequency Tuning adjusts appearance rates at three levels: per source type (books, articles, podcasts...), per document, and from inside the review card itself. [V]
- Bonus Highlight: an extra trailing card, either an algorithmic book recommendation (unsponsored, no affiliate revenue) or a usage tip; each disableable separately. [V]
- Highlight Quality Filter blocks "low quality" highlights (sentence fragments) from reviews; on by default; known false-positive with character-based scripts (Hanzi, Kanji, Arabic named). [V]
- Review Mode shows one card at a time, prioritizes never-processed highlights, and treats arrow navigation as a skip (not processed) — only Discard or Keep counts as processing. Scroll Mode lists all with the same actions (Discard, Master, Feedback, Keep). Audio playback (TTS with speed control, 15s jumps) reads the review aloud. [V]
- Full keyboard map documented (`m` master, backtick feedback, `d` discard, `f` favorite, etc.). [V]

### 2.2 Mastery (highlight flashcards)

- Master converts a highlight into an active-recall card: Q&A (typed question; answer can reuse highlight text) or cloze deletion (select a word, or drag up to 12 words; every instance of the chosen text in the highlight is hidden). Deleting a Mastery card keeps the highlight. [V — mastery guide]
- Review structure: once Mastery cards exist, the Daily Review splits — first half unprocessed highlights, second half Mastery cards. A separate Mastery-only session exists (mobile: up to 5 cards, most-likely-forgotten first). [V]
- Feedback scale is a resurface-time choice, not a correctness grade: soon / later / someday / never. [V — mastery guide, FAQ]
- Documented scheduling: a decaying recall-probability half-life model, explicitly contrasted with Anki's date-based approach; the docs call it a deliberate "black box" for usability. Initial half-lives: soon 7 days, later 14 days, someday 28 days. A card becomes a resurface candidate when recall probability decays to 50% or lower; when many candidates exist, the lowest probabilities surface first. Per-card half-lives and recall probabilities are visible at readwise.io/mastery. [V — FAQ]

### 2.3 Themed Reviews and Themed Connections

- Themed Reviews: custom review sets from manually chosen sources (books, articles, tweets, notes, tags) or an AI auto-select from a natural-language theme description, with preview before saving; 1-15 highlights per review (default 5); arbitrary delivery cadence (weekdays, specific days, monthly); independent email toggles; they count toward the Highlights streak in place of the Daily Review. Auto-selected themes absorb new matching documents automatically. [V — themed reviews guide]
- Themed Connections: fully automatic AI-generated themed reviews, enabled once the library reaches 100 highlights; default one per Saturday with 5 highlights; configurable count/frequency/email; can be saved into an editable recurring Themed Review; disabled when account AI features are off. [V — FAQ]

### 2.4 Action tags and annotation processing

- Action tags are highlight notes with a `.` syntax executed at import: `.c1`/`.c2`/... concatenates non-adjacent highlights into one annotation (works across Kindle, Apple Books, Reader); any single-word `.tag` note becomes an inline tag on the highlight; `.h1`-`.h3` capture document structure so highlights show part/chapter/section context (a table of contents needs at least one `.h1`). [V — action tags guide]
- Markdown inside highlights: `__text__` hyperhighlight, `*italic*`, `**bold**`; a `.qa` action tag with a Ghostreader prompt in Reader automates flashcard formatting. [V — FAQ, mastery guide]
- Deletion is soft (Discard, not Delete) by design: hard-deleting a synced highlight would re-import it from the source on the next sync ("zombie highlight"); the documented permanent path is deleting at the source and refreshing. Deletions otherwise never propagate between library and source in either direction (one Kindle full-refresh exception). [V — FAQ]

## 3. Proposed Learning Hub design (proposal, not Readwise documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Resurfacing as sampling, not scheduling: weight documents by highlight count, decay each shown highlight's weight, and let the user retune weights per source — a low-maintenance alternative to per-card due dates for passive review material. [I — informed by 2.1]
- Two-tier review: passive resurfacing for everything, with an explicit promotion step (Master) that converts the small fraction worth memorizing into active-recall cards with their own scheduler. [I — informed by 2.2]
- Half-life recall-probability model with three named speeds (soon/later/someday) mapped to documented initial half-lives (7/14/28 days) and a 50% resurfacing threshold; exposing the computed probabilities keeps a "black box" honest. [I — informed by 2.2]
- Feedback as "when again" rather than "did I know it": collapses grading and interval choice into one input. [I — informed by 2.2]
- Themed reviews as saved filters with their own cadences and channels, including an AI-generated variant gated on library size. [I — informed by 2.3]
- Import-time action syntax (concatenate, inline tag, headings) so source platforms need no plugin API to shape the library. [I — informed by 2.4]
- Soft-delete as the sync-safe default whenever content is mirrored from external sources. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] A document with 20% of the library's highlights appears in roughly a fifth of reviews over time; tuning it down lowers that rate. (Tests 2.1)
- [ ] Navigating past a card with arrows leaves it unprocessed; Keep/Discard marks it processed. (Tests 2.1)
- [ ] A soon/later/someday feedback sets the card's half-life to 7/14/28 days initially; the card resurfaces once its modeled recall probability hits 50%. (Tests 2.2)
- [ ] With Mastery cards present, the review orders unprocessed highlights before Mastery cards. (Tests 2.2)
- [ ] Hiding a phrase hides every instance of it in the highlight; deleting the card preserves the highlight. (Tests 2.2)
- [ ] A Themed Review on "Tuesdays and Saturdays" appears only those days and maintains the streak without a Daily Review. (Tests 2.3)
- [ ] `.c1`/`.c2` notes on two Kindle highlights produce one combined annotation after import. (Tests 2.4)
- [ ] Discarding a synced highlight keeps it discarded across re-syncs. (Tests 2.4)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Cloze deletion: Anki chunk 3 owns the reference syntax; Logseq chunk 4 and Readwise here duplicate the concept. Distinct Readwise semantics: selection-based creation from an existing highlight, all-instances-hidden, 12-word phrase cap.
- Spaced repetition scheduling: Anki chunk 2 (SM-2/FSRS), Mochi chunk 1, Brainscape chunk 1, Quizlet chunk 1 cover schedulers. Distinct here: half-life probability model with named speeds and a 50% resurfacing threshold, and feedback-as-interval-choice.
- Streaks: Duolingo chunk 1 owns streak mechanics; Readwise's streak is noted only for the Themed-Review substitution rule.
- Inline tags: Obsidian tags chunk and Mochi chunk 1 cover tagging; distinct here is the import-time `.` action syntax executed from notes written on third-party readers.
- AI auto-selection of review material: Duolingo's personalized practice is adjacent; Themed Connections' library-size gate (100 highlights) and save-as-recurring path are distinct.

Distinct content in this chunk: highlight-count-proportional sampling with diminishing re-show, three-level frequency tuning, quality filter with CJK caveat, skip-vs-process review semantics, two-half Daily Review, Mastery half-life model, Themed Reviews/Connections, action tags, soft-discard sync rationale, TTS review playback.

## 6. Source ledger (exact URLs)

Official Readwise docs (no version pin available; retrieved 2026-11-29):

1. https://docs.readwise.io/highlights/docs/faqs/reviewing-highlights
2. https://docs.readwise.io/highlights/guides/mastery
3. https://docs.readwise.io/highlights/guides/themed-reviews
4. https://docs.readwise.io/highlights/guides/action-tags
