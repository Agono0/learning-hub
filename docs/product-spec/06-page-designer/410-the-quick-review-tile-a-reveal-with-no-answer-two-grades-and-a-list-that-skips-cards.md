# 06.410 Page designer: the quick review tile, a reveal with no answer, two grades and a list that skips cards

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The tile is `apps/web/src/components/QuickReviewWidget.tsx` (162 lines), mounted in `apps/web/app/page.tsx` at line 224 as `<QuickReviewWidget className="bento-lg" />`, outside the widget registry (see `407` and DSG-40801). Its data is `GET /api/hud/quick-review` (`apps/web/src/server/handlers/hud/quick-review/route.ts`), which calls `getDueCardsForAudio` in `packages/db/src/repos/audio.ts` (line 78). Grades go to `POST /api/review`. The review session itself is lane 10 (`04-review-session-and-card-state.md`) and the top of the page is `408`. All claims are a reading of the code and nothing was run.

### DSG-41000 A reveal button that reveals no answer

- **Parent / sub-features:** child of DSG-40904, children DSG-41000.1 (the data), DSG-41000.2 (the reveal), DSG-41000.3 (the grade)
- **What it does:** Sets what the learner sees between the prompt and the grade.
- **Rules and edge cases:**
  - 1. The server returns each card with `id`, `front`, `back`, `spokenFront`, `deckName` and `stability`. The widget's `QuickCard` type lists `id`, `front`, `prompt`, `deckName`, `type` and `content`, and has no `back`. The back text is sent and never read.
  - 2. The button "Try recall, then reveal" sets `revealed` to true. The reveal shows one sentence: "Grade honestly, this feeds the same FSRS pipeline as a full session." It shows no answer.
  - 3. So the learner is asked to grade "Missed" or "Recalled" and never sees whether they were right. The grade is a pure self report on a card whose answer was not shown. The review pipeline then schedules the next due date from it.
  - 4. The audio repo's `back` can be an empty string for card types that have no simple back (the repo falls back through helper functions), so the fix shows the back when it is not empty and shows "Open the full review for this card" with a link when it is.
  - 5. The fix adds `back` to the type and shows it in the reveal block, with the same safe text rule as the review page (plain text, no HTML).
  - 6. The word "Missed" and the grade 1 is Again in the engine. The reveal text should name the grade meaning.
  - 7. A test returns a card with a back and expects the back text in the DOM after the reveal.
- **Data:** none.
- **API and events:** the `back` field of the existing response.
- **UI:** the reveal block of the tile.
- **Repo placement:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Dependencies:** DSG-40904.
- **Acceptance:**
  - [ ] The reveal shows the back.
  - [ ] An empty back shows a link.
  - [ ] The text is plain text.
  - [ ] A test covers the reveal.
  - [ ] The wording names the grades.
- **Test plan:** component test (a card with a back, click reveal), manual script (a due card and the home page).
- **Sources:** `apps/web/src/components/QuickReviewWidget.tsx`, `packages/db/src/repos/audio.ts`, `apps/web/src/server/handlers/hud/quick-review/route.ts`.
- **Baseline:** `[x]` the `back` field in the repo return type, the type without `back` and the one sentence reveal as read; `[ ]` showing the back. Nothing was run.
- **Arabic and RTL:** The back text can be Arabic and follows its own direction. The buttons mirror.

### DSG-41001 Two grades and a fixed six seconds sent as if measured

- **Parent / sub-features:** child of DSG-41000, children DSG-41001.1 (the grades), DSG-41001.2 (the time), DSG-41001.3 (the confidence)
- **What it does:** Sets what the tile tells the review pipeline.
- **Rules and edge cases:**
  - 1. The tile has two buttons: "Missed" sends grade 1 and "Recalled" sends grade 3. Hard (2) and Easy (4) cannot be given here, so every "Recalled" is Good.
  - 2. The request carries `confidence: 0` and `timeMs: 6000` for every card. The code comment calls it "a 6-second glance" and "uncertain". The time is a constant. A learner who spent 40 seconds, or 1 second, sends the same number.
  - 3. The timing feeds the response time analytics (lane 10) and may feed difficulty hints. A flat 6000 gives them a row that looks measured (a reading of what the consumers do; the consumers were not opened for this file).
  - 4. The proposal: record the time from the moment the card shows to the click, and send it. Send `confidence` as absent, not 0, if the API allows a missing value, so analytics can tell a skipped confidence from a low one.
  - 5. Two buttons stay as a deliberate choice for speed, and a long press or a second row opens the four grades (a proposal that the owner of the review rules confirms).
  - 6. The tile marks quick reviews with a source tag so that history can tell them apart from full sessions (a proposal).
  - 7. A test checks that two grades 20 seconds apart send different times.
- **Data:** the source tag as a proposal.
- **API and events:** `POST /api/review` (the body fields).
- **UI:** the grade buttons.
- **Repo placement:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Dependencies:** DSG-41000.
- **Acceptance:**
  - [ ] The time is measured.
  - [ ] Confidence is absent when not asked.
  - [ ] The four grades are reachable.
  - [ ] Quick reviews carry a source tag.
  - [ ] A test uses fake timers.
- **Test plan:** component test (fake timers, two grades at different delays), manual script (wait 30 seconds and grade, then read the review log).
- **Sources:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Baseline:** `[x]` the grades 1 and 3, the constant 6000 and the constant 0 confidence as read; `[ ]` measured time and an optional confidence. The effect on the scheduler is not checked.
- **Arabic and RTL:** The button labels are translated. The two buttons keep the "missed" side at the start edge in LTR and swap in RTL with the icons.

### DSG-41002 A cursor that moves on while the list changes under it

- **Parent / sub-features:** child of DSG-41000, children DSG-41002.1 (the index), DSG-41002.2 (the refetch), DSG-41002.3 (the counter)
- **What it does:** Sets which card shows after a grade.
- **Rules and edge cases:**
  - 1. The tile keeps a counter `idx` and shows `cards[idx % cards.length]`. After a grade it adds one to `idx` and also invalidates the query, so the list is fetched again.
  - 2. The server list is the three oldest due cards, in order. After grading card A the new list holds B, C and a new card D, and `idx` is now 1, so the tile shows C. B is skipped. After the next grade `idx` is 2 and the list is C, D, E (A, B... changed again), so the tile shows E and D is skipped. So the tile shows about every second card of the queue, and the skipped ones stay due.
  - 3. Before the refetch returns, the old list shows with the new index, so for a moment the tile shows the wrong card (the old C), and a click then grades that card. The card the learner sees is the one graded, so it is not a wrong grade, but the label "card 2 of 3" is wrong.
  - 4. When the list has fewer cards than the index, the modulo wraps and shows a card the learner already graded in the same minute, if the server still lists it as due (a card graded Again is due again soon).
  - 5. The proposal: drop the index. Always show the first card of the list, and let the refetch advance it. The counter text uses the done count, not an index.
  - 6. The query has a `staleTime` of 60 seconds, and the invalidation overrides that after a grade, which is right.
  - 7. A test returns three lists in turn and expects each grade to show the first of the new list.
- **Data:** none.
- **API and events:** the same two calls.
- **UI:** the card and the counter line.
- **Repo placement:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Dependencies:** DSG-41001.
- **Acceptance:**
  - [ ] No due card is skipped.
  - [ ] The index is removed.
  - [ ] The counter is not wrong in the gap.
  - [ ] A graded card does not return in the same minute.
  - [ ] A test covers the sequence.
- **Test plan:** component test (mock three lists and grade twice), manual script (three due cards, grade two, read the titles).
- **Sources:** `apps/web/src/components/QuickReviewWidget.tsx`, `packages/db/src/repos/audio.ts`.
- **Baseline:** `[x]` the index plus refetch, the oldest first order and the modulo as read; `[ ]` a first-of-list rule. The skipping is a reading of the two updates, not seen.
- **Arabic and RTL:** The counter text is translated and uses locale digits.

### DSG-41003 A grade that can be sent twice and a failure that shows nothing

- **Parent / sub-features:** child of DSG-41000, children DSG-41003.1 (the pending state), DSG-41003.2 (the error), DSG-41003.3 (the offline case)
- **What it does:** Sets what the tile does while a grade is in flight and when it fails.
- **Rules and edge cases:**
  - 1. The grade buttons are not disabled while the mutation is pending. A double click sends two requests for the same card in a short time. The review endpoint then handles two grades for one card (what it does on the second is lane 10's rule).
  - 2. The mutation has `onSuccess` only. A failed request (a network error or a server error) shows nothing: the tile stays on the same card with the buttons active and no message, so the learner may press again, and the grade may or may not have been stored.
  - 3. Offline, the tile still shows the cached cards for 60 seconds, and a grade fails quietly. The full review page has an offline plan (lane 08 `23-offline-continuity.md` for the timer is a different case), and this tile has none.
  - 4. The `done` count increases only on success, so it is honest.
  - 5. The proposal: disable both buttons while pending, show "Could not save, try again" on error with the buttons enabled, keep the card so a retry sends the same grade, and use a client generated request id if the API allows it so a retry is safe.
  - 6. The loading skeleton is a plain pulse box with no label for a reader. A status label should be added.
  - 7. A test double clicks "Recalled" and expects one request, and rejects once and expects a visible message.
- **Data:** none.
- **API and events:** `POST /api/review`.
- **UI:** the buttons and an error line.
- **Repo placement:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Dependencies:** DSG-41002.
- **Acceptance:**
  - [ ] No double send.
  - [ ] A failure shows a message.
  - [ ] A retry is safe.
  - [ ] The skeleton has a label.
  - [ ] A test covers both cases.
- **Test plan:** component test (double click, a rejected request), manual script (go offline and grade).
- **Sources:** `apps/web/src/components/QuickReviewWidget.tsx`.
- **Baseline:** `[x]` the buttons with no pending state, the `onSuccess` only mutation and the unlabeled skeleton as read; `[ ]` pending, error and a retry rule. The duplicate review effect is not checked on the server.
- **Arabic and RTL:** The error text is translated. The buttons mirror.

### DSG-41004 A tile with its own copy of the due count, deck labels it ignores and text a reader skips

- **Parent / sub-features:** child of DSG-41003, children DSG-41004.1 (the count), DSG-41004.2 (the deck), DSG-41004.3 (the reader)
- **What it does:** Sets the facts the tile shows next to the card and how a reader gets them.
- **Rules and edge cases:**
  - 1. The page already knows the due count (`dueCount` in the dashboard data, shown in the hero) and the tile asks the server for its own three cards. The tile says "Nothing due, the queue is clear" from its own list, and the hero can say a number of cards are ready for a short time because the two queries have different cache times (30 seconds for the dashboard poll and 60 seconds for the tile).
  - 2. The response has `deckName` and the tile never shows it, so a learner does not know which deck a card is from. For a mixed language learner this matters.
  - 3. The footer says "card 1 of 3" even when 40 cards are due, so the learner thinks the queue is three. The hero has the true count.
  - 4. The heading is an `h3` while the page's tile headings above it are `h2` (the hero uses `h2`), so the heading order skips a level (a reading of the two components).
  - 5. The prompt text is plain, and the "Missed" and "Recalled" buttons have an icon with no text alternative, which is fine since the buttons have words.
  - 6. The proposal: show the deck name as a small label, show "3 of N due" using the dashboard count, and make the heading level `h2`.
  - 7. A test renders with a dashboard count of 40 and expects "of 40".
- **Data:** none.
- **API and events:** none new.
- **UI:** the tile header and footer.
- **Repo placement:** `apps/web/src/components/QuickReviewWidget.tsx`, `apps/web/app/page.tsx`.
- **Dependencies:** DSG-41003.
- **Acceptance:**
  - [ ] The deck name shows.
  - [ ] The footer shows the true count.
  - [ ] The heading level is right.
  - [ ] One cache time for the two counts.
  - [ ] A test covers the count text.
- **Test plan:** component test (a dashboard count of 40 and 3 cards), manual script (read the page with a screen reader).
- **Sources:** `apps/web/src/components/QuickReviewWidget.tsx`, `apps/web/app/page.tsx`, `apps/web/src/components/dashboard/TodayHero.tsx`.
- **Baseline:** `[x]` the unused `deckName`, the footer using the list length and the `h3` as read; `[ ]` the label and the true count. The heading order is a reading of two files.
- **Arabic and RTL:** The deck name takes its own direction. The count text uses locale digits.
