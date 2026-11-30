# 10.34 Reversed card pairs

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns studying both directions of a fact: generating a back-to-front card from a front-to-back one, keeping the pair in step, and stopping the two from drilling the same fact on the same day. Card authoring is `05-card-formats-and-authoring.md` (CRD-001 to CRD-010); burying related cards in a session is SES-005; card state is `04-review-session-and-card-state.md`.

Read in the tree before writing:

- `packages/db/src/schema.ts` `cards` holds `content` JSON, `state`, `due`, `suspended` and `buryUntil`; there is no pairing field, so the pair link here is `[ ]` new with a migration placeholder.
- SES-005 owns bury and suspend inside a session; the pair rule here uses the same `buryUntil` mechanism and states only what pairing adds.
- CRD-001 owns editing a card with its audit trail; an edit flowing across a pair is an edit on each card, and this file states how that is recorded.

### REV-001 A reversed card is a real card with a stated link to its twin

- **Parent / sub-features:** root of 10.34. Children REV-002 (keeping the pair in step), REV-003 (the same-day rule).
- **What it does:** The owner can generate a reversed card from any two-sided card; the reversed card is an ordinary card with its own scheduling, linked to its twin so the pair stays honest.
- **Rules and edge cases:**
  - 1. The reversed card swaps the front and back content of its twin and is otherwise an ordinary card: its own `state`, `due` and history, because knowing a word and producing it are different skills with different forgetting curves.
  - 2. The pair link is recorded on both cards, and each card's screen shows that a twin exists with a link to it; a card with no twin shows nothing.
  - 3. Generation is per card or per deck selection, and the batch case states how many cards will be created and skips any card that already has a twin, listing the skips.
  - 4. A card whose content has no sensible reverse, such as an occlusion card (CRD-005), cannot be reversed, and the action says why instead of producing a nonsense card.
  - 5. Deleting one twin never deletes the other; the survivor's link shows the twin as deleted and offers to clear the link.
  - 6. A test generates a reversed card and asserts both cards exist with the link set and independent state.
  - 7. A test batch-generates and asserts the count, the skips and their list.
  - 8. A test deletes one twin and asserts the survivor shows the deleted state and the clear action.
- **Data:** `cards.twin_id` (`new` column), migration number placeholder.
- **API and events:** `POST /api/cards/:id/reverse`, `POST /api/decks/:id/reverse` (`new`). Events `card.reversed`.
- **UI:** the reverse action, the twin line and the batch confirmation.
- **Repo placement:** core `packages/core/src/cards/reverse.ts` (`new`), tests (`new`).
- **Dependencies:** CRD-001, CRD-005, DKC-001.
- **Acceptance:**
  - [ ] The twin is an ordinary card with independent scheduling.
  - [ ] The link is visible on both sides.
  - [ ] Batch generation states its count and its skips.
  - [ ] Non-reversible cards are refused with a reason.
  - [ ] Deleting one twin never deletes the other.
- **Test plan:** a generation test; a batch test; a refusal test; a deletion test.
- **Sources:** `packages/db/src/schema.ts` read for the `cards` fields a twin shares and keeps separate.
- **Baseline:** `[ ]` no pair link exists.
- **Arabic and RTL:** The twin line is translated; both cards keep their own direction.

### REV-002 Editing a twin offers to carry the edit across, and says when it did not

- **Parent / sub-features:** REV-001. Children REV-002.1 (the offer), REV-002.2 (drift).
- **What it does:** When one twin is edited, the owner is offered the mirrored edit on the other; declining is fine, and the pair then shows that the two have drifted.
- **Rules and edge cases:**
  - 1. After an edit that changes a side the twin shares, the editor offers the mirrored change on the twin in one step, with the before and after shown for both cards.
  - 2. The mirrored edit is a normal edit on the twin with its own audit entry (CRD-001), marked as carried from the pair, so the trail shows why the twin changed.
  - 3. Declining leaves the twin unchanged, and both cards then carry a drift marker until one is edited to match or the marker is dismissed, because a quiet divergence is how a deck starts teaching two spellings of one fact.
  - 4. Structural edits that cannot mirror, such as turning one twin into a different card type, clear the pair link with a stated confirm instead of half-mirroring.
  - 5. Suspension and flagging stay per card: suspending or flagging one twin never touches the other, and the twin line says so, because needing a break from one direction says nothing about the other.
  - 6. A test edits one twin and asserts the offer with both befores and afters.
  - 7. A test declines and asserts the drift markers appear and clear on a matching edit.
  - 8. A test changes a twin's type and asserts the link clears with a confirm.
  - 9. A test flags one twin and asserts the other is untouched.
- **Data:** the pair link and a drift marker (`new` columns).
- **API and events:** part of the edit route. Events `card.twin.drifted`, `card.twin.resynced`.
- **UI:** the carry-across offer and the drift marker.
- **Repo placement:** core `packages/core/src/cards/reverse.ts` (`new`), tests (`new`).
- **Dependencies:** REV-001, CRD-001, CRD-007, FLG-001.
- **Acceptance:**
  - [ ] The mirrored edit is offered with both diffs.
  - [ ] A carried edit is audited as carried.
  - [ ] Drift is marked and clearable.
  - [ ] Un-mirroring edits clear the link with a confirm.
  - [ ] Suspension and flags stay per card.
- **Test plan:** an offer test; a drift test; a type-change test; a flag test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pair editing exists.
- **Arabic and RTL:** The offer and marker are translated; the diffs keep each card's direction.

### REV-003 The pair never drills the same fact twice in one session

- **Parent / sub-features:** REV-001. Children REV-003.1 (the rule), REV-003.2 (the exceptions).
- **What it does:** When one twin is graded in a session, the other is buried for the rest of that session, so the answer just seen cannot leak into the next question.
- **Rules and edge cases:**
  - 1. Grading one twin sets the other's `buryUntil` to the session's end (SES-005's mechanism), so the pair never appears twice in one sitting, whichever was due.
  - 2. Both twins due on the same day is normal and allowed: the first graded buries the second to the next day, and the queue shows the burial with its reason like any other.
  - 3. The burial is per session, not per day boundary: a session crossing midnight (TZP-001) still buries to its own end, because the leak is about the sitting, not the clock.
  - 4. In exam simulation mode the pair rule still applies, because a mock that asks both directions of one fact measures nothing about the second.
  - 5. The owner can turn the rule off per deck (DKC-001), and the setting screen states what drilling both directions at once costs, so the choice is informed.
  - 6. A test grades one twin and asserts the other is buried to the session's end.
  - 7. A test with both twins due asserts the second lands on the next day with a stated reason.
  - 8. A test runs a simulation and asserts the pair never co-occurs.
- **Data:** the existing `buryUntil` field; no new rows.
- **API and events:** part of the grading path. No new events.
- **UI:** the burial reason and the per-deck setting.
- **Repo placement:** core `packages/core/src/cards/reverse.ts` (`new`), tests (`new`).
- **Dependencies:** REV-001, SES-001, SES-005, TZP-001, DKC-001.
- **Acceptance:**
  - [ ] Grading one twin buries the other to the session's end.
  - [ ] Both-due days resolve with a stated reason.
  - [ ] The rule is per sitting, not per clock.
  - [ ] Simulations obey the rule.
  - [ ] The per-deck off switch states its cost.
- **Test plan:** a burial test; a both-due test; a midnight test; a simulation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no pair rule exists.
- **Arabic and RTL:** The reason and setting are translated.
