# Learning Hub research: Anki chunk 2 — Scheduling: learning, lapses, daily limits, SM-2 knobs, FSRS

Area: Anki manual (docs-only). Self-contained; numbering starts at 1. Chunk 1 of this Anki series covers the core model and studying flow; this chunk covers what decides when a card comes back.
Claim tags: [V] source-verified, [D] dated/version-bound, [I] inferred, [U] unknown.

## 1. Provenance and source state

- Primary source: official Anki Manual, `ankitects/anki-manual` raw files commit-pinned at `5e42c2c4bfc6ef3af87a995920137c8d4ca6771e` (main head, authored 2026-11-13T12:21:21Z, "update copyright (#506)"). Commit-pinned paths are immutable. [V][D]
- No source was inaccessible.
- Measured fetch times (wall clock, `date` command, EET = UTC+2, 2026-11-29):
  - deck-options.md and studying.md came in batch A1 (3 pages incl. getting-started.md): 00:54:11.150–00:54:13.162 (2.01 s). [V]
  - leeches.md (single page, fetched to close a cross-reference from deck-options.md): 00:55:53.400–00:55:55.220 (1.82 s). [V]

## 2. What the Anki manual documents

### 2.1 Deck options structure

- Deck options are grouped into presets shared across decks; subdeck cards use their own deck's preset for per-card options (learning steps), while the selected deck's preset controls session-level options (mixing, display order). Per-deck daily limits allow one preset with different limits per deck: scope options are Preset (all decks), This deck, and Today only. [V — deck-options.md]
- "Limits start from top": off by default, so a parent deck's daily limits do not bind a subdeck studied directly; when on, higher-level limits apply to subdecks too. [V — deck-options.md]

### 2.2 Daily limits

- New cards/day: caps introductions per day the program is opened; unused allowance does not roll over. Subdeck limits cap draws from each subdeck; the selected deck's limit caps the session total. Guidance: ~20 new cards/day yields roughly ~200 reviews/day over time; backlog guidance is to pause new cards, not lower limits into negative review pressure. [V — deck-options.md]
- Maximum reviews/day: caps review cards; hidden reviews trigger a congratulations-screen suggestion to raise the limit. Interday learning cards count toward the review limit. [V — deck-options.md]
- New cards ignore review limit: off by default (review limit also blocks new cards); when on, new cards still show at review cap. [V — deck-options.md]

### 2.3 Learning (new cards)

- Learning steps: space-separated delays (e.g. `1m 10m 1d`). Good advances one step; Again restarts at step 1; graduating on Good after the last step. Hard behavior: on the first step, shows the average of the first two steps (`6m` for `1m 10m`; with a single step, 1.5x that step, capped at step + 1 day); on any later step, repeats the current step. [V — deck-options.md]
- Day boundaries: sub-day steps show as soon as the delay passes, ahead of reviews and new cards; steps crossing a day boundary convert to whole days (6h delay with day start in 5h becomes 1 day). Learning cards may appear up to 20 minutes early when nothing else is due (preference). [V — deck-options.md]
- Graduating interval: days until first review after the final step's Good. Easy interval: days assigned when Easy is pressed on a learning card; Easy graduates immediately from any step; manual says Easy interval should be >= graduating interval, typically a few days longer. [V — deck-options.md]
- Insertion order: sequential vs random placement of new cards in the due-number queue; manual recommends leaving it Sequential on recent versions and steering order via display order instead. [V — deck-options.md]

### 2.4 Lapses

- Again on a review card is a lapse: the card enters relearning steps, then returns to review. Blank relearning steps skip relearning and assign a 1-day interval by default. Minimum interval floors the post-relearning interval (default 1 day). [V — deck-options.md]
- Leeches: each review lapse increments a counter; at 8 lapses (adjustable) the note is tagged `leech` and the card suspended (suspension optional). Further warnings recur at half the threshold (every 4 lapses after 8). Manual handling strategies: edit/split the card, delete or suspend, or sequence around interfering material. [V — leeches.md]

### 2.5 SM-2 review scheduling (Advanced section)

- Starting ease: ease factor assigned at graduation, default 2.50; Good multiplies the interval by roughly the ease. Ease then moves with ratings. [V — deck-options.md]
- Easy bonus: extra multiplier on Easy, default 1.30 (Easy interval = 1.3x the Good interval). [V — deck-options.md]
- Hard interval: multiplier relative to the previous interval, default 1.20 (10d becomes 12d). [V — deck-options.md]
- New interval: multiplier applied to the previous interval on lapse, default 0.00 (delay resets to zero, then minimum interval applies); manual recommends the default, citing SuperMemo's post-lapse stability observation. [V — deck-options.md]
- Interval modifier: global multiplier on all computed review intervals (default 1.00). Manual gives the SuperMemo log formula, log(desired retention) / log(current retention), to tune toward a target mature retention (~90% expected for average users), and warns the retention-vs-workload trade-off is non-linear (85% -> 90% costs ~35% more frequent reviews). Anki forces each new interval at least 1 day longer than the previous one. [V — deck-options.md]
- Maximum interval: cap on interval length in days. [V — deck-options.md]
- Custom scheduling: a global JavaScript hook (`states` object) for user-defined scheduling across all presets. [V — deck-options.md]

### 2.6 FSRS

- FSRS (Free Spaced Repetition Scheduler) is the alternative to legacy SM-2. Enabling is global: it cannot be on for some presets and off for others; parameters and desired retention are preset-specific. Prerequisites: FSRS-capable clients on every device (Anki 23.10, AnkiMobile 23.10 listed); clear any legacy custom-scheduling FSRS first. [V — deck-options.md; D]
- Desired retention: target recall probability at due time; called the most important FSRS setting; default 90%; workload rises steeply above 90% and can be overwhelming above 97%. Different presets can carry different retention targets. [V — deck-options.md]
- Habit warning: FSRS assumes Hard means successful recall with effort; pressing Hard on a failure corrupts intervals upward; Again must be used for failures. [V — deck-options.md]
- Parameters: per-preset, machine-learned by the Optimize button from review history; do not hand-edit or copy between users. Optional slow "check health when optimizing" reports fit; common causes of poor fit include too little review data. "Ignore reviews before" date excludes history (e.g. imported scheduling data). [V — deck-options.md]
- SM-2 retention (hidden unless FSRS is on): assumed retention (default 90%) used to fill gaps in review history predating complete records. [V — deck-options.md]
- Reschedule cards on change: off by default; when on, changing parameters/retention/enabling FSRS rewrites existing due dates; manual suggests backing up first. [V — deck-options.md]
- Compute minimum recommended retention (CMRR): computes the retention value yielding the most material learned per time; going below it wastes time on re-forgetting; choosing above it is a valid time-for-retention trade. (The summary-level note that CMRR was removed in Anki 25.07 comes from release notes outside the pinned manual, so it is not asserted here.) [V — deck-options.md; U on current-version availability]
- Simulator: projects workload from New cards/day, Maximum reviews/day, Maximum interval, using real card memory states (difficulty, stability, retrievability) plus current parameters and retention, to pick a tolerable desired retention. [V — deck-options.md]
- Learning steps under FSRS: (re)learning steps of 1 day or more are not recommended; keep steps sub-day so first reviews land where FSRS computes them; keep step counts minimal. In the latest version at authoring time, leaving the steps field empty lets FSRS control short-term scheduling (marked experimental; Again intervals can still reach a day or more). [V — deck-options.md; D]
- Add-ons affecting intervals should not be used with FSRS; a community compatibility list is linked. [V — deck-options.md]
- Easy Days: configurable lighter days that work with both FSRS and SM-2; changes apply only to future intervals, not retroactively. [V — deck-options.md]

## 3. Proposed Learning Hub design (proposal, not Anki documentation)

Per-capability data-model hints. All of section 3 is proposal.

- Scheduler interface with two pluggable algorithms (rule-based SM-2-style ease multipliers; parameter-fitted FSRS-style), switched globally, with per-preset parameters. [I — informed by 2.5, 2.6]
- Per-card scheduling record: state, step index, due, interval, ease (SM-2) or difficulty/stability/retrievability (FSRS), lapse counter, leech flag. [I — informed by 2.4-2.6]
- Rating semantics must be honest: Hard is a success grade; treat it as such in model updates or intervals inflate. Encode in UX copy. [I — informed by 2.6]
- Daily limits as gather-time caps at two scopes (per subdeck, per selected deck), with no rollover of unused new-card allowance. [I — informed by 2.2]
- Leech handling as an automated workflow (threshold tag + optional suspend) feeding a review queue for card editing, since editing is the manual's primary remedy. [I — informed by 2.4]
- Expose a simulator (projected daily reviews vs retention target) as the tuning UI instead of raw parameters. [I — informed by 2.6]

## 4. Acceptance checks (proposed tests only)

- [ ] With steps `1m 10m 1d`: Good advances 1m -> 10m -> 1d -> graduate; Again returns to 1m; Hard on step 1 shows 6m; Hard on step 2 repeats 10m. (Tests 2.3)
- [ ] A 6h step with day rollover in 5h schedules as 1 day. (Tests 2.3)
- [ ] Easy on any learning step graduates immediately with the Easy interval. (Tests 2.3)
- [ ] Lapse with blank relearning steps yields a 1-day interval; minimum interval floors longer relearning outcomes. (Tests 2.4)
- [ ] The 8th lapse tags the note `leech` and suspends the card; the next warning arrives at 12 lapses. (Tests 2.4)
- [ ] SM-2: Good multiplies interval by current ease; Easy applies 1.30 on top; Hard applies 1.20 relative to the previous interval; lapse resets to zero plus minimum interval; every new interval exceeds the previous by at least 1 day. (Tests 2.5)
- [ ] Interval modifier 0.80 shrinks a 10-day interval to 8 days. (Tests 2.5)
- [ ] FSRS toggle is global across presets; parameters stay preset-specific. (Tests 2.6)
- [ ] Desired retention increase raises projected daily reviews in the simulator. (Tests 2.6)

## 5. Overlap with already delivered chunks

- Anki chunk 1 (mine): studying flow, display order, sibling burying, and fuzz live there; this chunk deliberately does not restate them, though deck-options.md documents both in one page.
- Obsidian Bases/Search chunks (query primitives): no overlap; nothing here is query syntax.
- Wonderspace stats/journal chunk: Anki's retention graphs are mentioned only as the source of the mature-retention reading used for interval-modifier tuning; no stats feature inventory here.
- RemNote area: reassigned to the Obsidian worker per latest parent instruction; not covered here.

## 6. Source ledger (exact URLs, commit-pinned)

Official Anki Manual, `ankitects/anki-manual@5e42c2c4bfc6ef3af87a995920137c8d4ca6771e`:

1. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/deck-options.md
2. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/studying.md
3. https://raw.githubusercontent.com/ankitects/anki-manual/5e42c2c4bfc6ef3af87a995920137c8d4ca6771e/src/leeches.md
4. Commit metadata: https://api.github.com/repos/ankitects/anki-manual/commits/main
