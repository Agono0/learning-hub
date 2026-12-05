# 33.06 Journal prompts and structured reflection

**Status:** reachable - `apps/web/app/journal/page.tsx` exists and the import graph reaches it; `apps/web/tests/routes-smoke.test.ts` imports it; not driven in a browser.

Header: code read on branch docs/product-spec-1 (head 001cacf429b46026bbbd65e1d39731d27d6fb31a). Template: `../00-entry-template.md`. Prefix JRA. Grounded in `REFLECTION_PROMPTS` and `weeklyPrompts` in `packages/core/src/journal.ts`, `manualReflection` in `apps/web/src/server/handlers/journal/ai/route.ts`, and the frameworks in `packages/core/src/journal/metacognition.ts` used by `apps/web/src/components/MetacognitiveJournalStudio.tsx`. Prompt settings, templates and reminders are owned by NTE-002 in `../13-settings-i18n/42-notes-journal-settings.md`, JRN-001 and JRN-003 in `../13-settings-i18n/76-journal-settings-depth.md`, and AMB-905 in `../08-ambient-focus/08-session-records-and-stats.md`. This file describes the prompts the code ships.

### JRA-601 The nine weekly prompts and how three are chosen

- **Parent / sub-features:** area 33. Siblings JRA-602, JRA-603, JRA-604.
- **What it does:** `REFLECTION_PROMPTS` holds nine English questions. `weeklyPrompts(weekStartDate)` returns three of them for a week, chosen from the date alone, so every device shows the same three for the same week.
- **Rules and edge cases:**
  - 1. The week index is the number of whole seven-day blocks since 1970-01-01 UTC. Prompt positions are `(index * 3 + i) mod 9` for `i` of 0, 1, 2, with a guard for negative values.
  - 2. Because three prompts are taken per week from a list of nine, the triple repeats every three weeks. Computed for Mondays: 2026-11-02 gives prompts 4, 5, 6 (positions 3, 4, 5), 2026-11-09 gives 7, 8, 9, 2026-11-16 gives 1, 2, 3, and 2026-11-23 repeats the first triple. The word "rotating" in the code comment means a cycle of three weeks.
  - 3. An unparseable date falls back to week index 0 and returns the first triple instead of failing. The tests check this (`not-a-date`).
  - 4. A start date that is not a Monday is accepted. The seven-day blocks count from 1970-01-01, a Thursday, so the triple changes on Thursdays: Wednesday 2026-11-04 returns the same triple as Monday 2026-11-02, and Thursday 2026-11-05 returns the next one.
  - 5. The prompt text is English and is stored in code, not in a message catalog. Adding, hiding or editing a prompt needs a code change today.
  - 6. All three returned prompts are distinct, which the test asserts.
- **Data:** none; the list is a constant.
- **API and events:** returned as `prompts` by `GET /api/journal/weekly`.
- **UI:** the weekly tab lists the three prompts.
- **Repo placement:** `packages/core/src/journal.ts`, `packages/core/tests/elo-xp-journal.test.ts` (suite `journal helpers`).
- **Dependencies:** JRA-301, NTE-002, AMB-905.
- **Acceptance:**
  - [ ] The same week start returns the same triple on every call.
  - [ ] A person who completes the nine-prompt list sees no repeat inside the first three weeks.
  - [ ] Prompt text comes from a catalog that supports an Arabic translation.
- **Test plan:** the existing tests cover determinism, distinctness and the bad-date fallback; add a test that week N and week N+3 return the same triple, so the cycle is a recorded behavior.
- **Sources:** `packages/core/src/journal.ts` (verified), `packages/core/tests/elo-xp-journal.test.ts` (verified); cycle length computed from the formula by hand.
- **Baseline:** `[x]` implemented: `packages/core/src/journal.ts`. `[ ]` no catalog, no custom prompts.
- **Arabic and RTL:** prompts need reviewed Arabic text, not machine translation at display time. Phrases such as "restarted this week" depend on a week that starts on Monday, which is not the default in many Arabic-language regions.

### JRA-602 Prompts are shown but have nowhere to be answered

- **Parent / sub-features:** JRA-601, PLN-251.
- **What it does:** The three prompts appear as a plain list under the weekly totals. A person reads them and has no field tied to them.
- **Rules and edge cases:**
  - 1. The list is rendered from the `prompts` array with the index as the key, which is safe only because the list is never reordered.
  - 2. No answer is stored. The only writable fields are the daily mood and three text areas, none of which carry a prompt id.
  - 3. A person who wants to answer a prompt types into small wins, where the answer mixes with everything else written that day.
  - 4. Prompts do not change with the entry. A week with ten entries and a week with none show the same prompts.
  - 5. Whether a prompt was seen, skipped or answered is not recorded, so a later feature cannot know which of the nine a person has already worked through.
  - 6. PLN-251 plans a reflections table with prompt answers per week; nothing in the shipped schema supports it.
- **Data:** none today; PLN-251 proposes `reflections` (`new`).
- **API and events:** none for answers.
- **UI:** the prompt list in the weekly tab, with no input.
- **Repo placement:** `apps/web/app/journal/page.tsx`, `packages/db/src/schema.ts`.
- **Dependencies:** JRA-601, PLN-251.
- **Acceptance:**
  - [ ] Each prompt has a text area, and an answer is stored with the week and the prompt.
  - [ ] A skipped prompt leaves no row.
  - [ ] The answers are readable only by their author, like the entry fields.
- **Test plan:** repo test for saving and reading an answer by week; a UI test that skipping stores nothing.
- **Sources:** `apps/web/app/journal/page.tsx` (verified), `packages/db/src/schema.ts` (verified, no prompt-answer table), `../19-study-planning/16-session-review-and-journal.md` (verified).
- **Baseline:** `[ ]` not built: `apps/web/app/journal/page.tsx` shows the list only.
- **Arabic and RTL:** the answer boxes need per-paragraph direction. The list itself mirrors with the page.

### JRA-603 The offline reflection that stands in for the AI coach

- **Parent / sub-features:** JRA-601, JRA-502.
- **What it does:** With the AI provider set to none, the reflection button builds a short text from the stored entries and saves it as the day's insight. The button reads "Weekly reflection (offline)" and the result carries the prefix "[manual reflection]".
- **Rules and edge cases:**
  - 1. The text has a heading line, a count of entries in the window with the mood average if any, one line quoting the first small win found or asking for one, one line about patterns, and one line asking for a tiny next action.
  - 2. The quoted small win is the first non-empty one in date order, trimmed. Entries are sorted ascending by `listJournalEntriesSince`, so it is the oldest win in the window, not the latest.
  - 3. A small win from a Gibbs reflection saved into the field (JRA-604) is quoted as a block of markdown in the middle of a sentence.
  - 4. The window starts seven days before the request and has no end, so it holds up to eight dates, plus any future-dated entry.
  - 5. With no entries in the window the route returns `ok: false` and "Nothing to reflect on yet" and stores nothing.
  - 6. Each click overwrites the stored insight for that date, and a day with no entry gets an insight-only row (JRA-104).
  - 7. The text says it is manual and that no AI was involved, which keeps a template from posing as analysis.
- **Data:** `journal_entries.ai_insight`.
- **API and events:** `POST /api/journal/ai` returns `{ ok, mode: 'manual', insight, date }`.
- **UI:** the button and result box in the daily view.
- **Repo placement:** `apps/web/src/server/handlers/journal/ai/route.ts` (`manualReflection`), `packages/db/src/repos/journal.ts` (`setJournalAiInsight`).
- **Dependencies:** JRA-104, JRA-403, JRA-601.
- **Acceptance:**
  - [ ] With provider none, the response has mode manual and no network call is made.
  - [ ] The quoted win is the latest one, or the spec states that it is the earliest.
  - [ ] A click on an empty window stores nothing.
- **Test plan:** `apps/web/tests/routes-smoke.test.ts` covers the upsert onto an unjournaled date; add a handler test for the manual text with two entries.
- **Sources:** `apps/web/src/server/handlers/journal/ai/route.ts` (verified), `apps/web/app/journal/page.tsx` (verified), `apps/web/tests/routes-smoke.test.ts` (verified).
- **Baseline:** `[x]` implemented: `apps/web/src/server/handlers/journal/ai/route.ts`.
- **Arabic and RTL:** the text is built from English fragments in the route. A quoted Arabic win inside an English sentence needs direction isolation so punctuation does not jump to the wrong side.

### JRA-604 The metacognitive studio: three frameworks and how they save

- **Parent / sub-features:** JRA-101, JRA-603.
- **What it does:** The default tab of the journal page, "Metacognitive Studio", offers a six-step Gibbs reflection, a five-step friction audit and a calibration check (predicted score against actual score), and can turn one takeaway into a flashcard.
- **Rules and edge cases:**
  - 1. Saving formats the active framework as markdown (`formatGibbsMarkdown`, `formatFrictionMarkdown`, or an inline calibration block) and appends it to the day's small wins after a blank line, then posts the whole entry.
  - 2. Blank steps are written as "N/A", so an untouched form saved produces a markdown block full of "N/A" and still counts as a valid small win.
  - 3. Each save appends again. Saving the same form twice stores two copies in the small wins.
  - 4. The core type `MetacognitiveFramework` also lists `exam_retro` with an `ExamRetroSteps` shape, but the studio has no tab for it.
  - 5. Calibration clamps and rounds both scores to 0 to 100, calls a gap over 5 points overconfident or underconfident, and defaults to 85 predicted and 70 actual in the form.
  - 6. The flashcard goes to the first deck returned by the decks route, or deck 1 when there is none, with basic type and the tag `metacognition`. A person is not asked which deck.
  - 7. The save handler has no catch, so a failed request shows no message.
- **Data:** the markdown lives inside `journal_entries.small_wins`; the card is a normal card.
- **API and events:** `POST /api/journal`, `POST /api/cards`.
- **UI:** the studio tabs, step fields, calibration inputs and the two buttons.
- **Repo placement:** `packages/core/src/journal/metacognition.ts`, `apps/web/src/components/MetacognitiveJournalStudio.tsx`, `apps/web/app/journal/page.tsx`, `apps/web/tests/metacognitive-journal-studio-integration.test.ts`.
- **Dependencies:** JRA-101, JRA-603.
- **Acceptance:**
  - [ ] An empty form cannot be saved.
  - [ ] Saving twice does not duplicate the block.
  - [ ] The card goes to a deck the person picked.
  - [ ] The exam retrospective is available or removed from the type.
- **Test plan:** the existing integration test covers formatting and the API round trip; add a UI test for an empty save and a double save.
- **Sources:** `packages/core/src/journal/metacognition.ts` (verified), `apps/web/src/components/MetacognitiveJournalStudio.tsx` (verified), `apps/web/app/journal/page.tsx` (verified), `apps/web/tests/metacognitive-journal-studio-integration.test.ts` (verified).
- **Baseline:** `[~]` two frameworks and calibration ship; `exam_retro` has a type but no UI: `apps/web/src/components/MetacognitiveJournalStudio.tsx`.
- **Arabic and RTL:** the markdown headings and the "N/A" filler are English constants, so an Arabic entry mixes languages in one block. The step fields need per-paragraph direction.
