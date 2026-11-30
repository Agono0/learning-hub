# Local audit — chunks in my partition (Anki, Logseq, Anytype, Quizlet, Mochi, Duolingo, Brainscape, Khan, Readwise x2, Coursera/edX, Memrise, Busuu)

Audit only, no new research. Raw = measured `wc -l` of the delivered file. "No unique credit" lists mechanics an earlier delivered chunk (any product) already owns; distinct semantics are what remains. No unique-line totals are invented here. All files are in /downloads/learning-hub-research/.

## 1. Corrections and wording issues still standing (applies across areas)

1. **quizlet-01 line 8 and quizlet-02 line 8** — both still read "retrieval date is the pin: 2026-11-29". This violates the peer rule (retrieval date is freshness metadata, not a pin). A qualifier note was sent at delivery; the files were never changed. Should read "no version pin available; retrieved 2026-11-29".
2. **logseq-01 line 10** — still contains "not the unreleased DB model". The chunk-1 qualifier note withdrew the release-status claim (docs do not establish released/unreleased status). File unchanged.
3. **readwise-02 (two splice corrections, file unchanged)** — (a) 2.1 first bullet overgeneralizes: "Every highlight and note made in Reader automatically syncs" must carry the document-note exception (bullet 4 has it); (b) 2.6 "No Reader-side review or SRS exists" and overlap-section "Review/SRS/streaks: none exist in Reader" are global negatives; corrected wording: "not found in the pages fetched".
4. **coursera-edx line 71** — "Coursera/edX use no virtual currency" is a global negative no fetched page states. Should be "no virtual currency found in the pages fetched".
5. **logseq-01 source ledger item 21** — labels `https://api.github.com/repos/logseq/docs/commits/master` as "Repo pin". That endpoint tracks mutable master head; only the recorded commit hash `db1d242…` is the pin. Minor mislabel.
6. **anytype-04 line 8** — "API version 2025-11-08 pinned in URLs and the `Anytype-Version` header". This is a real API version identifier, not a retrieval date; listed for peer judgment on wording.
7. **Bare "no overlap" lines without duplicate lists** — anki-01, anki-02, anki-03, logseq-01, logseq-02, logseq-03, anytype-01, anytype-02 were delivered before the 1:01 AM peer rule and contain bare "no overlap" boundary lines (vs Wonderspace, Notion, AppFlowy, Obsidian chunks). logseq-04/05/06, anytype-03/04, quizlet-01/02 still contain short "no overlap" lines but with scoping reasons attached. From logseq-04/mochi-01 onward the list-duplicates-then-count-distinct style is used throughout.
8. **Correction notes delivered against unchanged files (exclude notes, not files)**: logseq-01 qualifier, logseq-02 overlap correction, logseq-03 Daily-notes diff, quizlet pin-wording qualifier, readwise-02 splice. No replaced/superseded file versions exist in my partition (the Roam and Obsidian items are other workers').

## 2. Per-area audit

### Anki (3 chunks, raw 98 + 100 + 96 = 294)

- **anki-01-core-model-studying.md** (98): No unique credit: none within file; bare "no overlap" lines vs Wonderspace and Notion chunks (pre-rule style). Distinct: note/card separation, note types vs card types, studying flow, new-card display order, sibling burying, interval fuzz, browser/flag/marked model.
- **anki-02-scheduling-fsms.md** (100): No unique credit: retention-graph mention rests on Wonderspace stats/journal adjacency (one line, no stats inventory). Distinct: SM-2 knobs (starting ease 2.50, easy bonus 1.30, hard interval 1.20, new interval 0.00), FSRS parameters and desired retention (default 90%, <97% guidance), CMRR (tagged [U], removed in 25.07), presets/deck options.
- **anki-03-templates-addons-sync.md** (96): No unique credit: plugin-ecosystem framing belongs to Logseq chunk 2/Obsidian plugins chunk (not restated). Distinct: template/field engine with conditional replacement, cloze syntax incl. nesting (2.1.56+) and no-partial-overlap rule, Image Occlusion, add-on breakage contract and distribution, AnkiWeb first-sync upload/download then merge rules, self-hosted sync.

### Logseq (6 chunks, raw 136 + 129 + 115 + 100 + 73 + 68 = 621)

- **logseq-01-outliner-block-references.md** (136): No unique credit: page links, block references, embeds/transclusion duplicate the Obsidian links chunk (259). Distinct: outliner-first addressable blocks, reference counters with grouped-by-page expansion, embed-in-place editing, paste-time id stripping. Issues: items 2 and 5 in section 1.
- **logseq-02-queries.md** (129): No unique credit: none claimed vs delivered chunks; bare "no overlap" lines (pre-rule). Distinct: simple query language, advanced Datalog queries, `between`/journal queries, query functions, result views, `block/refs` edges. Note: overlap-correction note stands against this file.
- **logseq-03-journals-graph-search.md** (115): No unique credit: global/local graph view duplicates Obsidian graph chunk (182); generic search operators/UX duplicate Obsidian search chunk (80); daily-notes core concept may duplicate Obsidian daily notes chunk (54) — Daily-notes diff note stands; only Logseq deltas should get credit. Distinct: midnight auto-creation, linked-references resurfacing, 14 title formats, filename-format mapping, modal filters, accent folding, rebuild-index.
- **logseq-04-flashcards-whiteboards.md** (100): No unique credit: generic spatial-canvas framing duplicates Obsidian canvas chunk (341); SRS depth left to Anki chunks (scheduling algorithm [U]); cloze concept duplicates Anki chunk 3. Distinct: `#card` tag model, `{{cards}}` queryable review sets, tldraw-fork whiteboard with outliner portals, `.edn` storage, element locking, Quick Add.
- **logseq-05-plugins-themes.md** (73): No unique credit: generic community-plugin system duplicates Obsidian plugins chunk (364); CSS snippet mechanics belong to Obsidian editing-syntax area. Distinct: iframe isolation with model callbacks, plugins.edn replication, 12-hour update checks, themes-as-plugins, custom.css/config.edn/export.css split.
- **logseq-06-publishing-export.md** (68): No unique credit: hosted-publishing concepts duplicate Obsidian publish chunk (123); public web sharing duplicates Notion sharing chunk (512). Distinct: static-SPA self-hosted publish model, export scope x format matrix with per-format transforms.

### Anytype (4 chunks, raw 119 + 110 + 72 + 91 = 392)

- **anytype-01-objects-types-properties-links-templates.md** (119): No unique credit: generic properties duplicate Obsidian properties chunk (102); generic linking/backlinks duplicate Obsidian links chunk (259); database/template model framing belongs to Notion chunks (1001/433). Distinct: typed property formats, type-independent property definitions, two-level removal, three link kinds, `@`-date links, single-Type objects, creation-time template application.
- **anytype-02-queries-collections-views-graph.md** (110): No unique credit: generic view/filter/formula framing duplicates Obsidian Bases chunk (147); graph basics duplicate Obsidian graph chunk (182); Notion views/filters (1001). Distinct: Types-as-built-in-Queries, Collections vs Queries split, dynamic values (Current User, This Object), per-block inline view overrides, drag-between-views property writes, three graph edge kinds.
- **anytype-03-collaboration-sharing.md** (72): No unique credit: permission-model framing duplicates Notion sharing chunk (512); web publishing mechanics belong to Obsidian publish chunk (123). Distinct: space-scoped role ladder (viewer/editor/admin/owner) with privilege table, invite links, ownership transfer.
- **anytype-04-sync-encryption-api.md** (91): No unique credit: generic E2EE framing belongs to Obsidian sync chunk (398); merge rules belong to Anki chunk 3; cloud API shape belongs to Notion API chunk (413). Distinct: network modes, two-layer key model, IPFS storage, localhost-only API with challenge pairing, versioned API (see item 6 in section 1).

### Quizlet (2 chunks, raw 95 + 83 = 178)

- **quizlet-01-study-modes-srs.md** (95): No unique credit: scheduling depth belongs to Anki chunks 1-3 (Quizlet kept qualitative only); `#card` model belongs to Logseq chunk 4; timer/audio belong to Wonderspace focus/audio. Distinct: per-mode engines, star-to-study scoping, not-studied/learning/mastered bucketing from cross-activity history, qualitative 4-grade ladder. Issue: item 1 in section 1 (pin wording).
- **quizlet-02-sets-sharing-classes-pricing.md** (83): No unique credit: role ladders/invite links belong to Anytype chunk 3; generic sharing to Notion sharing chunk (512); generic tagging to Obsidian tags chunk. Distinct: teacher/student role-typed sharing, Class Progress, folder-scoped tags, import routes, pricing tier facts. Issue: item 1 in section 1 (pin wording).

### Mochi (2 chunks, raw 90 + 84 = 174)

- **mochi-01-cards-templates-srs.md** (90): No unique credit: `[[wikilink]]` backlinks duplicate Obsidian links chunk (259) and Logseq chunk 1; `#tag` inline organization duplicates Obsidian tags chunk; FSRS core duplicates Anki chunk 2; note-type templates duplicate Anki chunk 3; generic markdown belongs to Obsidian/Wonderspace editing chunks. Distinct: `---` multi-side cards, archive-as-opt-out, Learn-then-Review pipeline, re-review queue, multiple review histories per card, template field maps with IDs and conditional sections.
- **mochi-02-sync-pricing-api.md** (84): No unique credit: sync-model framing belongs to Obsidian sync chunk (398); API framing belongs to Anytype chunk 4 and Notion API chunk (413); publishing-by-link belongs to Anytype chunk 3 and Logseq chunk 6; tiering pattern cross-referenced to Quizlet chunk 2. Distinct: account-less offline core with downgrade guarantee, per-service monthly AI quotas with exact numbers, one-concurrent-request API rule, pos-key ordering, due-by-date endpoint, reviews array with unbackfilled duration.

### Duolingo (1 chunk, raw 94)

- **duolingo-01-mechanics.md** (94): No unique credit: mistakes review is adjacent to Anki chunk 2 lapse handling and Quizlet chunk 1 starred-missed study (scheduling semantics stay with Anki); audio features belong to Wonderspace audio chunk; subscription tiering pattern already in Quizlet chunk 2 and Mochi chunk 2. Distinct: streak freeze/repair split, league ladder with cohort matching and Diamond Tournament, Hearts-to-Energy transition with documented rationale, XP examples, practice tab skill sessions, Super/Max benefit and constraint facts.

### Brainscape (1 chunk, raw 83)

- **brainscape-01-confidence-srs.md** (83): No unique credit: qualitative rating-to-interval ladder duplicates Quizlet chunk 1's pattern; scheduler internals belong to Anki chunk 2 (Brainscape formula proprietary [U]); reverse study duplicates Mochi chunk 1 and Anki chunk 1; bookmarks duplicate Obsidian bookmarks chunk; teacher-side stats duplicate Quizlet chunk 2 Class Progress pattern. Distinct: mandatory 1-5 confidence self-rating, relative self-correcting scheduling, four interval presets with custom per-rating mapping, Cards Overdue scope rules, mastery-as-weighted-confidence, Smart Study percentage interleaving, preview pre-curation, 20-200 deck-size guidance.

### Khan (1 chunk, raw 91)

- **khan-01-mastery-progress.md** (91): No unique credit: mastery bucketing duplicates Quizlet chunk 1; mastery-as-average adjacent to Brainscape chunk 1; effort-vs-mastery separation duplicates Duolingo chunk 1's XP pattern; teacher activity log duplicates Quizlet Class Progress / Brainscape Learners Tab pattern. Distinct: exact 70%/100% exercise thresholds, mixed-assessment-only Mastered level, prerequisite propagation, triangular course levels with skill points, content-update reconciliation, energy-points-as-effort with five-tier badges.

### Readwise (2 chunks, raw 83 + 84 = 167)

- **readwise-01-highlight-review.md** (83): No unique credit: cloze concept duplicates Anki chunk 3 and Logseq chunk 4; scheduler families belong to Anki chunk 2, Mochi chunk 1, Brainscape chunk 1, Quizlet chunk 1; streaks belong to Duolingo chunk 1; inline tagging belongs to Obsidian tags chunk and Mochi chunk 1. Distinct: highlight-count-proportional sampling with diminishing re-show, three-level Frequency Tuning, Highlight Quality Filter with CJK caveat, skip-vs-process review semantics, two-half Daily Review, half-life Mastery model (7/14/28-day initial half-lives, 50% threshold), Themed Reviews/Connections (100-highlight gate), import-time action tags, soft-discard sync rationale, TTS review playback.
- **readwise-02-reader-flow.md** (84): No unique credit: action tags duplicate readwise-01; inline tagging duplicates readwise-01; filtered queries conceptually duplicate Obsidian search/bases and Logseq chunk 2. Distinct: Reader↔Highlights↔extension sync contract with position-mismatch fallback, document-vs-highlight tag separation (no inheritance), three Library triage pipelines, Daily Digest, reading-progress/time/provenance as queryable fields, fixed document-type list, ingestion surface breadth. Issues: item 3 in section 1 (two splice corrections). Also carries the llms.txt truncation caveat (46 pages promised, content seen through Filtered Views; chunk relies on complete pages only).

### Coursera/edX (1 chunk, raw 90)

- **coursera-edx-01-progress-certificates.md** (90): No unique credit: mastery/progress scoring belongs to Khan chunk; SRS resurfacing to Readwise chunk 1; streak repair to Duolingo chunk 1. Distinct: personalized deadline schedules with auto-reset triggers (2 consecutive misses / one 2-week miss), Degree-mode hard deadlines, 180-day payment validity with progress preservation, certificate include/exclude field contract, never-expiring public verification URLs, identity verification tiers, grade table vs Course Completion Chart separation, derived program certificates (MicroMasters/MicroBachelors/Professional Certificate/XSeries), archived-course freeze. Issues: item 4 in section 1 (global negative). Also carries one flagged internal source conflict (sharing article lists approximate learning time on certificates; About article excludes hours).

### Memrise (1 chunk, raw 67)

- **memrise-01-review-srs.md** (67): No unique credit: scheduler families belong to Anki chunk 2, Mochi chunk 1, Brainscape chunk 1, Quizlet chunk 1, Readwise chunk 1; hearts as session currency belong to Duolingo chunk 1; error-driven practice adjacent to Brainscape/Duolingo; mode variety belongs to Quizlet chunk 1. Distinct: fixed public 8-rung interval ladder (4h > 12h > 24h > 6d > 12d > 48d > 96d > 6mo) with full reset on error, crowd-sourced 3/4/6-test difficulty brackets with individual-mistake override, Difficult Words auto+manual flagging, Speed Review arcade rules (hearts, timeout, 15-streak recovery, speed scoring). Note: sources are 2022-2024 vintage across split Zendesk subdomains; datedness caveat in-chunk.

### Busuu (1 chunk, raw 72)

- **busuu-01-grammar-ratings-certificates.md** (72): No unique credit: credential contract belongs to Coursera/edX chunk; mastery scoring belongs to Khan chunk; daily-goal planning belongs to Duolingo chunk 1; strength buckets conceptually overlap Brainscape's confidence scale. Distinct: two-sided hidden rating model (personal topic ratings vs population-calibrated exercise ratings, recency input, coarse mastery level shown), automatic review enrollment on lesson completion (no manual add), placement-test bulk mastery, CEFR-bound per-level certificates with skills summary and availability matrix, Study Plan commitment contract (5-30 daily minutes, estimated completion date, one plan per account).

## 3. Totals (raw only)

25 chunks, 2323 raw lines measured. Distinct-semantics separation is per area above; no assembled unique-line total is claimed.
