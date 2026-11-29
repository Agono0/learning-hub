# 10.28 A deck that keeps arriving from a source

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a deck that came from somewhere else and gets updated: a shared deck, a course's deck, or an import that is repeated. It states how an update merges without losing the learner's own edits and reviews. Deck export and share are `06-decks-hierarchy-and-settings.md` (DKC-007); import identity is `23-importing-from-other-apps.md` (OIM-001); the source-key rule is `cards.sourceKey` in `packages/db/src/schema.ts`; note drift is `01-notes-to-learning.md` (LRN-009).

Read in the tree before writing:

- `packages/db/src/schema.ts`: `cards.sourceKey` is unique with `cards_source_key_idx`, which is the only stable identity an arriving card can have; a card with no `sourceKey` cannot be matched to an update at all.
- `revlog` hangs off `cardId`, so an update must keep the card row rather than replacing it, or the learner's history for that card is lost (the same rule CFM-001 states for a format change).
- `06-decks-hierarchy-and-settings.md` DKC-007 shares a deck as a file; there is no subscription, feed or remote source concept in the tree.
- Nothing in the schema records which cards a learner has edited, so "the learner changed this card" is a fact this file has to create.

### DSB-001 An update matches cards by source key and never replaces the row

- **Parent / sub-features:** root of 10.28. Children DSB-002 (learner edits), DSB-003 (removals).
- **What it does:** When a deck's source publishes an update, arriving cards are matched to existing cards by their source key, and a match updates content in place while keeping the card's reviews and schedule.
- **Rules and edge cases:**
  - 1. The match key is `sourceKey` and nothing else: not the card text, not the position in the deck, not the creation order.
  - 2. A matched card keeps its `cardId`, its `revlog` rows and its `due`; only content fields are updated.
  - 3. An arriving card with no match is created, and a card in the deck with no arrival is left alone until DSB-003 decides what to do with it.
  - 4. An arriving card whose content is identical to the existing one is a no-op and is counted as unchanged rather than as an update.
  - 5. A source that changes a card's format is treated as a format change on the same row, and the conversion rules apply (CFM-001), including the refusal when the new content does not validate.
  - 6. A card the learner created themselves has no source key and is never touched by an update.
  - 7. The update is previewed before it is applied, with counts for new, updated, unchanged and conflicting, and nothing is written until the learner confirms.
  - 8. A test applies an update that changes one card's text and asserts the card id, due date and review count are unchanged.
  - 9. A test asserts an identical arrival counts as unchanged and writes nothing.
  - 10. A test asserts a learner-created card is never modified.
- **Data:** `decks.source_ref` (`new`), `cards.source_key` (exists) and a per-card `learner_edited` flag (`new`).
- **API and events:** `POST /api/decks/:id/update/preview` and `/apply` (`new`). Events `deck.update_previewed`, `deck.updated`.
- **UI:** the update preview and its counts.
- **Repo placement:** core `packages/core/src/decks/update.ts` (`new`), tests (`new`).
- **Dependencies:** DKC-007, OIM-001, CFM-001, SCH-011.
- **Acceptance:**
  - [ ] Matching is by `sourceKey` only.
  - [ ] A matched card keeps id, reviews and due date.
  - [ ] An identical arrival is a counted no-op.
  - [ ] A format change on arrival follows the conversion rules.
  - [ ] A learner-created card is never touched.
- **Test plan:** a matched-update test; a no-op test; a learner-card test; a preview-writes-nothing test.
- **Sources:** our design; the unique index is read from `packages/db/src/schema.ts`.
- **Baseline:** `[~]` `sourceKey` exists; there is no update path.
- **Arabic and RTL:** The preview table is translated and mirrors; card text keeps its own direction.

### DSB-002 A learner's own edit wins, and the conflict is shown once

- **Parent / sub-features:** DSB-001. Children DSB-002.1 (detection), DSB-002.2 (resolution).
- **What it does:** When the learner has edited a card that an update also changes, the learner's version is kept, the incoming version is offered, and the conflict is shown once rather than on every update.
- **Rules and edge cases:**
  - 1. An edit made by the learner sets `learner_edited` on the card, and any later update that would change that card's content is a conflict rather than a silent overwrite.
  - 2. The learner's content is kept by default; the incoming content is stored as a proposed change with the update's identity, and the card shows that a proposal exists.
  - 3. The learner can accept the proposal, keep their own version and mark the card as deliberately diverged, or edit into a third version; each choice is recorded.
  - 4. Marking a card as diverged stops future updates from proposing changes to it, and the card shows that it is diverged, so the choice is visible rather than a hidden setting.
  - 5. Accepting a proposal does not change the card's schedule or reviews, only its content.
  - 6. A conflict is shown once per update, not once per session, and the count of unresolved proposals is visible on the deck.
  - 7. A test edits a card, applies an update that changes it, and asserts the learner's content survives and a proposal exists.
  - 8. A test marks a card diverged and asserts a later update proposes nothing for it.
  - 9. A test accepts a proposal and asserts content changed while due date and review count did not.
- **Data:** `card_update_proposals(id, card_id, deck_update_id, content JSON, created_at, resolved_at, resolution)` (`new`), and `cards.learner_edited` (`new`).
- **API and events:** `POST /api/cards/:id/proposal/accept|diverge` (`new`). Events `card.proposal_created`, `card.proposal_resolved`.
- **UI:** the proposal marker on the card and the deck's unresolved count.
- **Repo placement:** core `packages/core/src/decks/update.ts` (`new`), tests (`new`).
- **Dependencies:** DSB-001, CFM-001, SES-003.
- **Acceptance:**
  - [ ] A learner edit makes later updates a conflict.
  - [ ] The learner's content is kept by default.
  - [ ] Three resolutions are offered and each is recorded.
  - [ ] A diverged card gets no future proposals and is marked.
  - [ ] Accepting changes content only.
- **Test plan:** a conflict test; a diverge test; an accept test; a count-visible test.
- **Sources:** our design.
- **Baseline:** `[ ]` no edit tracking or proposals exist.
- **Arabic and RTL:** The proposal view keeps both versions' direction; the marker is a translated phrase.

### DSB-003 A card the source removed is archived, not deleted

- **Parent / sub-features:** DSB-001. Children DSB-003.1 (removal), DSB-003.2 (reinstatement).
- **What it does:** When an update no longer contains a card that came from that source, the card is archived with its history rather than deleted, and it comes back if the source contains it again.
- **Rules and edge cases:**
  - 1. Removal archives the card: it leaves the queue and the deck's counts, and keeps its reviews and its content.
  - 2. An archived card is listed in the deck's archive with the update that removed it, so a learner can see why a card stopped appearing.
  - 3. A learner can restore an archived card to the deck; restoring keeps its reviews and marks it as restored, and a later update does not re-archive it without a new removal.
  - 4. A card that reappears in the source while archived is reinstated automatically with its history intact, and the reinstatement is reported in the update's counts.
  - 5. A card the learner created is never archived by an update.
  - 6. Archiving is not deletion, and nothing in this path touches `revlog` (the append-only rule).
  - 7. A test removes a card via an update and asserts it is archived with its reviews and absent from the queue.
  - 8. A test reinstates it from the source and asserts it returns with the same reviews.
  - 9. A test restores it by hand and asserts a later update does not re-archive it without a new removal.
- **Data:** `cards.archived_at`, `cards.archived_by_update` (`new`).
- **API and events:** `POST /api/cards/:id/restore` (`new`). Events `card.archived`, `card.reinstated`.
- **UI:** the deck archive list and the restore action.
- **Repo placement:** core `packages/core/src/decks/update.ts` (`new`), tests (`new`).
- **Dependencies:** DSB-001, SCH-010, LRN-013.
- **Acceptance:**
  - [ ] Removal archives and keeps reviews.
  - [ ] The archive names the update that removed the card.
  - [ ] A manual restore survives later updates.
  - [ ] A reappearing source card is reinstated with history.
  - [ ] A learner-created card is never archived by an update.
- **Test plan:** a removal test; a reinstatement test; a manual-restore test; a learner-card test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archive state exists.
- **Arabic and RTL:** The archive list is translated and mirrors.
