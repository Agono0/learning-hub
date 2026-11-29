# 16.75 Flashcard screen reader state

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the screen reader state of a flashcard, grounded in `packages/core/src/a11y/wcag.ts` and `packages/core/tests/a11y-wcag.test.ts` (read). Core accessibility is 16.1.

### FSR-001 Flashcard face state for screen readers
- **Parent / sub-features:** FSR-000 flashcard accessibility. Children FSR-002, FSR-003.
- **What it does:** One card is a region with a question face and an answer face; flipping updates a polite announcement and never moves focus.
- **Rules and edge cases:**
  1. Verified state machine in `packages/core/src/a11y/wcag.ts`: `createFlashcardA11yState(input)` starts at face 'front', `isFlipped` false, `flipCount` 0; `flipCardA11y(state)` toggles `isFlipped`, sets `currentFace` to 'back' or 'front' and adds 1 to `flipCount` without touching other fields.
  2. Verified output of `getFlashcardA11yAttributes`: role 'region'; `ariaExpanded` equals `isFlipped`; `ariaLabel` is 'Question: <front>' or 'Answer: <back>'; `regionLabel` is 'Card N of M: Question side' when index and total exist (N is index plus 1) and 'Card: Question side' otherwise; `ariaLiveMessage` is 'Showing question: <front>' or 'Card flipped to answer: <back>'.
  3. Rule: the live message goes through the announcer queue (`enqueueAnnouncement`, polite) so rapid flips do not stack; the dedupe window is 1500 ms and max queue 20 (verified constants).
  4. Rule: flip is a button with the name 'Show answer' when on the front and 'Show question' on the back; focus stays on that button after the flip.
  5. Rule: `flipCount` is kept for the session only and is not synced.
  6. Rule: the hint, when present, is read after the question with the words 'Hint:' and only on request, never automatically.
  7. Gap: the state has no field for the card language, so Arabic content is read with the page voice; new field `lang` per card is proposed.
- **Data:** Existing state `{id, front, back, hint?, deckTitle?, currentIndex?, totalCount?, currentFace, isFlipped, flipCount}` (verified). Proposed new field `lang`.
- **API and events:** Functions `createFlashcardA11yState`, `flipCardA11y`, `getFlashcardA11yAttributes` (exist). Event `card.flipped {flipCount}`.
- **UI:** Card region with a flip button, the face text, and a visually hidden live region for the announcement.
- **Repo placement:** `packages/core/src/packages/core/src/a11y/wcag.ts (exists), apps/web card view (new wiring).ts` (new), tests `packages/core/tests/web card view (new wiring).test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] For index 0 of 10 the region label is 'Card 1 of 10: Question side'.
  - [ ] After one flip the label is 'Answer: <back>' and `ariaExpanded` is true.
  - [ ] Two flips return to the question with `flipCount` 2.
  - [ ] Focus remains on the flip button after each flip.
  - [ ] The announcement is made once for two flips within 1500 ms with the same message.
- **Test plan:** Existing tests in `packages/core/tests/a11y-wcag.test.ts` ('Screen-Reader Friendly Flashcard State Machine', read). New: `region_label_without_index_is_card`, `flip_twice_returns_front_count_2`, `live_message_answer_text`, `focus_stays_on_flip_button` (render), `rapid_flips_announce_once`.
- **Sources:** `packages/core/src/a11y/wcag.ts` lines 350 to 432 and `packages/core/tests/a11y-wcag.test.ts` (read).
- **Baseline:** `[x]` the state machine and attribute builder exist with tests (`packages/core/src/a11y/wcag.ts`, verified). Web wiring, the flip button naming and the `lang` field are `[ ]`.
- **Arabic and RTL:** Arabic card text needs its own `lang="ar"` and `dir="rtl"` on the face; the region labels exist in both languages.

### FSR-002 Card progress and deck position wording
- **Parent / sub-features:** FSR-001.
- **What it does:** The position phrase uses the real index and total and stays correct when the queue changes during a session.
- **Rules and edge cases:**
  1. Verified: the progress phrase is 'Card N of M' with N equal to `currentIndex + 1`; when either `currentIndex` or `totalCount` is undefined the phrase is just 'Card' (no number is invented).
  2. Rule: `totalCount` is the number of cards in the session queue at session start, not the whole deck.
  3. Rule: when new cards are added to a live session the total updates and the change is announced once as 'Queue now 12 cards'.
  4. Rule: index 0 reads as 'Card 1'; the last card reads 'Card 12 of 12' and is followed by 'Session finished' on rating.
  5. Rule: the deck title, when present, is read once at session start and not on every card.
  6. Rule: numbers are written with Western digits in English and Eastern Arabic digits in Arabic when the UI language is Arabic (proposal: verify with the Arabic reader panel).
- **Data:** Uses `currentIndex`, `totalCount`, `deckTitle` of the verified state.
- **API and events:** Event `session.queue_changed {total}`.
- **UI:** Progress text above the card and an announcement on queue change.
- **Repo placement:** `packages/core/src/packages/core/src/a11y/wcag.ts (exists).ts` (new), tests `packages/core/tests/wcag.ts (exists).test.ts` (new)
- **Dependencies:** FSR-001
- **Acceptance:**
  - [ ] Index 11 of 12 reads 'Card 12 of 12'.
  - [ ] A missing total reads 'Card'.
  - [ ] Adding 2 cards to a session of 10 announces 'Queue now 12 cards' once.
  - [ ] The deck title is announced once per session.
- **Test plan:** Vitest: `progress_index_plus_one`, `progress_missing_total_plain_card`, `queue_change_announces_once`, `deck_title_once_per_session`.
- **Sources:** `packages/core/src/a11y/wcag.ts` (`getFlashcardA11yAttributes`, read).
- **Baseline:** `[~]` the phrase builder exists (`packages/core/src/a11y/wcag.ts`, verified). Queue change announcement and digit handling are `[ ]`.
- **Arabic and RTL:** Arabic digits are a proposal, unverified.

### FSR-003 Rating buttons after the flip
- **Parent / sub-features:** FSR-001.
- **What it does:** Rating buttons appear only on the answer face, have names that include the next interval, and keep one tab stop order.
- **Rules and edge cases:**
  1. Rule: rating controls are not in the tab order and not in the accessibility tree while `isFlipped` is false (hidden with `hidden`, not only styled away).
  2. Rule: after the flip the four buttons Again, Hard, Good, Easy appear in this order; each name is the rating plus the interval, for example 'Good, next review in 3 days'.
  3. Rule: pressing a rating moves to the next card and focus goes to the flip button of the new card; the announcement is 'Card 4 of 10: Question side'.
  4. Rule: keys 1 to 4 rate when the answer is showing and do nothing on the question face.
  5. Rule: pressing Space on the question face flips; on the answer face Space does nothing to avoid accidental rating.
  6. Rule: the interval text comes from the scheduler preview and is never guessed; when the preview is unavailable the name is the rating only.
- **Data:** No new table. Uses the scheduler preview result `{rating, intervalDays}`.
- **API and events:** Event `card.rated {rating}` after the existing review write.
- **UI:** Four buttons with minimum 44 pixel targets, visible only on the answer face.
- **Repo placement:** `packages/core/src/packages/core/src/a11y/wcag.ts, apps/web review view (new wiring).ts` (new), tests `packages/core/tests/web review view (new wiring).test.ts` (new)
- **Dependencies:** FSR-001, LNS-001
- **Acceptance:**
  - [ ] On the question face no rating button is reachable by Tab.
  - [ ] After the flip the four names include intervals.
  - [ ] Key 3 on the question face does nothing; on the answer face it rates Good.
  - [ ] After rating, focus is on the next card's flip button.
- **Test plan:** Render and unit: `ratings_hidden_on_front`, `ratings_named_with_interval`, `key_3_ignored_on_front`, `key_3_rates_good_on_back`, `space_on_back_noop`, `focus_moves_to_next_flip_button`.
- **Sources:** `packages/core/src/a11y/wcag.ts` (state), `packages/core/tests/a11y-wcag.test.ts` (read).
- **Baseline:** `[ ]` rating button behavior is a design; the card state it depends on exists (`packages/core/src/a11y/wcag.ts`, verified).
- **Arabic and RTL:** Rating names exist in Arabic; button order mirrors in RTL.
