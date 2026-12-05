# 46.06 Weakness radar

**Status:** reachable - `apps/web/app/weakness/page.tsx` exists and the import graph reaches it; `apps/web/tests/weakness-history-route.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns `/weakness` and its two data sources: Weakness Radar v2 at `/api/curriculum/skills/weakness-v2` and the skill-level radar inside `/api/curriculum/skills`. Leech handling at deck and browser level is 10.06 and 10.17 and is not repeated.

### MTC-601 Confusion pairs from failed neighbouring reviews

- **Parent / sub-features:** root of 46.06. Children: MTC-602 to MTC-605.
- **What it does:** `detectConfusionPairs` flags two cards that tend to be failed close together, a sign that the learner mixes them up. It sorts reviews by time, and for each Again (grade 1) looks at the next four reviews inside a window of 5 minutes; a second Again on a different card is a co-failure for that unordered pair.
- **Rules and edge cases:**
  - 1. Pairs are keyed `lowId:highId`, so A then B and B then A count for the same pair.
  - 2. Default minimum is 2 co-failures and window is 5 minutes; the route calls it with 2 and 5 minutes over the newest 1500 revlog rows.
  - 3. Only grade 1 counts as a failure; Hard (2) does not.
  - 4. `interferenceProbability` = min(0.95, 0.4 + 0.15*count), so 2 co-failures give 0.70 and 4 give 0.95.
  - 5. The contrast prompt asks for the fundamental distinction between the two previews, each cut to 40 characters.
  - 6. Cards missing from the preview map show as `Card #id`.
  - 7. Results are sorted by co-failure count, highest first.
- **Data:** computed on demand from `revlog` (card id, rating, reviewed_at). Output `ConfusionPair`.
- **API and events:** `confusionPairs` field of `GET /api/curriculum/skills/weakness-v2`.
- **UI:** a Semantic Interference section with the pair list and an empty state titled No confusion pairs detected.
- **Repo placement:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`.
- **Dependencies:** 10 for the review log.
- **Acceptance:**
  - [ ] Two Again reviews on cards 3 and 9 within a minute, twice, give one pair with count 2 and probability 0.70.
  - [ ] Two failures 6 minutes apart do not count.
  - [ ] Pairs listed as 9:3 and 3:9 merge into one.
- **Test plan:** unit tests on the window, the four-review limit and the merge.
- **Sources:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `packages/core/tests/weakness-v2.test.ts`; read.
- **Baseline:** [x] `packages/core/src/weakness.ts`.
- **Arabic and RTL:** detection uses grades, card ids and timestamps only, so it is script independent. The contrast prompt is an English sentence with the two previews in quotes, and `truncate` cuts previews at 40 UTF-16 units and adds three dots, which can split an Arabic letter from its diacritic or a surrogate pair. Previews come from the caller's map, with `Card #id` as fallback.

### MTC-602 Topic retention decay forecast

- **Parent / sub-features:** child of MTC-601.
- **What it does:** `calculateTopicRetentionForecast` gives each deck the average retrievability now and at 7, 14 and 30 days, plus a count of cards already due. It uses the FSRS retrievability curve per card and averages across the deck.
- **Rules and edge cases:**
  - 1. Stability is floored at 0.5 days and defaults to 2.0 when missing.
  - 2. Elapsed days come from `lastReview` when present; otherwise from stability plus the distance between the target instant and the due date (due is treated as last review plus stability).
  - 3. Each card's retrievability is clamped to 0.05..1.0 before averaging; the deck value is rounded to 2 decimals.
  - 4. A deck with no cards returns fixed values 1.0, 0.95, 0.90 and 0.85, not real projections.
  - 5. `urgentCardsCount` counts cards whose due time is at or before now.
  - 6. Only unsuspended cards are passed in by the route.
- **Data:** computed on demand from `cards` and `decks`. Output `TopicDecayForecast`.
- **API and events:** `topicForecasts` field of the weakness-v2 GET.
- **UI:** a trajectory section with one row per deck and a Review link to `/review?deckId=`.
- **Repo placement:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `apps/web/app/weakness/page.tsx`.
- **Dependencies:** 10 for FSRS retrievability.
- **Acceptance:**
  - [ ] An empty deck shows 1.0, 0.95, 0.90 and 0.85.
  - [ ] A card with stability 0.1 is treated as 0.5.
  - [ ] `urgentCardsCount` equals the number of due cards.
- **Test plan:** unit test with a fixed `nowMs` and cards with and without `lastReview`.
- **Sources:** `packages/core/src/weakness.ts`, `apps/web/app/weakness/page.tsx`; read.
- **Baseline:** [x] `packages/core/src/weakness.ts`.
- **Arabic and RTL:** the forecast is numeric. The page prints retention and day 7, 14 and 30 values as ASCII digits followed by `%` (`{cur}%`, `{d7}%`) with no locale formatting, so Arabic-Indic digits are never used and the sign sits after the number in an RTL page only through bidi rules.

### MTC-603 Leech decomposition and apply

- **Parent / sub-features:** child of MTC-601.
- **What it does:** `decomposeLeechCard` proposes smaller replacements for a card with many lapses, following the minimum information principle. The GET lists up to 10 cards with 5 or more lapses, worst first, each with candidates. POST `apply_decomposition` creates the chosen candidates and suspends the original.
- **Rules and edge cases:**
  - 1. A back with more than one part (split on full stops, line breaks and semicolons, parts over 5 characters) yields one basic candidate per part, titled with its part number.
  - 2. A single-part back yields two candidates: a cloze with the key fact and a why question.
  - 3. POST body: `action` apply_decomposition, optional `deckId` and `originalCardId`, and at least one candidate with front, back and format (basic default, or cloze).
  - 4. Target deck is the given deck, else the original card's deck, else the first deck, else a new deck named Decomposed Cards.
  - 5. All inserts and the suspension of the original run in one transaction; new cards are due now.
  - 6. Applying twice creates duplicates because nothing checks for earlier candidates; the page remembers applied cards only in memory.
  - 7. A cloze candidate is stored as text `front` with answers of `back`, and its front already contains a cloze marker for the first 30 characters of the back.
- **Data:** inserts `cards` rows (type basic or cloze); sets `suspended` on the original.
- **API and events:** `POST /api/curriculum/skills/weakness-v2`; `leechDecompositions` in the GET.
- **UI:** decomposition cards with an apply button, success toast Leech decomposed and a count of created cards.
- **Repo placement:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `apps/web/app/weakness/page.tsx`.
- **Dependencies:** 08 for cards.
- **Acceptance:**
  - [ ] Applying 3 candidates creates 3 cards and suspends the original in one transaction.
  - [ ] A failure midway leaves no new card.
  - [ ] A back with two sentences gives two candidates.
  - [ ] With no deck at all a Decomposed Cards deck is created.
- **Test plan:** route test of the transaction and the deck fallbacks; unit test of the split rule.
- **Sources:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `apps/web/app/weakness/page.tsx`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`; [~] no duplicate guard.
- **Arabic and RTL:** `decomposeLeechCard` splits the back on `.`, newline and `;` only. The Arabic semicolon (U+061B), comma (U+060C) and question mark (U+061F) are not separators, so an Arabic list written with them stays one part and falls to the cloze and why-question candidates. Parts of 5 units or fewer are dropped. The `(Part n/m)` suffix and rationales are English.

### MTC-604 Skill-level weakness radar inside /api/curriculum/skills

- **Parent / sub-features:** child of MTC-601.
- **What it does:** The skills route also returns a `radar` from `weaknessRadar`: the lowest-knowledge skills, the worst leeches and a count of confident misses in the last four weeks, with a one-line summary. It is a separate radar from v2.
- **Rules and edge cases:**
  - 1. Skills need at least `minAttempts` 3 to count; they sort by lowest `pKnown`, then fewest attempts; the list is capped at 5.
  - 2. Leeches here are cards with 8 or more lapses, limited to 10 in the query with no ordering, then sorted by lapses and capped at 5.
  - 3. The confident-miss count is distinct cards with confidence 1 and rating 1 in the last 28 days, excluding undone reviews.
  - 4. Summary text: with a leech of 8 or more lapses and a weak skill it names both; with only a skill it gives the percent known; with only a leech it says to watch it; otherwise it says there are no clear weaknesses yet.
  - 5. `/weakness` does not use this radar; it uses only weakness-v2.
  - 6. The two radars disagree on what a leech is (8 or more here, 5 or more in v2).
- **Data:** reads `skills`, `mastery`, `cards`, `revlog`.
- **API and events:** `radar` field of `GET /api/curriculum/skills`.
- **UI:** no component on `/weakness` shows it.
- **Repo placement:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/route.ts`.
- **Dependencies:** the skill tree in 12 for skills and mastery.
- **Acceptance:**
  - [ ] A skill with 2 attempts is not listed.
  - [ ] A card with 7 lapses is not a leech in this radar but is one in v2.
  - [ ] An undone confident miss is not counted.
- **Test plan:** unit tests on `weaknessRadar`; route test on thresholds.
- **Sources:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/route.ts`, `packages/core/tests/weakness.test.ts`; read.
- **Baseline:** [x] `packages/core/src/weakness.ts`; the threshold now matches v2 through `LEECH_LAPSE_THRESHOLD`.
- **Arabic and RTL:** skill names come from `skills.name` as stored and are passed through unchanged. Ranking sorts by mastery numbers and lapse counts, never by name, so there is no collation to get wrong. The radar summary is an English template with the skill name inserted.

### MTC-605 AS-BUILT: two leech thresholds and no weakness history

- **Parent / sub-features:** gaps for 46.06.
- **What it does:** AS-BUILT (updated 2026-12-01): the leech threshold and the duplicate guard are built. One constant, `LEECH_LAPSE_THRESHOLD`, already defined in `packages/core/src/doctor.ts` at 8, is now imported by the skills radar, weakness-v2's decomposition list and the radar summary instead of each carrying a number, so a card cannot be a leech in one list and not another. The value is the doctor's existing 8, which means the decomposition list now starts at 8 lapses rather than 5: cards with 5 to 7 lapses were not leeches by the platform's definition. `apply_decomposition` compares candidates against the target deck on type, front and back, writes only the new ones and reports `skippedDuplicateCount`. Still open: the weakness page offers no history, so a learner cannot see whether a confusion pair or topic is improving.
- **Rules and edge cases:**
  - 1. Built: a card with 6 lapses now appears in both lists, since both use the one threshold.
  - 2. Built: `/weakness` now shows a history panel with the last-checked day, the number of days on record and which way the leech count and the high-confidence misses moved. The counts themselves are still recomputed on each load (rule 3); only one row a day is stored.
  - 3. The GET reads the whole unsuspended card set to compute forecasts, which grows with the library.
  - 4. Decomposition and the leech list share no setting for the threshold.
- **Data:** proposal: one shared constant for the lapse threshold.
- **API and events:** built: `GET /api/curriculum/skills/weakness-history` returns the owner's snapshots newest first plus the trend between the two newest, and `POST {}` records today's counts, replacing an earlier row of the same day. Both call `requirePrincipal` first and take the owner from the principal; the POST schema refuses any body field.
- **UI:** no UI change implied.
- **Repo placement:** `packages/core/src/weakness.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `apps/web/src/server/handlers/curriculum/skills/route.ts`, `apps/web/app/weakness/page.tsx`; history: `packages/db/src/repos/weakness-snapshots.ts`, `apps/web/src/server/handlers/curriculum/skills/weakness-history/route.ts`, `apps/web/src/components/WeaknessHistoryPanel.tsx`.
- **Dependencies:** MTC-601 to MTC-604.
- **Acceptance:**
  - [ ] One constant defines the leech threshold for both routes (target).
  - [ ] A decomposed original with `suspended` true does not appear again in the leech list.
  - [ ] Applying the same candidates twice does not create duplicates (target).
- **Test plan:** unit test that both routes use the same threshold.
- **Sources:** `apps/web/src/server/handlers/curriculum/skills/weakness-v2/route.ts`, `apps/web/src/server/handlers/curriculum/skills/route.ts`; read.
- **Baseline:** [x] shared threshold and duplicate guard, `packages/core/src/weakness.ts` and both routes; [x] weakness history (`/weakness` history panel and trend).
- **Arabic and RTL:** both thresholds compare lapse counts, so script does not matter. A history row stores a UTC day and three counts, never a string, so nothing language-specific is kept; the panel's labels come from lane catalog `a11-weakness-history.ts` in both locales, and the day and the deltas are wrapped in `dir="ltr"` so a signed number and a date read the same inside Arabic. The summary strings are English templates around the leech preview or `card #id`.
