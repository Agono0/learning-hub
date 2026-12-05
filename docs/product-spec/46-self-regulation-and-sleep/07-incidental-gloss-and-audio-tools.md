# 46.07 Incidental glossing and audio tools for agents

**Status:** reachable - `apps/web/app/reading/page.tsx` exists and the import graph reaches it; `apps/web/tests/reading-gloss.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`, code read at `main` 63249898. Template: `../00-entry-template.md`. This file owns two small surfaces that 46.03 and 46.04 reference but do not describe: the reader's incidental gloss list and the command line and MCP entry points for the audio queues. Reading exposure itself is in 18; the cue queue is MTC-301.

### MTC-701 Incidental gloss list in the reader

- **Parent / sub-features:** extends 46.04 vocabulary; reading page in 18.
- **What it does:** While a learner reads a fragment, the reader lists words from the text that match the front of one of their cards, with the card's back as a short gloss. `extractIncidentalGlossTokens(text, map)` splits the text into word and separator tokens and marks a token as a gloss target when its lower-cased form is a key of the vocabulary map. The page builds the map from the first 200 cards and shows each matched word once.
- **Rules and edge cases:**
  - 1. The map is built in `apps/web/app/reading/page.tsx` from `GET /api/cards?limit=200`: key is the card front trimmed and lower-cased, value is card id and the back text. A card needs a front longer than 2 characters and a non-empty back.
  - 2. Only the first 200 cards returned are considered, so a larger vocabulary is partly invisible to the gloss list and the cut is not shown to the learner.
  - 3. The splitter keeps separators as their own tokens: whitespace runs and the characters . , ! ? ; : ( ) [ ] { } and the double quote. Apostrophes, hyphens and slashes are not separators. The Arabic comma, the Arabic question mark, the Arabic semicolon and guillemets are separators too (`GLOSS_SEPARATOR_PATTERN`), so a word followed by one of them is still its own token.
  - 4. Because tokens are single words, a card whose front has two or more words (for example a phrase) never matches.
  - 5. Matching folds both sides through `normalizeForSearch` in `packages/core/src/i18n/normalize.ts`: lower case, Arabic harakat and tatweel stripped, alef variants folded to alef, teh marbuta to heh, alef maqsura to yeh, and Latin accents dropped. A vocalised word in the text therefore matches an unvocalised card front, and the same function normalizes the map key, so the two sides cannot disagree.
  - 6. The page keeps the first occurrence of each normalized word (`unique` map) and drops later ones. A token has `isKnown` false only when a card matched; every other token is `isKnown` true, which includes words the learner does not know.
  - 7. The name `isKnown` therefore means not a target word, not learner knowledge; the page filters on `!isKnown && definition`.
- **Data:** no storage. Reads the cards list; the gloss list is a `useMemo` over the fragment text and the cards.
- **API and events:** `GET /api/cards?limit=200` (query key `vocab-cards`). No write; promoting a word to a card uses the separate exposure route in 18.
- **UI:** a list of word and gloss pairs next to the reading fragment on `/reading`.
- **Repo placement:** `packages/core/src/circadian/index.ts` (`buildIncidentalGlossMap`, `extractIncidentalGlossTokens`, `normalizeGlossWord`, `GlossToken`); `apps/web/src/lib/reading-gloss.ts` (card shape and list building); `apps/web/app/reading/page.tsx` (panel).
- **Dependencies:** 18 for the reading page and exposure ledger; 08 for cards.
- **Acceptance:**
  - [ ] With a card front `ephemeral` and back `short-lived`, the text `An ephemeral joy.` lists ephemeral once.
  - [ ] A card with front `carry on` is never listed even when the text contains the phrase.
  - [ ] A card with front `ab` (2 characters) is never added to the map.
  - [x] The word `كتاب` in the text matches a card front `كتاب`, and `كِتاب` matches it too once folded.
  - [x] `résumé` as a card front is listed for the word `resume` in the text.
  - [x] A card list longer than the limit sets `truncated`, and the panel states how many cards it covered.
- **Test plan:** unit test of the tokenizer with each separator and with Arabic punctuation; page test that seeds 201 cards and asserts the 201st is absent.
- **Sources:** `packages/core/src/circadian/index.ts`, `apps/web/app/reading/page.tsx`; read.
- **Baseline:** [~] `packages/core/src/circadian/index.ts` and `apps/web/app/reading/page.tsx` implement single-word glossing; no phrases, no folding, no cap notice.
- **Arabic and RTL:** The Arabic punctuation marks split tokens, so a word followed by the Arabic comma is its own token and matches its card front.

### MTC-702 audio_schedule MCP tool

- **Parent / sub-features:** child of 46.07; consumer of MTC-301 and MTC-401.
- **What it does:** The MCP server exposes one read-and-mint tool for the audio queues. `audio_schedule` returns either the due-card commute queue or the sleep TMR replay queue, and can mint TMR cues from recent reviews. It talks to the database directly, not through the HTTP routes.
- **Rules and edge cases:**
  - 1. Arguments: `kind` (commute or tmr, default commute), `action` (get or mint, only used by tmr), `deckId` (positive integer, commute only), `limit` (positive integer up to 100) and `sinceHours` (positive number up to 72).
  - 2. Commute kind calls `getDueCardsForAudio(limit ?? 20, deckId)` and returns `{ ok, kind, count, queue }` where each item has id, deck name, spoken front, back, stability in days rounded to one decimal and `recallPauseMs` from `calculateAudioRecallPauseMs`, the same pause the HTTP cue feed in MTC-401 sends.
  - 3. TMR kind with `action` mint calls `mintTmrCuesForRecentReviews(since, limit ?? 40)` with `since` from `sinceHours` (default 24), then always reads `getTmrCuesForSleepReplay(limit ?? 40)`. The response has `minted`, `count` and per-cue card id, earcon signature, awake and sleep counters and last sleep cue time.
  - 4. The tool cap of 100 is lower than the repo clamp of 200 and the HTTP route cap of 200, so an agent cannot ask for more than 100.
  - 5. An unknown `kind` fails validation. There is no action to record sleep playback, so an agent can mint and inspect cues but not log playback.
  - 6. Minting writes to `tmr_cues` and is the only write the tool performs.
  - 7. `deckId` narrows the commute queue to one deck. The tmr kind ignores it, because cues are minted per card, not per deck.
- **Data:** reads `cards`, `decks`, `tmr_cues`; writes `tmr_cues` on mint.
- **API and events:** MCP tool name `audio_schedule`; no HTTP call and no event.
- **UI:** none.
- **Repo placement:** `apps/mcp/src/tools/telemetry-audio.ts`; registered in the MCP tool list as `telemetryAudioTools`.
- **Dependencies:** MTC-301, MTC-401; the MCP tool kit in 25/06.
- **Acceptance:**
  - [ ] `audio_schedule` with no arguments returns up to 20 commute cards.
  - [ ] With kind tmr and action mint it returns `minted` as the number of cues written and the replay list.
  - [ ] A `limit` of 150 is rejected.
  - [ ] The tool never writes `timesCuedSleep`.
- **Test plan:** tool test with a seeded database for each kind, the limit cap and the mint count.
- **Sources:** `apps/mcp/src/tools/telemetry-audio.ts`, `packages/db/src/repos/circadian.ts`; read.
- **Baseline:** [x] `apps/mcp/src/tools/telemetry-audio.ts`: pause and deck filter present. Still open: no playback logging, so an agent can mint and inspect cues but not record that a cue played.
- **Arabic and RTL:** card text is returned as stored, so Arabic fronts come back unchanged in JSON.

### MTC-703 CLI audio schedule command

- **Parent / sub-features:** child of 46.07.
- **What it does:** `learning-hub audio schedule` prints the same two queues in the terminal. Flags: `--kind commute|tmr` (default commute), `--limit`, `--deck` (commute only), and for tmr `--action get|mint` and `--since-hours`. It writes through the same repo function as the MCP tool.
- **Rules and edge cases:**
  - 1. Default limit is 20 for commute and 40 for tmr; `--since-hours` defaults to 24 and is read by `numFlag`.
  - 2. Mint prints how many cues were minted or refreshed from reviews in the last N hours, then lists the replay queue.
  - 3. Only the first 15 items are printed even if more were fetched.
  - 4. An empty commute queue prints that the learner is caught up; an empty cue list prints how to mint with `--action mint`.
  - 5. An unknown subcommand prints usage to stderr and sets a non-zero exit code.
  - 6. Commute lines show id, optional deck name in brackets and the first 50 characters of the spoken front followed by three dots, even when the text is shorter.
  - 7. Output is plain text; scripts that need JSON must use MTC-702.
- **Data:** same as MTC-702.
- **API and events:** CLI command `audio` with subcommands `schedule` and `tmr-plan`; no HTTP call.
- **UI:** terminal text.
- **Repo placement:** `apps/cli/src/commands/telemetry-audio.ts` (`audioCommand`, `audioCommands`).
- **Dependencies:** MTC-301, MTC-401.
- **Acceptance:**
  - [ ] `audio schedule --kind tmr --action mint --since-hours 48` mints cues for the last 48 hours.
  - [ ] `audio schedule` with no due cards prints the caught-up line.
  - [ ] `audio bogus` exits non-zero.
- **Test plan:** command test capturing stdout and exit code for each branch.
- **Sources:** `apps/cli/src/commands/telemetry-audio.ts`; read.
- **Baseline:** [x] `apps/cli/src/commands/telemetry-audio.ts`.
- **Arabic and RTL:** terminal output of Arabic text depends on the terminal's bidi support; the command does no shaping.

### MTC-704 CLI tonight plan: audio tmr-plan

- **Parent / sub-features:** child of 46.07; uses MTC-305.
- **What it does:** `learning-hub audio tmr-plan` builds tonight's TMR plan from real card state and prints the schedule. Flags `--bedtime` (default 23:00), `--wake` (07:00), `--chronotype` (0), `--debt` (0), `--dba` (35) and `--limit` (12). It parses them with `sleepProfileSchema`, so out-of-range values fail the schema.
- **Rules and edge cases:**
  - 1. Candidates come from `listCardsByStability({ limit: 300 })`, keeping unsuspended cards with `state >= 2` (review state) and `stability > 0`, ranked by `fragilityScore`, then cut to `--limit`.
  - 2. The plan uses the default options of `buildTonightPlan` (10 cues per block, 28 s spacing, 4 replays per card); the web POST handler passes the same values explicitly.
  - 3. The web handler's `selectVulnerableCandidates` reads the same projection as `listCardsByStability` (unsuspended cards, ascending stability, limit 300) and applies the same in-memory filter (`state >= 2`, `stability > 0`), so both surfaces rank the same candidates and cannot disagree about tonight's cards.
  - 4. Output shows the cycle count, SWS share, an acoustic line, and if the profile level exceeds the 42 dBA ceiling the safety note instead of the reassurance line.
  - 5. With no review-state cards it prints that no cues exist and stops; at most 15 cues are printed, with a count of cards that did not fit the slow-wave windows.
  - 6. The closing line states that TMR is an evidence-inspired bonus and not a substitute for review.
- **Data:** reads `cards` only; nothing is stored and no cue rows are minted.
- **API and events:** CLI `audio tmr-plan`; the MCP tool `sleep_consolidation_plan` in `apps/mcp/src/tools/cognitive.ts` uses the same candidate fetch (stated in the CLI comment).
- **UI:** terminal text.
- **Repo placement:** `apps/cli/src/commands/telemetry-audio.ts` (`tmrPlanCommand`), `apps/web/src/server/handlers/cognitive/tmr/route.ts`, `packages/core/src/tmr/sleep-architecture.ts`.
- **Dependencies:** MTC-305.
- **Acceptance:**
  - [ ] `audio tmr-plan --dba 50` fails the schema; the command never plans above the schema range.
  - [ ] With zero review-state cards it prints the no-cues line.
  - [ ] `--limit 5` yields at most 5 candidate cards.
  - [ ] The command writes no `tmr_cues` row.
- **Test plan:** command test with a seeded deck, with an empty deck and with an out-of-range level.
- **Sources:** `apps/cli/src/commands/telemetry-audio.ts`, `apps/web/src/server/handlers/cognitive/tmr/route.ts`, `packages/core/src/tmr/sleep-architecture.ts`; read.
- **Baseline:** [x] `apps/cli/src/commands/telemetry-audio.ts`: candidate selection matches the web handler, and `--deck` exists on the commute queue.
- **Arabic and RTL:** no direction-specific behavior; times print as HH:MM.
