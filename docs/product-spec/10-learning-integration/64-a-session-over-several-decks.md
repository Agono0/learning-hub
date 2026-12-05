# 10.64 A session over several decks

Header: repo read at branch head `5d3fef7d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the learner picking a handful of decks and reviewing their due cards in one session. The review session is `04-review-session-and-card-state.md` (SES-001's family); deck hierarchy is `06-decks-hierarchy-and-settings.md` (DKC-001's family); a session from a saved search is `57-a-review-session-from-a-saved-search.md` (RQS-001's family).

Read in the tree before writing:

- SES-001's family owns the session: one queue, one grading path, one summary. This file adds a second way to fill that queue (deck selection), after decks themselves and saved searches, and changes nothing about grading.
- DKC-001's hierarchy rules apply: picking a parent includes its subdecks unless the learner unpicks them, stated on the picker.
- RQS-001's source-label discipline applies: the session is labeled with its deck selection so the log reads cleanly later.

### MDS-001 The learner can pick any set of decks and run one session over their combined due cards

- **Parent / sub-features:** root of 10.64. Children MDS-002 (the queue's shape), MDS-003 (the record and the summary).
- **What it does:** From the deck list, the learner selects decks and starts one session; the queue is the union of the selected decks' due cards, interleaved by the scheduler's ordinary rules.
- **Rules and edge cases:**
  - 1. Selection follows the hierarchy: a checked parent includes its subdecks, and unchecking a subdeck excludes it, with the resulting deck count and card estimate shown before start, per DKC-001's hierarchy rules, because a selection whose size is a surprise is a trap.
  - 2. The queue interleaves the decks' due cards by the scheduler's ordinary ordering (SES-001's family), never deck-by-deck blocks, because blocking by deck turns one session into several small ones and teaches the memory the wrong context.
  - 3. Cards are due or not by each deck's own settings (06's file): a deck with its own limits contributes only what its limits allow today, because a combined session is not a crowbar for per-deck rules.
  - 4. A frozen deck (FRZ-001's family) contributes no new cards, a paused deck (35's file) contributes nothing at all, and each exclusion is named in the picker's estimate, because silent exclusions read as missing cards.
  - 5. An empty selection (nothing due in any picked deck) says so and offers the ahead session (SAH-001's family) if it applies, never starts an empty session, per RQS-001's empty-result rule.
  - 6. A test selects a parent with subdecks and asserts the inclusion, the estimate and the interleaved queue.
  - 7. A test selects decks with limits, a freeze and a pause and asserts each contribution and exclusion note.
  - 8. A test asserts the empty-selection state.
- **Data:** no new tables; the selection is the session's source, recorded per MDS-003.
- **API and events:** the session-start path takes a deck-selection source. Events `review.session.started` carries `source: deck_selection` with the deck ids (`new` label value).
- **UI:** a select mode on the deck list with checkboxes, the estimate row and the start action.
- **Repo placement:** core `packages/core/src/review/deck-selection.ts` (`new`), `apps/flutter` deck list (`existing`), tests (`new`).
- **Dependencies:** SES-001, DKC-001, FRZ-001, SAH-001.
- **Acceptance:**
  - [ ] Hierarchy-aware selection with a live estimate.
  - [ ] Interleaved queue, never blocks.
  - [ ] Per-deck rules hold; exclusions are named.
  - [ ] Empty selections never start.
- **Test plan:** a hierarchy test; a limits test; an empty test.
- **Sources:** our design.
- **Baseline:** `[ ]` sessions start from one deck, the whole library or a saved search; no multi-deck selection exists.
- **Arabic and RTL:** The picker and the estimate are translated.

### MDS-002 The combined queue is one queue: one set of bounds, one interleave, no per-deck silos

- **Parent / sub-features:** MDS-001. Children MDS-002.1 (the interleave rule), MDS-002.2 (the session bounds).
- **What it does:** Inside the session there is no deck structure: one queue, one remaining count, and the session's own bounds (SKC-001's skip, the daily limits) apply to the whole.
- **Rules and edge cases:**
  - 1. The session screen shows one remaining count for the whole queue, with the current card's deck named on the card, because the learner needs context per card, not a tally per deck.
  - 2. Skips (SKC-001's family) return the card to the same combined queue, because a skip that changed decks would be a scheduling decision wearing a queue's coat.
  - 3. The combined queue respects every card's own state: learning-step cards come at their step times within the session, per SCH-001's family, because combining decks never reschedules a step.
  - 4. Buried siblings (34's file) bury across the whole selection, not per deck, because two reversed cards in two decks are still siblings, and the bury mechanism exists to separate them in time.
  - 5. A test asserts one count, per-card deck labels and skip behavior.
  - 6. A test asserts cross-deck sibling burying.
- **Data:** none.
- **API and events:** none.
- **UI:** the session header with the single count.
- **Repo placement:** `apps/flutter` review screen (`existing`), tests (`new`).
- **Dependencies:** MDS-001, SKC-001, SCH-001.
- **Acceptance:**
  - [ ] One count, deck labeled per card.
  - [ ] Skips stay in the combined queue.
  - [ ] Steps keep their times.
  - [ ] Sibling burying spans the selection.
- **Test plan:** a count test; a bury test.
- **Sources:** our design.
- **Baseline:** `[ ]` no combined-queue rules exist.
- **Arabic and RTL:** The deck label is translated.

### MDS-003 The selection is remembered for next time, per device, and the summary names the decks

- **Parent / sub-features:** MDS-001. Children MDS-003.1 (the remembered selection), MDS-003.2 (the summary).
- **What it does:** The last selection is kept per device and offered as the picker's starting state; the session summary names the decks that contributed, with per-deck counts.
- **Rules and edge cases:**
  - 1. The picker opens with the last selection pre-checked, per device, with a clear-all action, per FAV-001's per-device view-state discipline, because "the same three decks every morning" is the common case and remembering it is the feature.
  - 2. A deleted or archived deck drops out of the remembered selection silently, per FAV-002's gone-deck rule, because a picker that points at a gone deck is a broken promise with checkboxes.
  - 3. The summary (SUM-001's family) names each contributing deck with its graded count, because a combined session's receipt that hides the parts makes the log unreadable per deck later.
  - 4. Stats and history (12's file) read the ordinary log rows, which carry each card's own deck, so per-deck reporting needs nothing new, per RQS-003's provenance-without-adjustment rule.
  - 5. A test runs two sessions and asserts the remembered selection with the clear-all.
  - 6. A test deletes a selected deck and asserts the silent drop.
  - 7. A test reads the summary and asserts the per-deck counts.
- **Data:** the remembered selection rides the device's local view state (`new` local key), migration number placeholder.
- **API and events:** none beyond MDS-001's label.
- **UI:** the picker's remembered state and the summary's per-deck lines.
- **Repo placement:** `apps/flutter` deck list and summary (`existing`), tests (`new`).
- **Dependencies:** MDS-001, SUM-001, FAV-001.
- **Acceptance:**
  - [ ] Last selection pre-checked, per device, clearable.
  - [ ] Gone decks drop silently.
  - [ ] The summary names decks with counts.
  - [ ] Stats read the ordinary log.
- **Test plan:** a memory test; a deletion test; a summary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no selection memory exists.
- **Arabic and RTL:** The summary lines are translated.
