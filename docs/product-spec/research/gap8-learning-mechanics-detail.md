> CORRECTION: ignore this chunk's claim that exam-date scheduling was not found. remnote-inventory-02-rems-references-queues.md already covers exam setup, final review, mastery and study days. Revlog numeric type mappings need source-section confirmation before copying.

# Learning Hub research: Gap 8 chunk 1 — Learning mechanics detail (TTS, .apkg import/export, per-card stats)

Area: gap 8. Only mechanics missing from earlier chunks are documented here; the overlap section lists what earlier chunks already own. Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary sources: Anki Manual commit-pinned raw files (immutable, pin `5e42c2c4bfc6ef3af87a995920137c8d4ca6771e`), official Mochi docs, official Brainscape help center. Mochi and Brainscape hosted pages: no version pin available; retrieved 2026-11-29. [V][D]
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): gap-8 batch 1 (3 Anki raw pages, Mochi importing, Brainscape track-studies): 01:14:49.736–01:14:50.830 (1.09 s, 5 pages). The Anki TTS section comes from templates/fields.md fetched in the earlier Anki batch A2 (measured times recorded in anki-01/anki-03). [V]
- Nothing inaccessible. The Brainscape article's inline "SUMMARY" block did not render; the rest of the page was usable.

## 2. Newly documented mechanics

### 2.1 Anki template TTS (commit-pinned manual)

- `{{tts en_US:Front}}` reads a field in a card template (requires Anki 2.1.20 / AnkiMobile 2.0.56 / AnkiDroid 2.17). Voices come from the OS on Windows/macOS/iOS; Linux has none built in (add-on provided). [V — templates/fields.md at pin; D]
- Voice selection: `{{tts-voices:}}` lists available voices; `voices=Apple_Otoya,Microsoft_Haruka` gives a per-platform fallback list (first available wins); `speed=0.8` adjusts rate in some implementations; language code is mandatory. [V]
- `cloze-only:` filter (2.1.29+) reads only the elided sections of a cloze note. `[anki:tts lang=en_US]...[/anki:tts]` (2.1.50+) reads multiple fields and static template text. [V]

### 2.2 Anki packaged decks: .apkg and .colpkg (commit-pinned manual)

- Two package kinds: `.colpkg` (whole collection, scheduling always included; importing it replaces the current collection's cards but keeps existing media) and `.apkg` (one deck plus children; importing merges into the collection, keeping the newer version of previously imported notes by modification time). A file named exactly `collection.apkg` is a collection package. [V — exporting.md at pin]
- Scheduling on import: since Anki 23.10, leaving "Import any learning progress" unselected strips imported scheduling information and removes leech/marked tags; decks shared by others may otherwise arrive with the author's intervals. [V — importing/packaged-decks.md; D]
- Update semantics: re-importing an updated shared deck updates notes by default, unless the note type changed (added field etc.), in which case only missing notes import. Since 23.10 the importer can unconditionally update, never update, or merge note types (preserving templates and fields from both versions; merge relies on template/field ids introduced in 2.1.67, falling back to name comparison; triggers a full sync). [V — importing/packaged-decks.md; D]
- Export options: include scheduling (off for sharing: strips all scheduling plus marked/leech tags), include deck presets, include media, legacy-format toggle (readable by old clients, slower/larger). Plain-text export round-trips edits back if the first field is unchanged. [V — exporting.md]

### 2.3 Anki per-card stats and collection statistics (commit-pinned manual)

- Card Info: position (new-card order, changeable in browser, unused once studied), interval, ease (approximate Good-growth), and the card's full review history; manually rescheduled reviews are recorded as type Manual with rating 0. [V — stats.md]
- Statistics window: deck / collection / arbitrary-search scopes; history scopes 12 months, all history, deck life; PDF export. Deleted notes keep their review history, visible only in collection-scope stats. [V]
- Documented graphs: Future Due forecast with a daily-load estimate computed as the sum of 1/interval over cards (sub-day intervals count as 1); Calendar heatmap; Reviews and Review Time by card state (learning/young/mature/relearning/early-cram); Card Counts pie; Review Intervals cumulative distribution; Card Ease; FSRS-only Stability, Difficulty, Retrievability graphs, with "estimated total knowledge" = average retrievability x cards reviewed at least once; Hourly Breakdown of pass rate; Answer Buttons counts per card state. [V]
- True Retention table: mature = interval >= 21 days; only the first review per card per day counts; Again = fail, Hard/Good/Easy = pass; the manual recommends comparing true retention to FSRS desired retention and lists four remedies when they diverge (optimize parameters, split presets, suspend/reformulate leeches, use buttons as intended). [V]
- Manual analysis: the documented revlog table schema — id (review time, ms epoch), cid (card id = creation ms), ease (button 1-4), ivl (days; negative = seconds for learning), lastIvl, factor (permille), time (ms on card), type (0 learning, 1 review, 2 relearning, 3 early cram). [V]

### 2.4 Mochi import semantics (official docs)

- `.apkg` import includes review history; during import Mochi strips CSS/JavaScript and converts HTML to Markdown, with a documented appearance-mismatch caveat and pre-export cleanup advice (remove HTML/CSS/JS, simplify templates). [V — mochi.cards/docs/import-and-export/importing]
- `.mochi` native format is a ZIP archive of JSON plus assets, the only format preserving review history, card order, templates/fields, tags, and attachments; externally creatable by renaming. Updating an existing deck externally requires a top-level `:cards` key with matching `:deck-id`. [V]
- CSV import: with a template, columns map to fields via header names or field IDs; without one, columns become card sides. Markdown import: folder of files (one card each) or single file split by a chosen delimiter; attachments referenced in Markdown/CSV are picked up via the file picker; Markdown imports preserve no metadata (review history, order). [V]

### 2.5 Brainscape Round stats delta (official help, updated 2026-09-24)

- During a study Round, the screen shows live time spent, ratings given this Round, and confidence gained; an Overall Progress toggle shows cards left to review, the confidence-rank distribution, and overall mastery for the deck/class. [V — track-studies article]

### 2.6 Exam-date scheduling

- Not found in the pages fetched for any corpus product. The nearest covered mechanics: Quizlet's one-shot scored Test mode and AI Practice Tests (quizlet-01) and Busuu's Study Plan with an estimated completion date (busuu-01). [V — pages fetched]

## 3. Proposed Learning Hub design (proposal, not source documentation)

Per-capability data-model hints. All of section 3 is proposal.

- TTS as a template-level directive with language code, per-platform voice fallback list, optional speed, and a cloze-only filter; availability varies by client, so the directive must degrade silently. [I — informed by 2.1]
- Import as merge, not overwrite: newer-modification-time wins, scheduling import as an explicit opt-in that also strips workflow tags when declined, and a note-type merge mode keyed on stable template/field ids. [I — informed by 2.2]
- Package kinds with different blast radii: a deck package that merges vs a collection package that replaces; export-time switches for scheduling, presets, media, and legacy compatibility. [I — informed by 2.2]
- A single append-only review log (the revlog schema: timestamp, card, grade, new/old interval, factor, time spent, review type) as the one record every stat, forecast, and scheduler audit derives from. [I — informed by 2.3]
- Daily load as sum of 1/interval: a simple, explainable workload forecast; mature threshold (>=21 days) and first-review-per-day rules make "true retention" a defined, testable metric to hold against the scheduler's target. [I — informed by 2.3]
- Format portability ladder: native format preserving history (ZIP+JSON), foreign package with history and cleanup caveats, Markdown/CSV with documented metadata loss. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] A `tts` directive with a voice fallback list picks the first voice available on the current platform; on a platform with no voices the card still renders. (Tests 2.1)
- [ ] Importing a shared deck with scheduling import declined strips intervals and leech/marked tags. (Tests 2.2)
- [ ] Re-importing an updated deck after local edits keeps local edits when the local note is newer; a note-type change blocks the update path but still imports missing notes. (Tests 2.2)
- [ ] Card Info shows the full review history including a Manual entry with rating 0 after a set-due-date action. (Tests 2.3)
- [ ] True retention counts only the first review per card per day and treats mature as interval >= 21 days. (Tests 2.3)
- [ ] Importing an .apkg preserves review history but strips CSS/JS from templates. (Tests 2.4)

## 5. Overlap with already delivered chunks (credited, not re-documented)

- Leeches: owned by anki-02 (counter, 8-lapse threshold, optional suspend, half-threshold warnings). This chunk adds only the leech-tag stripping on import/export (2.2).
- Cloze: owned by anki-03 (syntax), logseq-04, readwise-01, mochi-01. Only the TTS cloze-only filter is new (2.1).
- Image occlusion: owned by anki-03. Nothing new needed.
- Reverse cards: owned by anki-01, mochi-01, brainscape-01. Nothing new.
- Deck options: owned by anki-02. Nothing new.
- Mock exams: owned by quizlet-01 (Test mode, AI Practice Tests). 2.6 records exam-date scheduling as not found.
- TTS: per-card language-driven TTS owned by quizlet-01, TTS quota by mochi-02, TTS review playback by readwise-01. New here: Anki's template-level TTS directive system (2.1).
- Brainscape dashboards: owned by brainscape-01 (mastery, Learners Tab). 2.5 adds only the Round-level live stats delta.
- Mochi `.mochi` as the history-preserving format: noted in mochi-01; 2.4 adds the ZIP/JSON structure and import-side semantics.
- Duolingo chunk 1: no import/stats/TTS-template mechanics there; no overlap.

Distinct content in this chunk: the Anki TTS directive language (voices/speed/cloze-only, version floors), the .apkg/.colpkg merge-vs-replace import contract with scheduling opt-in and note-type merge, the Card Info + statistics graph inventory with daily-load and true-retention definitions, the revlog schema, Mochi's import-cleanup contract and format ladder, Brainscape Round-level live stats.

## 6. Source ledger (exact URLs)

Commit-pinned Anki Manual (immutable, `5e42c2c4bfc6ef3af87a995920137c8d4ca6771e`):

1. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/importing/packaged-decks.md
2. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/exporting.md
3. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/stats.md
4. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/templates/fields.md (TTS sections; fetched in the earlier Anki batch)

No version pin available; retrieved 2026-11-29:

5. https://www.mochi.cards/docs/import-and-export/importing/
6. https://brainscape.zendesk.com/hc/en-us/articles/360030693491-How-do-I-track-my-studies (updated 2026-09-24)
