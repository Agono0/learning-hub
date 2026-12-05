# 10.4 Review session and card state

**Status:** reachable - `apps/web/app/review/page.tsx` exists and the import graph reaches it; `apps/web/tests/cognitive-expansion-routes.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`); baseline marks refer to that tree. Template: `../00-entry-template.md`. This file owns what happens inside a review session and what may change on a card between sessions. Scheduling parameters live in `02-scheduling-comparison.md`, import in `03-import-tts-card-stats.md`, and exam pacing in area 19 (`PLN-120` and after). Every number quoted as a repo value was read in the tree; every other number is marked `proposal`.

Existing pieces this file builds on, all read in the tree:

- `packages/core/src/review.ts`: `SessionMode` (`normal`, `pretest`, `cram`), `SessionRow`, `buildSession({ rows, limit = 20, mode, asOf })`, `interleaveBy`, `MAX_ENERGY = 5`, `initialEnergy`, `applyMistake`, `refillEnergy`, `FadePolicy`, `workedExampleFade`, `stepsToShow`, `DifficultyAdjustment`, `adjustDifficulty`.
- `packages/core/src/fsrs.ts`: `reviewCard`, `previewGrades`, `dueQueueSelector`, `forecastNext30Days`, `leechCandidates`, `leitnerBox`, `leitnerHistogram`, `calculateRetrievability`, `formatInterval`, `formatRotation`.
- `packages/db/src/schema.ts`: `decks` (line 93, with `desiredRetention`, `delayedFeedback`, `fsrsWeights`), `cards` (line 120, with `suspended`, `buryUntil`, `state`, `learningStep`, `sourceKey`), `revlog` (append-only, id is epoch ms, `rating` 1 to 4, `confidence`, `retrievability`), `revlogUndos` (tombstones).
- Web: `apps/web/app/review/page.tsx`, handlers under `apps/web/src/server/handlers/review/` (`route.ts`, `undo`, `stats`, `attempt-image`, `card-ids.ts`).
- Tests: `packages/core/tests/review.test.ts`, `packages/core/tests/cards.test.ts`, `packages/core/tests/fsrs.test.ts`.

### SES-001 Session build from the due queue

- **Parent / sub-features:** root of 10.4. Children SES-002 (energy), SES-009 (sort and filter), SES-010 (confidence). Related SCH-006 (daily limits).
- **What it does:** A session is built from the cards that are due at the moment the learner opens the review screen, in one of three modes: normal study, a pretest run, or a cram run. The builder returns an ordered list and the reason each card is in it. The learner sees the count before starting and can shorten the session without leaving the screen.
- **Rules and edge cases:**
  - 1. The default session size is the `limit` argument of `buildSession`, which is 20 when the caller passes nothing. A caller may pass any size up to the deck's daily review limit (SCH-006).
  - 2. Due comparison uses the learner's day key, not UTC midnight, so a card due at 23:50 local is due today and one due at 00:10 tomorrow is not.
  - 3. A suspended card never enters a session in any mode (SES-005).
  - 4. A card whose `buryUntil` is in the future never enters a session, and the exclusion is counted, not silent.
  - 5. Cram mode includes cards that are not yet due and marks each one as a cram review in the returned list, so the session screen can label it and the log can record it apart from scheduled reviews.
  - 6. Pretest mode orders unseen cards first and hides every answer until the learner commits a grade or an answer (see TEC entries in `11-retrieval-and-spacing.md`).
  - 7. When fewer cards are due than the limit, the session is shorter and the empty tail is not padded with not-due cards unless the mode is cram.
  - 8. When nothing is due the screen shows the next due time using `formatInterval`, not a zero and not an empty list.
  - 9. Building a session writes nothing. Opening the screen twice in a row returns the same list for the same day key, which `sessionFingerprint` in `packages/core/src/study-session/` supports for the planner path.
  - 10. A deck with a parent deck contributes its cards to the parent's session only when the caller asks for the subtree; the builder never merges silently.
- **Data:** reads `cards.due`, `cards.state`, `cards.suspended`, `cards.buryUntil`, `cards.deckId`, `cards.learningStep`. No write. A session is not a stored row.
- **API and events:** `apps/web/src/server/handlers/review/route.ts` (exists) serves the queue. `apps/mcp/src/tools/review.ts` and `apps/cli/src/commands/review.ts` (both exist) expose the same selection. Events: none on build; `review.session.started` is emitted on the first grade (`proposal`).
- **UI:** `apps/web/app/review/page.tsx` (exists). States: loading skeleton with the last known count, empty (nothing due, next due time), error (queue could not be read, with a retry), offline (served from local rows, marked as local), denied (deck access refused, PRM-004).
- **Repo placement:** pure selection in `packages/core/src/review.ts` (`buildSession`, exists); ordering helper `interleaveBy` (exists); route `apps/web/src/server/handlers/review/route.ts` (exists); tests `packages/core/tests/review.test.ts` (exists).
- **Dependencies:** SCH-006 daily limits, SCH-005 day boundary, SES-005 bury and suspend, CAL-004 day key.
- **Acceptance:**
  - [ ] A card due at 23:50 local time appears in today's session and one due at 00:10 tomorrow does not.
  - [ ] A suspended card is absent from normal, pretest and cram sessions.
  - [ ] A buried card is absent until its `buryUntil` passes and the exclusion is counted in the response.
  - [ ] Cram mode includes not-due cards and labels each one.
  - [ ] Two builds on the same day key with unchanged card state return the same order.
  - [ ] An empty queue returns the next due interval rather than an empty list with no message.
- **Test plan:** unit tests over a fixture set of cards with mixed states, one test per rule; handler test asserting the count fields; UI test for the four screen states; manual script with the device clock moved across the day key.
- **Sources:** our design and the repo files named above. No competitor behavior is claimed for this entry.
- **Baseline:** `[x]` `buildSession`, `SessionMode`, `interleaveBy` and the review route exist; the cram labelling and the exclusion counters are `[ ]`.
- **Arabic and RTL:** The queue screen reads right to left, the grade buttons keep a fixed physical order so muscle memory survives the switch (documented in area 13), and the due interval string is built from translated units, not from an English template.

### SES-002 Energy budget inside a session

- **Parent / sub-features:** SES-001. Children SES-002.1 (refill rule), SES-002.2 (energy exhausted state).
- **What it does:** A session carries a small energy budget that drops by one on each Again grade and refills at the start of the next session. It gives the learner a visible cost for repeated misses inside one sitting without touching the scheduler.
- **Rules and edge cases:**
  - 1. `MAX_ENERGY` is 5 and `initialEnergy()` returns it. Energy never starts a session below the maximum, so there is no cross-session debt.
  - 2. `applyMistake` floors energy at 0 and never below.
  - 3. At 0 energy the session does not stop. It shows the exhausted state and offers: end the session, switch to a lighter mode, or continue without energy counting. Continuing is always allowed, because blocking study would punish the learner for being weak.
  - 4. Energy is per session and never stored on the card, so it cannot affect scheduling, retention numbers or stats.
  - 5. Hard and Good never cost energy; only Again does.
  - 6. A card graded Again twice in one session costs two energy, and the second Again is logged as its own review (SES-003).
  - 7. The energy bar is hidden in cram mode, where the point is volume, and shown in normal and pretest modes.
- **Data:** no table. `energy` is session state in the client and in the session response. A `proposal` field `energySpent` on the session summary is optional and never written to `revlog`.
- **API and events:** the review route returns the initial energy with the queue (`proposal` if it does not already); the client applies `applyMistake` locally. Event `review.energy.exhausted` (`proposal`, local only, not sent to a server).
- **UI:** a five-cell bar above the card, the exhausted sheet with the three choices, and no bar in cram. Reduced-motion setting disables the bar animation.
- **Repo placement:** `packages/core/src/review.ts` (`MAX_ENERGY`, `initialEnergy`, `applyMistake`, `refillEnergy`, all exist); component `apps/web/src/components/ReviewEnergyBar.tsx` (`new`); test in `packages/core/tests/review.test.ts`.
- **Dependencies:** SES-001, AMB-010 focus session boundaries (a session ends with the focus session when one is running).
- **Acceptance:**
  - [ ] Energy starts at 5 on every new session, including a resumed one after a reload.
  - [ ] Five Again grades reach 0 and a sixth keeps it at 0.
  - [ ] At 0 the learner can still continue and grade cards.
  - [ ] Energy never appears in `revlog`, stats or export.
- **Test plan:** unit tests for the three functions; UI test for the exhausted sheet; manual script grading Again five times in one session and checking the next session starts full.
- **Sources:** our design; functions verified in the tree. The five-step budget is our own proposal and is not taken from any product in the research set.
- **Baseline:** `[~]` the functions exist; the bar, the exhausted sheet and the mode rules are `[ ]`.
- **Arabic and RTL:** The bar fills from the reading side in RTL so a full bar looks full, and the exhausted sheet is mirrored; the words are translated, never icons alone.

### SES-003 Grading, interval preview and the four ratings

- **Parent / sub-features:** SES-001. Children SES-003.1 (preview), SES-003.2 (keyboard), SES-003.3 (grade recording).
- **What it does:** The learner answers, reveals the back, then picks Again, Hard, Good or Easy. Before committing, each button shows the interval it would produce, and after committing the card advances to the next one.
- **Rules and edge cases:**
  - 1. The preview comes from `previewGrades`, which runs the same scheduler as the real grade, so a shown interval and a committed interval cannot disagree.
  - 2. Preview intervals render through `formatInterval`, so 1 day, 10 minutes and 4 months read the same in the preview and in the card list.
  - 3. The four ratings map to 1, 2, 3, 4 in `revlog.rating`; nothing else may be written there.
  - 4. A grade writes one `revlog` row with `id` as epoch milliseconds, the state before the review, elapsed and scheduled days, `timeMs`, `confidence` and `retrievability`, then updates the card row through `fsrsToCardRow`.
  - 5. The write is one transaction: the log row and the card state commit together or not at all.
  - 6. Double submission from a slow connection is rejected by the `revlog` primary key, so a retried request cannot double count.
  - 7. Keyboard grading is required for speed: 1 to 4 grade, space reveals, and the mapping is shown once on the first session. Keys are configurable in settings (area 13).
  - 8. Grading a card that was suspended on another device returns a conflict and the card is skipped with a notice, never graded into a state the user did not intend.
  - 9. A card whose content failed validation (CRD entries in `05-card-formats-and-authoring.md`) is not gradable and is reported instead of shown blank.
  - 10. In delayed-feedback decks the reveal step is replaced by a blind grade (SES-006).
- **Data:** `revlog` (append-only) and `cards` (FSRS state) as defined in `packages/db/src/schema.ts`. No new table.
- **API and events:** `POST /api/review/grade` through `apps/web/src/server/handlers/review/route.ts` (exists). MCP `review` tool and CLI `review` command exist. Events: `card.graded`, `card.lapsed` (`proposal` names; confirm what the handler emits today).
- **UI:** `apps/web/app/review/page.tsx`. The four buttons carry the interval text under the label; the answer area shows the source block link when the card came from a page (LRN-001); offline grading queues locally and syncs with the same `revlog.id`.
- **Repo placement:** `packages/core/src/fsrs.ts` (`reviewCard`, `previewGrades`, `formatInterval`, `fsrsToCardRow`, all exist), handler (exists), tests `packages/core/tests/fsrs.test.ts` and `review.test.ts`.
- **Dependencies:** SCH-001 FSRS-6, SES-004 undo, HIS sync for offline grading.
- **Acceptance:**
  - [ ] The previewed interval and the committed interval are identical for all four ratings on a fixed card.
  - [ ] A graded card writes exactly one `revlog` row and one card state update.
  - [ ] A repeated grade request with the same `revlog.id` writes nothing the second time.
  - [ ] Grading a card suspended elsewhere returns a conflict and skips it.
  - [ ] Keyboard grading works without a mouse and is announced to a screen reader.
- **Test plan:** unit tests comparing preview to commit across the four ratings and three states; handler test for idempotency; UI test for keyboard flow; manual script with the network throttled to force a retry.
- **Sources:** our design; the preview-commit equality is the acceptance test for `previewGrades`. Anki's answer buttons and their interval display appear in `../research/anki-inventory-02-scheduling.md` as an idea only.
- **Baseline:** `[x]` `reviewCard`, `previewGrades`, `formatInterval` and the grade route exist; the conflict path and the validation guard are `[ ]`.
- **Arabic and RTL:** Button labels are translated and the interval text follows them; Latin numerals are used when the learner chose Latin digits, Arabic-Indic digits when they chose those, and the digits never flip the label order.

### SES-004 Undo a grade

- **Parent / sub-features:** SES-003. Children SES-004.1 (single undo), SES-004.2 (undo across a reload).
- **What it does:** After a grade the learner can take it back, which restores the card's previous state and removes the review from every derived number without deleting the log row.
- **Rules and edge cases:**
  - 1. `revlog` is append-only by design; undo writes a row to `revlog_undos` with `revlogId`, `cardId` and `undoneAt`, and every reader filters `revlog.id in (select revlog_id from revlog_undos)`.
  - 2. Undo restores the card fields captured before the grade: `due`, `stability`, `difficulty`, `elapsedDays`, `scheduledDays`, `reps`, `lapses`, `state`, `lastReview`, `learningStep`.
  - 3. Undo is available for the most recent grade only. A second undo in a row does nothing and says so, rather than unwinding a session.
  - 4. Undo survives a page reload and a sync, because it is a row and not client state.
  - 5. An undo is itself reversible: redoing the same grade is a new `revlog` row with a new id, and the old row stays filtered.
  - 6. Stats, forecasts, leech counts, the optimizer and the readiness model must all read through the filter; a test asserts the optimizer ignores undone reviews.
  - 7. Undo of a grade that already fed a streak or league point reverses that point only when the point has not been spent (LRN-008 idempotency).
  - 8. Undo is refused when the card was edited between the grade and the undo, because restoring the old FSRS state onto new content would be a silent lie; the refusal names the reason.
- **Data:** `revlog_undos` (exists, unique index on `revlog_id`, index on `card_id`). No new table.
- **API and events:** `apps/web/src/server/handlers/review/undo` (exists). Event `review.undone` with the `revlogId` (`proposal`).
- **UI:** an undo chip after each grade with a short window label (the window is `proposal`: 60 seconds visible, then reachable from the card menu), a toast confirming the card returned to its previous due date.
- **Repo placement:** handler (exists), core helpers for state capture and restore in `packages/core/src/fsrs.ts` (`proposal`, `new`), tests in `review.test.ts` and `fsrs-optimizer.test.ts`.
- **Dependencies:** SES-003, SCH-002 optimizer filter, LRN-008 scoring.
- **Acceptance:**
  - [ ] Undo restores every FSRS field to its pre-grade value.
  - [ ] Every stats reader filters undone reviews, proven by a test on the optimizer and the forecast.
  - [ ] A second undo in a row is refused with a message.
  - [ ] Undo after a card edit is refused and names the edit.
- **Test plan:** unit tests for restore equality over a fixture of card states; a filter test that runs the optimizer with and without an undone row; UI test for the chip and toast.
- **Sources:** our design; the tombstone table and its comment were read in `packages/db/src/schema.ts`. Anki's undo of a review is mentioned in `../research/anki-inventory-01-core-model-studying.md` as an idea only.
- **Baseline:** `[x]` `revlog_undos` and the undo handler exist; the edit conflict rule and the reader filter test are `[ ]`.
- **Arabic and RTL:** The toast reads right to left; the restored due date uses the same relative phrasing as the card list so the two never disagree in wording.

### SES-005 Bury and suspend

- **Parent / sub-features:** SES-001. Children SES-005.1 (bury a sibling), SES-005.2 (suspend a card), SES-005.3 (unsuspend list).
- **What it does:** Burying hides a card until a later time, usually so two cards made from the same note are not asked in one sitting. Suspending takes a card out of study entirely until the learner puts it back.
- **Rules and edge cases:**
  - 1. `cards.buryUntil` is an ISO timestamp; a card with a future value is excluded from every session mode (SES-001 rule 4).
  - 2. Sibling burying is automatic when the deck option is on: grading one card from a note buries its siblings until the next day key.
  - 3. Burying by hand offers until tomorrow or a chosen date; a chosen date in the past is rejected.
  - 4. A buried card keeps its scheduling state untouched, so the bury has no effect on stability, difficulty or due date.
  - 5. Suspending sets `cards.suspended` and removes the card from all queues; the card keeps its state and can be unsuspended with the same state.
  - 6. Suspended cards are counted separately in the deck header and in export, and never counted as due.
  - 7. Unsuspending a card whose due date passed makes it due immediately rather than shifting the date forward.
  - 8. Bulk suspend from the card browser needs a confirmation that names the count, and the action is one transaction.
  - 9. Leech actions (SCH-007) may suspend a card, and that suspend is labelled with its cause so the learner can tell it from a manual suspend.
  - 10. Bury and suspend both appear in the card's history, so a card that keeps disappearing has a visible reason.
- **Data:** `cards.suspended`, `cards.buryUntil` (both exist). A `proposal` `cards.suspendReason` text column would let rule 9 store its cause; until then the cause lives in the card history view only.
- **API and events:** routes `POST /api/cards/:id/bury`, `POST /api/cards/:id/suspend`, `POST /api/cards/:id/unsuspend` (`new`). Events `card.buried`, `card.suspended`, `card.unsuspended`.
- **UI:** card menu with Bury and Suspend; a suspended filter in the deck view; the deck header shows three counts: due, new, suspended.
- **Repo placement:** core `packages/core/src/cards.ts` (exists, add the state helpers), handlers under `apps/web/src/server/handlers/cards/` (`new`), page `apps/web/app/decks` (exists), tests `packages/core/tests/cards.test.ts`.
- **Dependencies:** SES-001, SCH-007 leeches, DBS view filters for the suspended list.
- **Acceptance:**
  - [ ] A buried card is excluded until its timestamp passes and is not counted as due.
  - [ ] Burying leaves stability, difficulty and due date unchanged.
  - [ ] Unsuspending a past-due card makes it due at once.
  - [ ] Bulk suspend writes one transaction and reports the count.
  - [ ] A leech-caused suspend is distinguishable from a manual one in the card history.
- **Test plan:** unit tests for the exclusion predicate and for state preservation across bury and suspend; handler tests for the three routes; UI test for the suspended filter.
- **Sources:** our design; `buryUntil` and `suspended` were read in the schema. Anki's bury and suspend concepts appear in `../research/anki-inventory-02-scheduling.md` as ideas only.
- **Baseline:** `[~]` both columns exist and the queue honors `buryUntil` (`review.ts`); the manual actions, the counts and the cause field are `[ ]`.
- **Arabic and RTL:** Dates in the bury picker use the learner's calendar and numerals (area 13); the deck header counts are laid out so the number sits on the reading side of its label in both directions.

### SES-006 Delayed feedback mode

- **Parent / sub-features:** SES-003. Children SES-006.1 (blind grade), SES-006.2 (misses return next session).
- **What it does:** When a deck turns on delayed feedback, the learner commits a grade before seeing the answer. The reveal comes after the grade, and the cards missed this way come back at the start of the next session.
- **Rules and edge cases:**
  - 1. The setting is `decks.delayedFeedback`, off by default, and is per deck.
  - 2. With it on, the answer stays hidden until the grade is committed; the four grade buttons show no interval preview in this mode, because a preview would leak the answer's difficulty.
  - 3. A blind grade of Again or Hard is recorded as usual in `revlog`; the card also joins a restudy list for the next session.
  - 4. The restudy list is built from `revlog` rows with rating 1 or 2 in the last 24 hours, filtered through `revlog_undos`, so an undone miss does not come back.
  - 5. The restudy list is capped at the session limit and is ordered oldest miss first.
  - 6. Turning the setting off does not rewrite past grades; it only changes the flow from the next card.
  - 7. The mode states its tradeoff on the deck settings screen: harder session now, better final recall, per the design note in the schema comment.
  - 8. A card in the restudy list is still scheduled normally; the restudy pass is an extra exposure and is logged as its own review with the same card id.
  - 9. In cram mode the setting is ignored, since cram has no next session.
  - 10. The setting is exported with the deck and imported with it (IMP entries), and an import never enables it silently for a deck the learner did not configure.
- **Data:** `decks.delayedFeedback` (exists). No new table; the restudy list is a query over `revlog`.
- **API and events:** the deck settings route (`new`, or an existing settings route), the review route for the restudy list (`proposal` field `restudy`), event `review.restudy.started`.
- **UI:** review screen variant without previews, a "graded blind" badge, and a restudy banner at the top of the next session naming the count.
- **Repo placement:** core `packages/core/src/review.ts` (session build variant, `new`), `packages/core/src/fsrs.ts` (log read, exists), handler `apps/web/src/server/handlers/review/route.ts` (exists), page `apps/web/app/review/page.tsx` (exists).
- **Dependencies:** SES-003, SES-004, SCH-007 leeches (a card that keeps being missed blind also feeds the leech count).
- **Acceptance:**
  - [ ] With the setting on, no interval preview is visible before the grade.
  - [ ] A blind Again appears in the next session's restudy list and an undone one does not.
  - [ ] Turning the setting off leaves past `revlog` rows unchanged.
  - [ ] The restudy pass is logged as its own review row, not as an edit of the original.
- **Test plan:** unit test over a fixed review script asserting the restudy query result; UI test that the preview is absent in this mode; manual script across two sessions.
- **Sources:** the design note is in the `decks.delayedFeedback` comment in `packages/db/src/schema.ts` (Butler and Roediger 2008); the research file `../research/gap8-learning-mechanics-detail.md` covers grading mechanics but not this experiment, so the claim stays with the schema comment and is marked `proposal` for our exact behavior.
- **Baseline:** `[~]` the column and its comment exist; the blind flow and the restudy list are `[ ]`.
- **Arabic and RTL:** The blind-grade badge and the restudy banner are translated; the hidden answer area keeps its height so the layout does not jump when the answer appears, which matters more in RTL where the reveal shifts the reading start.

### SES-007 Resume an interrupted session

- **Parent / sub-features:** SES-001. Children SES-007.1 (reload), SES-007.2 (device switch), SES-007.3 (offline queue).
- **What it does:** A session that is interrupted by a reload, a crash, a phone call or a device switch continues where it stopped, with the same remaining cards and the same energy.
- **Rules and edge cases:**
  - 1. Session state is derived, not stored as a session row: the remaining cards are those still due, and the grades already given are in `revlog`, so a reload recomputes the same remainder.
  - 2. The derived approach means a card graded on another device while the session was open is not asked again, which is the correct outcome rather than a duplicate.
  - 3. Energy is the one piece that cannot be derived from `revlog` alone; on reload it is recomputed as the maximum minus the Again grades for this day key and deck (`proposal`), so a reload does not hand back a full budget.
  - 4. Offline grades queue in the local database with their `revlog.id` and sync later; the sync path is HIS-owned, and the review side only has to keep the ids stable.
  - 5. A queued grade for a card that was deleted elsewhere is dropped at sync and reported in the sync summary, never silently applied to another card.
  - 6. Resuming after the day key changed starts a new session rather than finishing yesterday's list, and yesterday's ungraded cards return as due.
  - 7. The session shows a resume notice when more than five minutes passed, so the learner is not dropped into a card mid-thought without context.
  - 8. A session that had a focus session attached (LRN-006) reports the gap to the focus session rather than counting the interruption as study time.
- **Data:** no new table. Uses `revlog`, `revlog_undos`, `cards`. The local queue is part of the existing offline store.
- **API and events:** review route returns the remaining list and the recomputed energy (`proposal`); event `review.session.resumed` (local).
- **UI:** resume notice with the remaining count and the elapsed gap; the same screen state after a reload; a sync banner when offline grades are pending.
- **Repo placement:** core `packages/core/src/review.ts` (recompute helpers, `new`), `packages/core/src/study-session/` (`sessionFingerprint`, exists), handler (exists), offline store under `apps/web/public/sw.js` and the local database layer (HIS).
- **Dependencies:** HIS sync and offline entries, SES-002, CAL-004.
- **Acceptance:**
  - [ ] A reload mid-session returns the same remaining cards.
  - [ ] A card graded on another device during the interruption is not asked again.
  - [ ] Energy after a reload equals maximum minus this session's Again grades.
  - [ ] A queued grade for a deleted card is dropped with a report line.
  - [ ] Crossing the day key starts a new session.
- **Test plan:** unit tests over recompute with fixed fixtures; a sync test with a deleted card; UI test for the resume notice; manual script with airplane mode on and off.
- **Sources:** our design. The append-only log is what makes the derivation possible, and that property is verified in `packages/db/src/schema.ts`.
- **Baseline:** `[~]` the log and the fingerprint helper exist; the energy recompute, resume notice and deleted-card handling are `[ ]`.
- **Arabic and RTL:** The resume notice states the elapsed gap in translated units, and the pending-sync banner never blocks the card area in RTL where a right-aligned banner would overlap the answer text.

### SES-008 Time per card and honest session numbers

- **Parent / sub-features:** SES-001. Children SES-008.1 (idle cutoff), SES-008.2 (session summary).
- **What it does:** Each grade records the time spent on the card, and the session summary reports reviews, accuracy, time and the average per card, all computed from the same log rows the scheduler uses.
- **Rules and edge cases:**
  - 1. `revlog.timeMs` is written per review and is the only time source for card stats; a separate session timer would drift from it and is not allowed.
  - 2. Time is measured from the card becoming visible to the grade being committed, and is paused while the app is backgrounded.
  - 3. An idle cutoff is applied when computing averages, not when writing: a review with `timeMs` above the cutoff counts as the cutoff for averages so a card left open overnight does not distort the mean. The cutoff is `proposal`, default 60 seconds.
  - 4. Totals are summed from rows; averages divide by the count of rows that count. The two numbers are labelled apart so they cannot be read as contradicting.
  - 5. The summary lists Again, Hard, Good and Easy counts, not just a percentage, because a 60 percent score from 5 cards and from 50 cards are different facts.
  - 6. A session with fewer than 10 reviews shows the counts and states that the average is unstable below that count (`proposal`).
  - 7. Cram reviews are shown in the summary but marked apart from scheduled reviews (SES-001 rule 5).
  - 8. The summary never claims accuracy is retention; retention is computed from the scheduler's own model in SCH entries and in `07` of area 10 if it moves there.
  - 9. Time is excluded from export only when the user asks for a content-only export (EXP entries in area 15).
- **Data:** `revlog.timeMs`, `revlog.rating`, `revlog.state` (all exist). No new table.
- **API and events:** `apps/web/src/server/handlers/review/stats` (exists) and the CLI `today-stats` command (exists).
- **UI:** end-of-session card with the four counts, total time, average per card and a link to the day's stats; the numbers animate only when reduced motion is off.
- **Repo placement:** core `packages/core/src/analytics.ts` (exists) for the aggregation, handler `apps/web/src/server/handlers/review/stats` (exists), page `apps/web/app/review/page.tsx`, CLI `apps/cli/src/commands/today-stats.ts` (exists).
- **Dependencies:** SES-003, STC-002 per-card stats, area 12 for the sync of `timeMs`.
- **Acceptance:**
  - [ ] Total time equals the sum of `timeMs` over the session's rows.
  - [ ] An idle review above the cutoff changes the average and not the total.
  - [ ] The summary shows the four grade counts.
  - [ ] A 5-review session states that the average is unstable.
  - [ ] Cram reviews are marked apart.
- **Test plan:** unit tests with a fixture containing one very long review; handler test for the summary shape; UI test for the small-sample state; manual script with the app backgrounded mid-card.
- **Sources:** our design; the append-only log is the same one `../research/gap8-learning-mechanics-detail.md` describes as the single source for stats, which supports the one-source rule in rule 1.
- **Baseline:** `[~]` `timeMs`, the stats handler and the CLI command exist; the cutoff, the small-sample state and the cram split are `[ ]`.
- **Arabic and RTL:** Durations use translated unit words with the number first; in RTL the summary grid keeps a fixed column order so the label and value do not swap places between languages.

### SES-009 Session sort, filter and recall estimate

- **Parent / sub-features:** SES-001. Children SES-009.1 (sorts), SES-009.2 (filters), SES-009.3 (recall estimate shown per card).
- **What it does:** The learner can order a session by due time, by weakest recall, by newest, or by deck order, and can narrow it by tag, deck, state and a search string. Each card can show its estimated current recall.
- **Rules and edge cases:**
  - 1. The available sorts are the ones in `SESSION_SORTS` in `packages/core/src/study-session/`, and a sort name outside that set is rejected rather than defaulted silently.
  - 2. The filter parser is `parseStudySessionFilter`, which is the only place a filter string becomes a query; the API and the UI both call it so they cannot drift.
  - 3. Size limits come from `STUDY_SESSION_LIMITS`; a request above the limit is clamped and the response says it was clamped.
  - 4. The recall estimate comes from `estimateRecall` with the decay read from `decayFromWeights`, so it uses the deck's own FSRS weights when a deck has them (SCH-002).
  - 5. An estimate is shown as a band, not a decimal: for example "likely" or "unlikely", with the numeric value in a tooltip. A precise percentage would overstate what the model knows about one card.
  - 6. A card never reviewed has no estimate and shows "new" instead of a number.
  - 7. Sorting by weakest recall uses the estimate at the session's `asOf` time, so the order is stable for one session and does not reshuffle after each grade.
  - 8. A filter that matches nothing returns an empty state naming the filter that was applied, with a one-tap clear.
  - 9. The filter and sort are remembered per deck and survive a reload; they are not global.
  - 10. Cram sessions ignore the daily limit but keep the filter and sort.
- **Data:** no new table. Reads `cards`, `revlog`, `decks.fsrsWeights`.
- **API and events:** `apps/web/src/server/handlers/review/route.ts` accepts the filter string (exists for the base case; the filter parsing is `[~]`). MCP `review` tool and CLI `review` accept the same string.
- **UI:** a sort menu and a filter bar above the queue; the estimate band on the card's corner; the empty state with the applied filter.
- **Repo placement:** `packages/core/src/study-session/` (`SESSION_SORTS`, `parseStudySessionFilter`, `STUDY_SESSION_LIMITS`, `estimateRecall`, `decayFromWeights`, `selectStudySession`, all exist), handler (exists), page `apps/web/app/review/page.tsx`.
- **Dependencies:** SCH-002 weights, SCH-001 scheduler, SES-001.
- **Acceptance:**
  - [ ] An unknown sort name is rejected with an error, not defaulted.
  - [ ] A request above the size limit is clamped and reported.
  - [ ] A deck with its own weights produces different estimates from a deck with global weights.
  - [ ] Ordering by weakest recall is stable across the session.
  - [ ] A filter with no matches shows the applied filter and a clear action.
- **Test plan:** unit tests for the parser and the sort stability; a fixture with two decks, one with weights; UI test for the empty state.
- **Sources:** our design; all five functions were read in `packages/core/src/study-session/`. No vendor behavior is claimed.
- **Baseline:** `[~]` the module and its helpers exist; the UI surface, the band display and the per-deck memory are `[ ]`.
- **Arabic and RTL:** The filter bar mirrors; a tag name in Latin script stays left to right inside the Arabic sentence; the estimate band words are translated and the numeric tooltip follows the learner's digit choice.

### SES-010 Confidence capture and the hypercorrection queue

- **Parent / sub-features:** SES-003. Children SES-010.1 (confidence input), SES-010.2 (hypercorrection lead), SES-010.3 (calibration report).
- **What it does:** Before the answer is revealed the learner records whether they are sure or unsure. A card answered while sure and then missed is a confident error, and those cards come first in the next session, because a confident error is the one that needs correcting soonest. Separately, a report shows how well the sure or unsure feeling matches the grades.
- **Rules and edge cases:**
  - 1. `revlog.confidence` is a two-value field, 0 for unsure and 1 for sure (`Confidence` in `packages/core/src/types.ts`). There is no third level and no numeric scale.
  - 2. Confidence is captured before the reveal and cannot be edited after the grade.
  - 3. `buildSession` puts confident errors first in all three modes (`isConfidentWrong`), then the mode's own order, and interleaves by deck inside each group through `roundRobinByDeck`.
  - 4. A confident error is a review with `confidence = 1` and `rating = 1`; `analytics.ts` names that set, and `evaluateHypercorrection` in `packages/core/src/metacognition/` computes the correction probability from it.
  - 5. Confidence never feeds the scheduler. A test asserts that the same review script produces identical intervals with confidence 0 and confidence 1.
  - 6. The relearning queue is ordered by `prioritizeRelearningQueue`, not by the UI, so the order is the same in the web app, the CLI and MCP.
  - 7. The calibration report uses `calculateBrierScore`, `calculateConfidenceBias`, `calculateMurphyBrierDecomposition` and `calculateGoodmanKruskalGamma` from the same module, and shows the review count it rests on.
  - 8. Below 30 reviews the report shows the count and states that the pattern is not yet readable (`proposal` for the threshold).
  - 9. The report is per deck and per tag, never per card.
  - 10. Turning capture off stops new prompts and keeps the rows already written; the hypercorrection lead then has nothing to sort on and sessions fall back to the mode order.
  - 11. Confidence values travel with review history in export and in sync and are never sent to any other endpoint.
- **Data:** `revlog.confidence` (exists, two values). No new table.
- **API and events:** `ReviewInput` in `packages/core/src/types.ts` carries `confidence` and is shared by web, MCP and CLI; the review route and `apps/mcp/src/tools/review.ts` and `apps/cli/src/commands/review.ts` already accept it. The report is served by the stats handler (`new` route for the report itself).
- **UI:** two buttons before the reveal, labelled sure and unsure; a badge on cards that arrive from the hypercorrection group; a calibration card on the deck analytics screen with the four numbers and the review count.
- **Repo placement:** `packages/core/src/review.ts` (`buildSession`, `isConfidentWrong`, exists), `packages/core/src/metacognition/hypercorrection-engine.ts` and `correction-crucible.ts` (exist), `packages/core/src/analytics.ts` (confident-wrong set, exists), handler `apps/web/src/server/handlers/review/stats` (exists), page `apps/web/app/decks` (exists).
- **Dependencies:** SES-003, SES-009, STC-002, SCH-001.
- **Acceptance:**
  - [ ] With capture off, no prompt appears and the stored value is the default.
  - [ ] The same review script gives identical intervals with confidence 0 and 1.
  - [ ] A sure and missed card leads the next session in all three modes.
  - [ ] The calibration report shows its review count and refuses a pattern below the threshold.
  - [ ] Confidence is present in export and absent from every outbound request other than sync.
- **Test plan:** unit test comparing two scheduler runs; a session-order test with a mixed fixture asserting the confident error leads; calibration tests over a fixture of known Brier scores; UI test for the small-sample state.
- **Sources:** our design; `Confidence`, `isConfidentWrong`, the `buildSession` comment and the metacognition module were read in the tree. Confidence ratings in `../research/brainscape-inventory-01-confidence-srs.md` are self-report and that file warns they are not a scheduling input, which matches rule 5.
- **Baseline:** `[~]` the column, the two-value type, the session ordering and the calibration functions exist; the prompt, the badge and the report screen are `[ ]`.
- **Arabic and RTL:** The two buttons read sure then unsure in both directions with fixed physical order, the badge word is translated, and the report shows Arabic labels for each bin with counts on the reading side.
