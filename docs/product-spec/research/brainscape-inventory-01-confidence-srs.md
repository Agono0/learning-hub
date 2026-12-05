# Learning Hub research: Brainscape chunk 1 — Confidence-based repetition and progress model

Area: Brainscape (docs-only, official help center). Self-contained; numbering starts at 1.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Brainscape Help Center (brainscape.zendesk.com). No version pin available; retrieved 2026-11-29. Articles carry "Updated" dates (Sep-Oct 2026 on the fetched pages), recorded where they matter. [V][D]
- No source was inaccessible.
- Measured fetch time (wall clock, `date`, EET = UTC+2, 2026-11-29): batch S1, 5 pages (algorithm, confidence rating, misrating, algorithm customization + overdue, study guide): 01:04:19.240–01:04:19.965 (0.72 s). [V]

## 2. What Brainscape documents

### 2.1 Confidence-Based Repetition (CBR)

- Core loop: answer in your head (active recall), flip, then self-rate confidence 1-5 (metacognition); the rating alone schedules the next appearance. Ratings are mandatory to advance. [V — algorithm article, updated 2026-10-19]
- Documented rough interval ladder: 1 -> a few minutes; 2 -> 10+ minutes; 3 -> a few hours; 4 -> a few days; 5 -> weeks or months. Actual intervals are personalized to study cadence and card staleness; the proprietary default algorithm's exact formula is not published. [V — interval ladder; U — formula]
- Ratings are relative, not absolute: rating everything 5 means 5s are all you see, forcing honest re-rating on repeat; rating too low self-corrects via quick repetition. Confidence ratings for a deck/class can be reset to start over (Pro feature). [V — misrating article, study guide]
- Rating guidance: 5 only when certain of permanent recall; 3-4 for known-now-unsure-later; 1 for unknown, which also shifts the mix away from new cards toward current ones. [V — rating article, updated 2026-09-24]
- Mix factors beyond the last rating: number of decks/classes in the study mix, recency of study, per-card elapsed time, and how many cards sit in each confidence bucket; stale cards resurface preferentially; new material is throttled until confidence builds. [V — algorithm article]

### 2.2 Algorithm customization and Cards Overdue (updated 2026-10-20, mobile-only at publication)

- Four repetition-interval presets: Cram (much shorter intervals, fixed), Default (proprietary, fixed), Long-Term Learning (sparser repetition, fewer overdue, fixed), Custom (user sets the interval per confidence rating, e.g. a 1 repeats in 1 minute or 1 day). Customizing is Pro; at publication mobile-only, web to follow; mobile changes do not yet affect web study. [V — customization article; D]
- Cards Overdue: cards whose recommended repetition interval has passed, surfaced explicitly and repeated before unseen cards in Smart Study. Scope rules: only decks/classes both downloaded and selected in the current study mix count; new (unrated) cards are excluded; the count grows as time passes. Checkpoint screen shows Cards Overdue, New Cards Left (unrated cards, "technically still a 0"), and estimated time left. When caught up, a "Study 10 Cards Anyway" path remains. [V]
- Interval settings do not directly change Mastery; faster repetition can raise mastery sooner. [V]

### 2.3 Mastery and stats

- Mastery is a weighted average of confidence ratings across all cards in a deck or class: 0% unstudied, 100% when every card is rated 5. Shown at deck and class level. Docs explicitly frame it as a study guide, not a scoreboard. [V — study guide, updated 2026-10-02]
- Stats surfaces: Leaderboard (Certified Classes, progress vs other learners), Class Stats (own stats plus class activity; other learners' detail only for class creator/Admin with Pro), Learners Tab on web for class admins (Pro); organizational licensing for advanced reporting. [V — study guide]

### 2.4 Study modes and content model

- Modes: Progressive (deck order), Random (shuffled), Study Mix (web; custom mix within a deck), Smart Study (mobile; interleaves cards across multiple classes with user-controlled percentage mix per subject). Preview/Browse flips through cards without activating the SRS; optional ratings there pre-curate the next real session's order. Reverse mode swaps question and answer sides. Bookmarking flags cards for later (mobile). [V — study guide]
- Deck size guidance: more than 20 and fewer than 200 cards per deck for the algorithm to work well. [V — study guide]
- Content hierarchy: Class > Deck > card; cards support text, images, audio, GIFs. Discovery: search, the "Knowledge Genome" topic tree, and expert-built Certified Classes aligned to exam outlines. Free tier samples content; Pro removes study limits (except personal-invitation content). AI-assisted card creation exists. Full sync across web and mobile. [V — study guide]

## 3. Proposed Learning Hub design (proposal, not Brainscape documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Self-rated confidence as the only scheduling input: a 1-5 scale is more expressive than binary grading without demanding the four-grade recall judgment of Anki; mandatory rating keeps data complete. [I — informed by 2.1]
- Relative scheduling: rank cards against each other by (rating, staleness, bucket sizes) instead of computing absolute due dates; misratings then self-correct without user repair. [I — informed by 2.1]
- Rating-to-interval mapping as a user-facing setting with fixed presets (cram/default/long-term) and a custom mode: exposes the scheduler's one understandable lever without exposing the algorithm. [I — informed by 2.2]
- Overdue as a first-class queue with explicit scope rules (only selected/downloaded material counts, new cards excluded) and overdue-before-new ordering. [I — informed by 2.2]
- Mastery as the mean of per-card confidence, shown per container; cheap to compute, honest about being an average of self-reports. [I — informed by 2.3]
- Interleaving as a mixing control (percentage per subject across classes) rather than a fixed shuffle. [I — informed by 2.4]
- Preview mode whose passive ratings seed the next session's order — a bridge between browsing and scheduled study. [I — informed by 2.4]

## 4. Acceptance checks (proposed tests only)

- [ ] Rating 1 resurfaces the card within the same session; rating 5 removes it for the longest interval the preset allows. (Tests 2.1)
- [ ] Rating every card 5 does not end study: the 5-rated cards keep cycling for re-rating. (Tests 2.1)
- [ ] Custom preset: setting rating-1 interval to 1 day keeps a 1-rated card away until the next day. (Tests 2.2)
- [ ] A deck not in the study mix contributes nothing to Cards Overdue; unrated cards never count as overdue. (Tests 2.2)
- [ ] Smart Study serves all overdue cards before any new card. (Tests 2.2)
- [ ] Mastery of a deck with two cards rated 3 and 5 sits strictly between 60% and 100%. (Tests 2.3)
- [ ] Preview ratings change the next session's order without starting the SRS clock. (Tests 2.4)
- [ ] Smart Study with a 70/30 class mix approximates that ratio over a session. (Tests 2.4)

## 5. Overlap with already delivered chunks

Duplicates listed, not assumed absent:

- Qualitative rating-to-interval ladder: Quizlet chunk 1 documents the same pattern (4 grades: minutes/soon/~day/~4+ days). Brainscape's ladder shape duplicates that pattern; the distinct semantics here are the 1-5 confidence (not recall) scale, relative self-correcting ratings, user-customizable mappings, and preset modes.
- Scheduling internals: Anki chunk 2 owns the deepest scheduler reference (SM-2/FSRS). Brainscape's formula is proprietary [U]; nothing to duplicate.
- Reverse-direction study: Mochi chunk 1 (Review Reverse with separate histories) and Anki chunk 1 (reversed card types) cover the concept; Brainscape's reverse is a display mode, noted only.
- Bookmarks: Obsidian bookmarks chunk covers bookmarking generically; noted once.
- Class/admin learner stats: Quizlet chunk 2 (Class Progress) covers teacher-side progress; Brainscape's Learners Tab is the same role pattern, distinct only in detail.
- Interleaving/mixing: no delivered chunk covers percentage-controlled cross-subject mixing; distinct.

Distinct content in this chunk: CBR's mandatory confidence self-rating, relative scheduling with self-correction, the four interval presets with per-rating custom mapping, Cards Overdue scope rules, mastery-as-weighted-confidence, Smart Study percentage interleaving, preview pre-curation, 20-200 deck-size guidance.

## 6. Source ledger (exact URLs)

Official Brainscape Help Center (no version pin available; retrieved 2026-11-29; article updated dates inline):

1. https://brainscape.zendesk.com/hc/en-us/articles/13103043051149-How-Does-Brainscape-s-Spaced-Repetition-Algorithm-Work (updated 2026-10-19)
2. https://brainscape.zendesk.com/hc/en-us/articles/115002736872-How-should-I-rate-my-confidences-When-should-I-rate-a-5 (updated 2026-09-24)
3. https://brainscape.zendesk.com/hc/en-us/articles/115002384312-What-if-I-don-t-rate-my-1-5-confidences-correctly (updated 2026-09-24)
4. https://brainscape.zendesk.com/hc/en-us/articles/49524433459853-Brainscape-s-New-Algorithm-Customization-Overdue-Cards-Feature (updated 2026-10-20)
5. https://brainscape.zendesk.com/hc/en-us/articles/17773783760141-Everything-you-need-to-know-to-study-effectively-in-Brainscape (updated 2026-10-02)
