# 09.29 Two members editing one deck

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`decks` and card tables), `packages/core/src/collaborative/` (the turn engine, not an editor transport), COL-011 (database multi-user edits), COL-160 to COL-165 (shared decks and assignments), COL-019 (convergence test harness), HIS-023 (version authors and attribution). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Pages have a merge model. Decks have cards, and a card is a small object two people can edit at once without either noticing. Nothing today states what happens when a deck is open in two hands. These entries state the unit of editing, the lock, the conflict and what a study session sees when the deck changes underneath it.

### COL-320 What a member edits when two are editing a deck

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-320.1 to COL-320.3
- **What it does:** Fixes the unit of concurrent editing as one card, so two members on different cards never block each other.
- **Rules and edge cases:**
  1. The unit is a card; two members editing different cards both save without a lock.
  2. Two members editing the same card: the first save holds the card, and the second is offered the choice to replace, keep both as two cards, or cancel.
  3. Adding a card and reordering cards are separate operations from editing a card's text.
  4. A card move is applied to the deck order, and two concurrent moves of the same card keep the later order rather than duplicating the card.
  5. A deck-level field (title, description) follows the page rule for fields: last write wins per field with a conflict record (HIS-260).
  6. A member editing a card the deck owner deleted sees a clear notice and their text is kept as a draft.
  7. The deck shows how many members are editing it, as a count, without a presence list (COL-292 batching applies).
  8. A test asserts two cards save concurrently without a lock and that one card produces the three-way choice.
- **Data:** card rows gain `version` and `edited_by`; deck order stored as card positions; migration: new migration, number assigned at implementation.
- **API and events:** `PATCH /api/decks/:id/cards/:cardId` with an expected version; events `deck.card_updated`, `deck.conflict`.
- **UI:** card editor with the three-way choice dialog on conflict; a count of editors in the deck header.
- **Repo placement:** `packages/core/src/decks/collab.ts` (new); `packages/db/src/schema.ts`; handler under `apps/web/src/server/handlers/decks/`; components in `apps/web/src/components/decks/` (new).
- **Dependencies:** COL-011, COL-160, COL-019, HIS-260.
- **Acceptance:**
  - [ ] Different cards save concurrently without a lock.
  - [ ] Same card produces exactly three options.
  - [ ] A concurrent move does not duplicate a card.
  - [ ] A deleted card leaves the editor's text as a draft.
- **Test plan:** concurrency tests with two writers; a move test; a deleted-card test; a convergence check using the existing harness pattern.
- **Sources:** none external.
- **Baseline:** [~] Cards are rows with an update path; there is no version check, no conflict choice and no editor count.
- **Arabic and RTL:** The three options are Arabic-ready labels; card text keeps its own direction and the dialog mirrors in RTL.

### COL-321 A card that someone else is typing in

- **Parent / sub-features:** parent COL-320, children COL-321.1 to COL-321.2
- **What it does:** Shows a soft hold on a card another member has open and unsaved, so two people rarely reach the conflict at all.
- **Rules and edge cases:**
  1. Opening a card editor publishes a hold for that card with the member's display name and a 60-second lease, renewed while typing (proposal).
  2. A second member sees the hold as one line naming the holder, and can still open the card read-only.
  3. The hold expires on its own and is never left behind by a closed tab.
  4. A hold never blocks a save; it is a hint, and the conflict choice is the enforcement.
  5. A member can take over a card after the hold expires, and the takeover is not announced to anyone.
  6. Holds are dropped in the minimal traffic mode (COL-290), where the count replaces them.
  7. A test asserts the lease expiry, the read-only view for the second member and that no save is blocked.
- **Data:** holds in memory on the server with a lease; no table.
- **API and events:** hold messages on the existing websocket; no new event.
- **UI:** one line naming the holder; the editor opens read-only for the second member.
- **Repo placement:** `packages/core/src/decks/holds.ts` (new); worker hold handling in `apps/worker/src/study-room.ts` pattern or a new room module.
- **Dependencies:** COL-320, COL-292, COL-002.
- **Acceptance:**
  - [ ] A hold has a 60-second lease renewed while typing.
  - [ ] A hold never blocks a save.
  - [ ] An expired hold lets another member edit.
  - [ ] Minimal mode shows the count instead.
- **Test plan:** lease tests with a fake clock; a no-block test; a takeover test.
- **Sources:** none external; the 60-second lease is our proposal.
- **Baseline:** [ ] No hold exists for a card.
- **Arabic and RTL:** The holder line is Arabic-ready with the name keeping its own direction.

### COL-322 Reviewing a shared deck

- **Parent / sub-features:** parent COL-320, children COL-322.1 to COL-322.2
- **What it does:** Gives a deck one review state per card set, so a group can agree a deck is ready before a session uses it.
- **Rules and edge cases:**
  1. A deck review covers a set of cards, chosen as all cards or a tag, and has states `open`, `approved`, `changes-requested`.
  2. A reviewer leaves a note per card, which is a comment anchored to that card rather than a new thread type.
  3. Approving a deck review records the reviewer and the time and does not freeze the deck.
  4. A card edited after approval marks the review as out of date, without changing its state.
  5. A member cannot approve their own deck; an owner can approve a deck another member authored.
  6. A review request routes to the reviewer as an assignment (COL-036), not as a notification class of its own.
  7. A test asserts self-approval is refused and that a later edit marks the review out of date.
- **Data:** `deck_reviews` (id, deck_id, scope, state, reviewer, requested_by, at, decided_at); migration: new migration, number assigned at implementation.
- **API and events:** `POST /api/decks/:id/reviews`; events `deck.review_requested`, `deck.review_decided`.
- **UI:** review panel listing cards with notes and the approve or request-changes actions.
- **Repo placement:** `packages/core/src/decks/reviews.ts` (new); handler under `apps/web/src/server/handlers/decks/`; component `apps/web/src/components/decks/DeckReview.tsx` (new).
- **Dependencies:** COL-320, COL-036, COL-022, COL-163.
- **Acceptance:**
  - [ ] Self-approval is refused.
  - [ ] Approval does not freeze the deck.
  - [ ] A later edit marks the review out of date.
  - [ ] The request routes as an assignment.
- **Test plan:** unit tests per state; a self-approval test; an out-of-date test.
- **Sources:** none external.
- **Baseline:** [ ] No deck review exists; reviewing a shared deck's content is described only as a reading pass (COL-163).
- **Arabic and RTL:** State labels and the approve action are Arabic-ready; card notes keep their own direction.

### COL-323 A study session while the deck changes

- **Parent / sub-features:** parent COL-320, children COL-323.1 to COL-323.2
- **What it does:** States what a running study session uses when a card it has not reached yet is edited or deleted.
- **Rules and edge cases:**
  1. A session reads the deck once at start and keeps that set for the session's length, so no card appears mid-session.
  2. An edit to a card already answered does not change the recorded answer.
  3. An edit to a card not yet reached is not shown until the next session; the session shows the set it started with.
  4. A card deleted during a session is skipped if not yet reached, and its recorded answer, if any, stays in the session record.
  5. A card added during a session is not shown in that session.
  6. A session that started from an older deck version states that version in its record (HIS-020 pattern).
  7. A test asserts an edit mid-session does not change the running set and that a deleted unreached card is skipped.
- **Data:** session records store the deck version or card set id; no new table.
- **API and events:** session start reads and pins the set; no new event.
- **UI:** session header states the set it is using when it differs from the current deck.
- **Repo placement:** `packages/core/src/decks/session-set.ts` (new); session code in `apps/web/src/components/` and the worker room path.
- **Dependencies:** COL-320, COL-164, HIS-190.
- **Acceptance:**
  - [ ] The set is pinned at session start.
  - [ ] A mid-session edit does not change the set.
  - [ ] A deleted unreached card is skipped.
  - [ ] A divergent set is stated in the header.
- **Test plan:** unit tests with edits during a session; a delete test; a header test.
- **Sources:** none external.
- **Baseline:** [ ] A session reads the deck live, so edits mid-session can change what is shown.
- **Arabic and RTL:** The header sentence is Arabic-ready; card text keeps its own direction.

### COL-324 When two members disagree about a card

- **Parent / sub-features:** parent COL-320, children COL-324.1 to COL-324.2
- **What it does:** Turns a card conflict into a record the group can see, rather than a private choice that silently drops one version.
- **Rules and edge cases:**
  1. A card conflict writes a record with both texts, both authors and the choice made (HIS-260 pattern).
  2. Keeping both as two cards names them with a suffix that states the author, so a reader can tell them apart.
  3. Replacing keeps the other version in the deck's history as a card version, restorable (HIS-021).
  4. A conflict record is visible to the deck's editors in the deck's history panel.
  5. The member who lost the choice is told once, with a link to the record.
  6. A conflict on a card in a deck with no other editor still records, because the same member may have two devices (COL-016).
  7. A test asserts the record holds both texts and that a replace keeps the other version restorable.
- **Data:** card versions plus the conflict record; no new table.
- **API and events:** written in the card save path; event `deck.conflict_recorded`.
- **UI:** conflict rows in the deck history panel with both texts and the choice.
- **Repo placement:** `packages/core/src/decks/conflicts.ts` (new); handler under `apps/web/src/server/handlers/decks/`.
- **Dependencies:** COL-320, HIS-260, HIS-021, COL-016.
- **Acceptance:**
  - [ ] The record holds both texts and both authors.
  - [ ] Keeping both names each card by author.
  - [ ] A replace keeps the other version restorable.
  - [ ] The loser is told once.
- **Test plan:** unit tests per choice; a record-content test; a notification-count test.
- **Sources:** none external.
- **Baseline:** [ ] Card edits overwrite with no record and no version.
- **Arabic and RTL:** The author suffix is Arabic-ready and keeps the name's own direction; both texts keep their own direction.

### COL-325 Who wrote which card

- **Parent / sub-features:** parent COL-320, children COL-325.1 to COL-325.2
- **What it does:** Shows the author of each card and the last editor when they differ, so a group deck keeps its attribution.
- **Rules and edge cases:**
  1. A card stores its author and its last editor separately.
  2. The card list shows the author in a compact form and the last editor on hover or focus, not both in every row.
  3. An import into a deck records the importing member as author with an import marker (HIS-180).
  4. An assistant-written card records the member who asked and an assistant marker (COL-047).
  5. A copied deck keeps the original authors and records the copier as the deck's creator (COL-145).
  6. A departed member's name stays on their cards, marked as a former member (HIS-294).
  7. A test asserts author and last editor are stored separately and that a copy keeps original authors.
- **Data:** `author_id`, `last_editor_id` on cards; no new table.
- **API and events:** written on every card save; no new event.
- **UI:** compact author label with the last editor on focus.
- **Repo placement:** `packages/core/src/decks/attribution.ts` (new); card list component in `apps/web/src/components/decks/`.
- **Dependencies:** COL-320, COL-145, COL-047, HIS-294.
- **Acceptance:**
  - [ ] Author and last editor are separate.
  - [ ] A copy keeps original authors.
  - [ ] Imported and assistant cards are marked.
  - [ ] A departed author is marked as a former member.
- **Test plan:** unit tests per case; a copy test; a marker test.
- **Sources:** none external.
- **Baseline:** [~] Cards have no author column; only the deck has an owner.
- **Arabic and RTL:** The former-member and assistant markers are Arabic-ready; names keep their own direction.
