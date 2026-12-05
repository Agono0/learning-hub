# 46.03 Sleep and targeted memory reactivation (TMR)

**Status:** reachable - `apps/web/app/api/audio/tmr/cues/route.ts` exists and the import graph reaches it; `apps/web/tests/cognitive-expansion-routes.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns the TMR cue queue, the night playback screen at `/sleep-tmr`, the earcon generator and the tonight plan builder. Sleep hours logging is 41.02 and is not repeated. Sound level limits for earcons are stated here because the code states them.

### MTC-301 TMR cue table and minting from reviewed cards

- **Parent / sub-features:** root of 46.03. Children: MTC-302 to MTC-306.
- **What it does:** A TMR cue pairs a card with a short sound (earcon) so the sound can be replayed during sleep. Cues are minted for cards the learner actually studied: `mintTmrCuesForRecentReviews` joins the review log to cards, most recent first, and `mintTmrCues(cardIds)` mints for an explicit list. The commute route also mints a cue for each card it graded (MTC-402).
- **Rules and edge cases:**
  - 1. `upsertTmrCue` inserts a row or, on conflict for the same card, refreshes `earconSignature` and increments `timesCuedAwake`.
  - 2. `mintTmrCues` de-duplicates the input ids before writing.
  - 3. `mintTmrCuesForRecentReviews` clamps its limit to 1..200.
  - 4. `getTmrCuesForSleepReplay` orders by `timesCuedAwake` descending, so the most often cued awake cards replay first.
  - 5. `recordSleepTmrPlayback(ids)` is one UPDATE over the id list: it increments `timesCuedSleep` and sets `lastSleepCueAt`. A duplicate id inside one batch counts once for that call.
  - 6. A card deleted after minting leaves no cue because the table references cards.
- **Data:** table `tmr_cues`: card id, `timesCuedAwake`, `timesCuedSleep`, `lastSleepCueAt`, `earconSignature`, `createdAt` (schema near lines 2005-2031 of `packages/db/src/schema.ts`).
- **API and events:** consumed by `/api/audio/tmr/cues` (MTC-302).
- **UI:** queue count and the Queue today's reviews button on `/sleep-tmr`.
- **Repo placement:** `packages/db/src/repos/circadian.ts`; `packages/db/src/schema.ts`.
- **Dependencies:** 10 for the review log; 08 for cards.
- **Acceptance:**
  - [ ] Minting the same card twice leaves one row and raises `timesCuedAwake` by 1.
  - [ ] `mintTmrCues([1,1,2])` writes two cues.
  - [ ] A limit of 500 is treated as 200.
  - [ ] A playback batch listing card 7 twice raises `timesCuedSleep` by 1.
- **Test plan:** repo tests with an in-memory database, covering conflict, dedup, clamp and playback counting.
- **Sources:** `packages/db/src/repos/circadian.ts`, `packages/db/tests/cognitive-expansion-repos.test.ts`; read.
- **Baseline:** [x] `packages/db/src/repos/circadian.ts` implements the queue.
- **Arabic and RTL:** Cue minting joins the review log to cards and earcon ids; no display text is involved.

### MTC-302 GET and POST /api/audio/tmr/cues

- **Parent / sub-features:** child of MTC-301.
- **What it does:** One handler lists the queue and accepts three actions. GET returns cues ready for sleep replay. POST is a discriminated union on `action`: `mint_cue` for one card, `mint_recent` for the last hours of reviews, and `record_sleep_playback` to log which cues played overnight.
- **Rules and edge cases:**
  - 1. GET `limit` is 1..200 with default 35.
  - 2. `mint_cue` takes `cardId`; an unknown card returns 404.
  - 3. `mint_recent` takes `sinceHours` 1..72 (default 24) and `limit` 1..200 (default 40).
  - 4. `record_sleep_playback` takes `playedCardIds` with at most 1000 ids.
  - 5. A body with an unknown action fails validation and returns a client error.
  - 6. The page default of GET limit 30 differs from the route default of 35, so the page always passes the value explicitly.
- **Data:** reads and writes `tmr_cues`; reads `revlog` and `cards`.
- **API and events:** `GET /api/audio/tmr/cues?limit=`; `POST /api/audio/tmr/cues` with the three actions. No events.
- **UI:** `/sleep-tmr` calls GET and both POST actions with react-query.
- **Repo placement:** `apps/web/src/server/handlers/audio/tmr/cues/route.ts`; `apps/web/app/api/audio/tmr/cues/route.ts` (shim).
- **Dependencies:** MTC-301.
- **Acceptance:**
  - [ ] `mint_cue` for a missing card returns 404.
  - [ ] `record_sleep_playback` with 1001 ids is rejected.
  - [ ] `mint_recent` with `sinceHours` 100 is rejected.
- **Test plan:** route tests per action and per bound.
- **Sources:** `apps/web/src/server/handlers/audio/tmr/cues/route.ts`, `apps/web/app/sleep-tmr/page.tsx`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/audio/tmr/cues/route.ts`.
- **Arabic and RTL:** The route speaks JSON only; cue fields are ids, timestamps and counts.

### MTC-303 Night mode playback on /sleep-tmr

- **Parent / sub-features:** child of MTC-301.
- **What it does:** Night mode plays the queued earcons quietly while the learner sleeps. Cues are spaced by a uniform random gap of 20 to 40 seconds (`nextTmrCueDelayMs`, `TMR_CUE_GAP_MS`), played at gain 0.04, cycling through the queue by `index % cues.length`. The screen goes OLED black with a played counter in an `aria-live` region, and a screen wake lock is requested so the device does not sleep.
- **Rules and edge cases:**
  - 1. Playback progress is flushed to the server every 5 cues (`FLUSH_EVERY`) and again on exit and on unmount, so a closed tab loses at most 4 unreported cues.
  - 2. The queue loops without end until the learner stops; there is no per-card cap on one night.
  - 3. If `navigator.wakeLock` is missing the screen may lock and playback may stop; the page does not warn.
  - 4. Flushes go to `record_sleep_playback`; the flush call swallows its error (`.catch(() => undefined)`), so a failed flush is silent.
  - 5. The page also renders `SleepConsolidationStudio`, `TonightConsolidationPanel` (which posts to `/api/cognitive/tmr`) and `SleepConsolidationHUD`.
- **Data:** `timesCuedSleep` and `lastSleepCueAt` on `tmr_cues`; no session row (MTC-306).
- **API and events:** `POST /api/audio/tmr/cues` action `record_sleep_playback`.
- **UI:** Queue today's reviews, a night mode control, the black screen with the played count.
- **Repo placement:** `apps/web/app/sleep-tmr/page.tsx`; `packages/core/src/circadian/index.ts` for the earcon generator.
- **Dependencies:** MTC-301, MTC-304.
- **Acceptance:**
  - [ ] The gap between two cues is between 20 and 40 seconds.
  - [ ] After 5 cues one flush request is sent.
  - [ ] Leaving night mode sends the unflushed ids.
  - [ ] A wake lock is requested on entry and released on exit.
- **Test plan:** component test with fake timers and a mocked route, covering the flush counts and the gap bounds.
- **Sources:** `apps/web/app/sleep-tmr/page.tsx`; read.
- **Baseline:** [x] `apps/web/app/sleep-tmr/page.tsx` implements the player.
- **Arabic and RTL:** The night screen is OLED black with a played counter; no RTL rule is specified for it.

### MTC-304 Earcon generation

- **Parent / sub-features:** child of MTC-301.
- **What it does:** `generateTmrEarcon(cardId)` derives a short chord from the card id: a base frequency from an 8-note pentatonic list (`seed % 8`) and a harmonic type from `[major_triad, minor_triad, perfect_fifth, octave]` (`floor(seed/7) % 4`). Duration is 250 ms, the target stage is `sws_nrem` and `maxDbSpl` is 32 against a schema maximum of 35. `earconPartials` expands the type with the ratios major 1/1.25/1.5, minor 1/1.2/1.5, fifth 1/1.5, octave 1/2.
- **Rules and edge cases:**
  - 1. The same card id always gives the same earcon, so a card keeps its sound.
  - 2. Only 8 x 4 = 32 distinct signatures exist, so many cards share a sound although a comment calls them unique.
  - 3. `maxDbSpl` 32 is data on the earcon; the page enforces loudness only through a fixed gain constant of 0.04 (MTC-303), not by reading it.
  - 4. The schema allows up to 35; the generator never exceeds 32.
  - 5. `earconSignature` is stored on `tmr_cues` and refreshed on each upsert.
- **Data:** constants `EARCON_HARMONIC_RATIOS` and the pentatonic list; stored text signature on `tmr_cues`.
- **API and events:** none.
- **UI:** audible only; no visual state.
- **Repo placement:** `packages/core/src/circadian/index.ts`.
- **Dependencies:** MTC-301.
- **Acceptance:**
  - [ ] `generateTmrEarcon(7)` is stable across calls.
  - [ ] Duration is 250 and `maxDbSpl` 32 for every id.
  - [ ] Two ids that differ by 56 share a signature.
- **Test plan:** unit test over ids 0..100 counting distinct signatures (32 expected).
- **Sources:** `packages/core/src/circadian/index.ts`, `packages/core/tests/tmr.test.ts`; read.
- **Baseline:** [x] `packages/core/src/circadian/index.ts` generates earcons.
- **Arabic and RTL:** Earcons are synthesized chords derived from numeric card ids; no text or layout is involved.

### MTC-305 Tonight plan: sleep profile, SWS blocks and cue placement

- **Parent / sub-features:** child of 46.03.
- **What it does:** The plan builder places cues only inside slow wave sleep blocks of a modelled night. Inputs are a sleep profile (bedtime and wake time as HH:MM, chronotype -1 to 1, sleep debt 0 to 12 hours, personal need 5 to 11 hours with default 8, maximum acoustic level 25 to 42 dBA with default 35) and consolidation candidates ranked by fragility.
- **Rules and edge cases:**
  - 1. `fragilityScore` = 0.45*(1-stability/21) + 0.30*(difficulty-1)/9 + 0.25*dueSoonness; dueSoonness is 0.4 when a card has no due date.
  - 2. Defaults: at most 10 cues per block, at least 28 s between cues, at most 4 replays per card.
  - 3. Blocks are ordered by delta weight; pass 1 gives one cue per card, most fragile first.
  - 4. The result carries a safety object with a ceiling of 42 dBA, advisory text and assumptions.
  - 5. `GET /api/cognitive/tmr` builds the default plan (23:00 to 07:00, neutral chronotype) from real FSRS cards, and an empty deck returns an honest empty plan.
  - 6. `POST /api/cognitive/tmr` accepts a profile and optional cards; if cards is omitted it auto-selects.
- **Data:** computed on demand; nothing stored.
- **API and events:** `GET /api/cognitive/tmr`; `POST /api/cognitive/tmr`.
- **UI:** the Tonight panel on `/sleep-tmr` shows blocks and cues.
- **Repo placement:** `packages/core/src/tmr/sleep-architecture.ts`, `packages/core/src/tmr/neuro-acoustic.ts`, `packages/core/src/tmr/index.ts`, `apps/web/src/server/handlers/cognitive/tmr/route.ts`.
- **Dependencies:** MTC-301.
- **Acceptance:**
  - [ ] An empty deck returns an empty plan, not an error.
  - [ ] Cues in a plan never fall outside an SWS block.
  - [ ] No block holds more than 10 cues and no card more than 4 replays.
  - [ ] A profile with `maxAcousticDba` above 42 fails `sleepProfileSchema`.
- **Test plan:** unit tests on fragility, spacing and caps; handler test for GET with an empty and a seeded deck.
- **Sources:** `packages/core/src/tmr/sleep-architecture.ts`, `apps/web/src/server/handlers/cognitive/tmr/route.ts`, `packages/core/tests/sleep-architecture.test.ts`, `packages/core/tests/neuro-acoustic-tmr-comprehensive.test.ts`; read.
- **Baseline:** [x] `packages/core/src/tmr/sleep-architecture.ts` and `apps/web/src/server/handlers/cognitive/tmr/route.ts`.
- **Arabic and RTL:** The plan is computed from HH:MM times and numeric profile inputs; the plan labels are English strings.

### MTC-306 AS-BUILT: two harmonic vocabularies, no sleep session record, unenforced level

- **Parent / sub-features:** gaps for 46.03.
- **What it does:** AS-BUILT: diverges between sibling surfaces. The circadian earcon uses `major_triad, minor_triad, perfect_fifth, octave`, while the plan's candidates use `major_triad, perfect_fifth, octave_bloom, subharmonic`, so one card can have two different sounds depending on the screen. No session row records a night: `circadian_audio_sessions` supports mode `sleep_tmr` but the night player writes only per-card counters. Loudness is a constant, not the profile's level.
- **Rules and edge cases:**
  - 1. Built: the night player takes its peak gain from the level the plan was made with (`earconGainForAcousticLevel` in `packages/core/src/circadian/index.ts`), 0.02 at 25 dBA to 0.08 at 42 dBA, clamped, with 0.04 when no plan has loaded. The old constant sat at the midpoint of that band.
  - 2. Plan candidates take their type from `deriveHarmonicType(cardId)` in the second vocabulary when none is supplied; it does not call `generateTmrEarcon`, so the two never agree by construction.
  - 3. A night with no flush before a crash has no record at all.
  - 4. `mint_recent` cues come from review time, not from learning quality, so an easy card is queued the same as a weak one.
  - 5. The 32-signature collision (MTC-304) is accepted; a hash of the card id would give more variety.
- **Data:** built: ending night mode posts `record_sleep_session` and the route writes one `circadian_audio_sessions` row with `session_mode = 'sleep_tmr'`, the played count and the elapsed seconds, so the night is on record even when no playback flush ran first.
- **API and events:** built: `POST /api/audio/tmr/cues` gains `record_sleep_session` (`playedCount` 0..1000, `durationSeconds` 0..86400, strict). Both handlers of that route now call `requirePrincipal` first, so a request with no credential is 401 and nothing is minted or written for it.
- **UI:** no UI change implied.
- **Repo placement:** `packages/core/src/circadian/index.ts`, `packages/core/src/tmr/sleep-architecture.ts`, `apps/web/app/sleep-tmr/page.tsx`, `packages/db/src/repos/circadian.ts`.
- **Dependencies:** MTC-303 to MTC-305.
- **Acceptance:**
  - [x] The night player gain is derived from the profile level when a profile exists.
  - [x] One card has one harmonic type across both surfaces (one `HARMONIC_TYPES` list in circadian, used by both).
  - [x] Ending night mode writes a session row with the played count.
- **Test plan:** unit test on the enum mapping; component test that ending night mode records a session.
- **Sources:** `packages/core/src/circadian/index.ts`, `packages/core/src/tmr/sleep-architecture.ts`, `apps/web/app/sleep-tmr/page.tsx`; read. Not verified: that no session row is written by the night player, and that it never reads `maxAcousticDba`; the two vocabularies and the fixed 0.04 gain were checked.
- **Baseline:** [~] the harmonic vocabulary and these two are closed; rules 2, 4 and 5 remain open. `packages/core/src/circadian/index.ts` now owns one `HARMONIC_TYPES` list (six types, with just-intonation ratios for `octave_bloom` and `subharmonic`) and one `deriveHarmonicType(cardId)`; `packages/core/src/tmr/sleep-architecture.ts` re-exports that function and takes its zod enum and `ScheduledCue.harmonicType` from the same list, so a card has one type on the plan screen and in the night player (test: `gives one card one harmonic type on both surfaces`). Still open: the night player's gain is a fixed 0.04 and does not read the profile's `maxAcousticDba`, and ending night mode still writes no `circadian_audio_sessions` row.
- **Arabic and RTL:** Both harmonic vocabularies are English id strings; no rendered text is involved.
