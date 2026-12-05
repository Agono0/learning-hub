# 18.68 Highlight resurfacing and suggestions

**Status:** reachable - `packages/core/src/ai.ts` exists and the import graph reaches it; `packages/core/tests/ai-registry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the daily highlight queue, keep and discard, suggestion by rules and cloze prompts, grounded in `packages/core/src/reading.ts` and `packages/core/tests/reading.test.ts` (read). Core reading is 18.4.

### HLX-001 Daily highlight queue and its weights

- **Parent / sub-features:** HLX-000 highlight resurfacing. Children HLX-002 to HLX-004.
- **What it does:** The daily queue picks the highlights most worth seeing again, using a weight that the interface can explain in plain words.
- **Rules and edge cases:**
  1. Verified formula in `resurfaceHighlights` (`packages/core/src/reading.ts`): weight = clamp(strength x exp(-days x ln2 / 14) x triageFactor + bonus, 0, 1), half life 14 days, triage factor 1.25 for kept (triaged 1) and 1 for new (0); discarded (2) are excluded.
  2. Verified: a highlight never reviewed has decay fixed at 0.5 and a bonus of 0.5, so strength 0.4 gives weight 0.7 and strength 0 gives 0.5; these sit at the top of the queue.
  3. Worked values (computed): strength 0.8, 14 days, new gives 0.4; same kept gives 0.5; strength 0.8, 0 days gives 0.8; strength 0.5, 28 days, kept gives 0.1562; strength 0.6, 7 days, new gives 0.4243; strength 0.9, 30 days, kept gives 0.2547.
  4. Verified: sort is by weight descending then `id` ascending, then the first `limit` items (default 10).
  5. Rule: the queue is built once per day on first open and fixed for that day, so reviewing does not reorder what is left.
  6. Rule: the screen can explain a row in one sentence such as 'Shown because you have not seen it for 28 days' derived from `lastReviewedAt`; it never shows the weight number.
  7. Rule: an empty queue says 'Nothing to revisit today' and offers to open the library.
- **Data:** Existing `HighlightRow {id, sourceId, text, strength 0..1, lastReviewedAt?, triaged 0|1|2}` (verified).
- **API and events:** Function `resurfaceHighlights(rows, today, limit)` (exists); endpoint reads rows server side.
- **UI:** A list of up to 10 highlights with source title, one explanation sentence and Keep and Discard buttons.
- **Repo placement:** packages/core/src/reading.ts (exists), apps/web reading queue (new wiring)
- **Dependencies:** RSM-001
- **Acceptance:**
  - [ ] With the six worked inputs the weights equal the listed values to 4 decimals.
  - [ ] A discarded highlight never appears.
  - [ ] Two highlights with equal weight order by id.
  - [ ] The queue shows at most 10 items.
  - [ ] The explanation sentence uses the real number of days.
- **Test plan:** Existing tests ('excludes discarded', 'prioritizes unreviewed', 'applies 1.25x triage boost', read). New: `weight_0_8_14d_new_is_0_4`, `weight_0_8_14d_kept_is_0_5`, `weight_never_reviewed_0_4_is_0_7`, `weight_strength_0_never_is_0_5`, `tie_orders_by_id`, `limit_10_respected`, `explanation_days_text`.
- **Sources:** `packages/core/src/reading.ts` and `packages/core/tests/reading.test.ts` (read).
- **Baseline:** `[x]` queue logic and tests exist (`packages/core/src/reading.ts`, verified). Daily fixing of the queue, explanation sentences and the screen are `[ ]`.
- **Arabic and RTL:** Explanations exist in Arabic; the list mirrors in RTL.

### HLX-002 Keep, discard and passive seen

- **Parent / sub-features:** HLX-001.
- **What it does:** Each decision changes strength by a known amount, so the user can predict what keep and discard do.
- **Rules and edge cases:**
  1. Verified in `triageUpdate`: keep gives triaged 1, strength min(1, strength + 0.15), reviewed now; discard gives triaged 2, strength max(0, strength x 0.25), reviewed now.
  2. Verified in `resurfaceSeen`: seeing a highlight without a decision gives strength min(1, strength + 0.05), triage unchanged, reviewed now.
  3. Worked values: strength 0.9 kept gives 1 (capped); strength 0.6 discarded gives 0.15; strength 0.5 seen gives 0.55.
  4. Rule: Discard asks no confirmation but offers Undo for 10 seconds (proposal), because it is recoverable from the library; undo restores the old strength, triage and `lastReviewedAt` exactly.
  5. Rule: a highlight is marked 'seen' only when it was on screen for at least 3 seconds (proposal), so scrolling past does not nudge strength.
  6. Rule: the three updates are written in one call and a failed write shows an error and keeps the item in the queue.
  7. Rule: the buttons are named 'Keep highlight' and 'Discard highlight' and the item text is part of the dialog description.
- **Data:** Writes `triaged`, `strength`, `lastReviewedAt` on the highlight row (verified `TriageUpdate`).
- **API and events:** Functions `triageUpdate`, `resurfaceSeen` (exist); events `highlight.kept`, `highlight.discarded`, `highlight.seen`.
- **UI:** Keep and Discard buttons, an Undo toast, polite announcement 'Kept' or 'Discarded, undo available'.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HLX-001
- **Acceptance:**
  - [ ] Keep at 0.9 returns strength 1.
  - [ ] Discard at 0.6 returns 0.15.
  - [ ] Seen at 0.5 returns 0.55 and triage unchanged.
  - [ ] Undo restores the old three fields exactly.
  - [ ] A failed write keeps the item.
- **Test plan:** Existing tests ('increases strength and marks triaged=1 on keep', 'collapses strength and marks triaged=2 on discard', 'applies passive bump', read). New: `keep_caps_at_1`, `discard_0_6_gives_0_15`, `seen_3s_threshold`, `undo_restores_exact_fields`, `failed_write_keeps_item`.
- **Sources:** `packages/core/src/reading.ts` and `packages/core/tests/reading.test.ts` (read).
- **Baseline:** `[x]` the three update functions and tests exist (`packages/core/src/reading.ts`, verified). Undo, the 3 second rule and the buttons are `[ ]`.
- **Arabic and RTL:** Button names exist in Arabic.

### HLX-003 Suggesting highlights from a text

- **Parent / sub-features:** HLX-001.
- **What it does:** A local, no AI helper suggests up to 10 sentences worth highlighting, which the user accepts or ignores.
- **Rules and edge cases:**
  1. Verified in `extractHighlightCandidates(text, max = 10)`: whitespace is collapsed; sentences are split after . ! ? when the next character is a capital letter, digit, quote or open bracket; only sentences of 30 to 400 characters are kept.
  2. Verified scoring: each of 21 cue phrases (such as 'is defined as', 'because', 'therefore', 'research shows', 'percent', '%') adds 2; any digit adds 1.5; a position bonus of up to 1 favors early sentences; sentences scoring under 2 are dropped; the top `max` by score (ties by earlier position) are returned in text order.
  3. Fixed in `splitSentences` (`packages/core/src/reading.ts`): the split needed a capital letter after the terminator, so Arabic text (no capitals) was never split and a paragraph arrived as one over long item that the 400 character window then dropped, which meant the helper suggested nothing at all for Arabic. A terminator now ends a sentence when what follows is a capital, a digit, a quote, an open bracket or an Arabic letter, the Arabic question mark and the Urdu full stop count as terminators, and an Arabic comma ends a sentence once it has run 120 characters. Gap that remains: cue phrases are English only, so an Arabic sentence is suggested only through the numeric path (a digit or a percent sign plus the early position bonus); an Arabic cue list is still a proposal and must be written by a native speaker.
  4. Rule: suggestions are shown as a list with a checkbox each; none is saved until the user checks it and presses Save highlights.
  5. Rule: suggestions are a help, labelled 'Suggested by simple rules, not by AI', and never claim importance.
  6. Rule: running the helper on 10000 words stays under 200 ms on a mid phone (proposal target).
- **Data:** No table. Result is `string[]`; saved ones become highlight rows with `strength` 0.5 (proposal initial value).
- **API and events:** Function `extractHighlightCandidates` (exists); endpoint `POST /api/reading/highlights` as the source comment states.
- **UI:** A checklist of up to 10 sentences, a Save highlights button and a count.
- **Repo placement:** packages/core/src/reading.ts (exists)
- **Dependencies:** HLX-001
- **Acceptance:**
  - [ ] A 29 character sentence is never suggested and a 31 character sentence can be.
  - [ ] A sentence containing 'because' and a digit scores 2 + 1.5 + position bonus.
  - [ ] At most 10 are returned, in text order.
  - [ ] Nothing is saved without the user's check and Save.
  - [ ] The AI free label is shown.
- **Test plan:** Existing tests ('scores and extracts sentences containing definition and causal cues', 'filters out sentences that are too short or overly long', read). New: `len_29_dropped_31_kept`, `because_plus_digit_scores_3_5_plus_bonus`, `max_10_text_order`, `arabic_text_gap_documented` (expected failure until split rule added), `ten_thousand_words_under_200ms`.
- **Sources:** `packages/core/src/reading.ts` and `packages/core/tests/reading.test.ts` (read).
- **Baseline:** `[x]` extraction and tests exist (`packages/core/src/reading.ts`, verified). Arabic splitting and cues, the checklist and the endpoint wiring are `[ ]` or unverified.
- **Arabic and RTL:** Arabic sentence splitting is a known gap stated above.

### HLX-004 Cloze cards from a reading excerpt

- **Parent / sub-features:** HLX-001.
- **What it does:** The cloze prompt is guardrailed so every answer is a phrase taken word for word from the excerpt.
- **Rules and edge cases:**
  1. Verified in `sourceToClozePrompt(text)`: returns a `system` text and a `prompt`; the system text demands deletions only of words that appear verbatim in the text, one deletion per card, on the load bearing term, and JSON output `{cards:[{text, answers[], hint}]}`.
  2. Verified: only the first 12000 characters of the excerpt are sent.
  3. Rule: after the model answers, each card is checked locally: every item of `answers` must be a substring of the excerpt (case sensitive, after whitespace collapse); a card that fails is dropped and counted.
  4. Rule: the screen says 'N cards made, M dropped because the answer was not in the text'.
  5. Rule: this feature needs an AI provider the user has set up; with none set it is hidden and the suggestion helper (HLX-003) remains.
  6. Rule: no paid service is added by this spec; provider choice is the user's existing setting.
  7. Rule: the cards are shown for review and saved only on Save.
- **Data:** Cards go to the existing cards store after review; no new table.
- **API and events:** Function `sourceToClozePrompt` (exists); local checker `verifyClozeAnswers(text, cards)` (new).
- **UI:** A review list showing each card text with the blank, the answer and a checkbox, plus the dropped count.
- **Repo placement:** packages/core/src/reading.ts (exists), packages/core/src/ai.ts (referenced by the source comment, not read)
- **Dependencies:** HLX-003
- **Acceptance:**
  - [ ] A card whose answer is not in the excerpt is dropped and counted.
  - [ ] A 15000 character excerpt is cut to 12000 before sending.
  - [ ] The review list shows N and M correctly.
  - [ ] With no provider the feature is hidden.
- **Test plan:** Existing test ('constructs guardrailed system and prompt instructions', read). New: `answer_not_in_text_dropped`, `excerpt_cut_at_12000`, `counts_n_and_m_shown`, `hidden_without_provider`.
- **Sources:** `packages/core/src/reading.ts` and `packages/core/tests/reading.test.ts` (read).
- **Baseline:** `[~]` the prompt builder and its test exist (`packages/core/src/reading.ts`, verified). The checker, review list and provider gating are `[ ]`; `ai.ts` was not read.
- **Arabic and RTL:** Arabic excerpts need the answer check to ignore tashkeel differences (proposal); this is unverified.
