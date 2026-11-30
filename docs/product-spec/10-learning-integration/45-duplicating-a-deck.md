# 10.45 Duplicating a deck

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns "make me a copy of this deck": one action, stated choices, no shared fate between the two decks. Decks are `06-decks-hierarchy-and-settings.md` (DKC-001); moving and copying individual cards is `44-moving-and-copying-cards-between-decks.md` (MVC-001, MVC-002); the `sourceKey` rewriting precedent is DKC-007 rule 7.

Read in the tree before writing:

- `decks` holds the settings (`desiredRetention`, `delayedFeedback`, `fsrsWeights` and the DKC-004 intake fields), so a duplicate copies the deck row's settings unless the owner says otherwise.
- `cards.sourceKey` is unique (`cards_source_key_idx`); every copied card gets a rewritten key per MVC-002's copy-scope pattern.
- Starter-deck install (DKC-008) already proves the copy-into-new-deck shape; this file is the same shape aimed at the owner's own decks.

### DUP-001 Duplicating is one action with two stated choices

- **Parent / sub-features:** root of 10.45. Children DUP-002 (what comes along), DUP-003 (independence after the copy).
- **What it does:** From the deck's menu, the owner duplicates the deck; the dialog asks two things, the new deck's name and whether to include scheduling state, and says what each choice means.
- **Rules and edge cases:**
  - 1. The default name is the deck's name with a stated suffix, and a name that clashes with an existing deck is refused with the name in the message, matching the deck-name rule (DKC-001's family).
  - 2. The state choice is stated plainly: fresh start, the copy's cards are all new, or keep state, the copy carries each card's scheduling state. The default is fresh start, because the common case is a variant to study differently, not a backup.
  - 3. The dialog says the copy is independent from the moment it exists: edits, deletions and imports on one never touch the other.
  - 4. A paused deck (SZN-001's family) duplicates as unpaused unless the owner ticks otherwise, because a copy made to be studied should not arrive asleep; the dialog says so.
  - 5. Duplicating a large deck runs as a background job with progress (the export pattern, XAR-001's family), and the new deck appears when complete, never half-filled.
  - 6. A test duplicates with each state choice and asserts card state matches the choice.
  - 7. A test duplicates with a clashing name and asserts the refusal names it.
  - 8. A test duplicates a paused deck and asserts the default unpaused copy.
- **Data:** no new tables; new `decks` and `cards` rows with rewritten `sourceKey` values.
- **API and events:** `POST /api/decks/:id/duplicate` (`new`). Events `deck.duplicated` with both deck ids and the choices.
- **UI:** the duplicate dialog with the name field and the state choice.
- **Repo placement:** core `packages/core/src/decks/duplicate.ts` (`new`), handler (`new`), tests (`new`).
- **Dependencies:** DKC-001, DKC-004, DKC-007, MVC-002.
- **Acceptance:**
  - [ ] Default name with suffix; clashes refused with the name.
  - [ ] State choice stated, fresh start default.
  - [ ] Independence stated at copy time.
  - [ ] Paused decks copy unpaused by default, stated.
  - [ ] Large copies run in the background and appear complete.
- **Test plan:** a state-choice test; a name-clash test; a paused-default test.
- **Sources:** our design; the decks schema was read in the tree.
- **Baseline:** `[ ]` no duplicate action exists.
- **Arabic and RTL:** The dialog is translated; the suffix follows the locale's convention.

### DUP-002 Settings, media, tags and structure come along; history follows the state choice

- **Parent / sub-features:** DUP-001. Children DUP-002.1 (the manifest), DUP-002.2 (media).
- **What it does:** The copy carries the deck's settings, its cards with content and tags, its media references and its parent place in the tree; review history comes only with the keep-state choice.
- **Rules and edge cases:**
  - 1. Settings copy wholesale: retention target, feedback delay, weights, intake order and grading scale, because a copy that silently reverts to defaults is a settings bug wearing a helpful face.
  - 2. `revlog` rows are written for the copy's cards only under keep state, and the copy's first `revlog` entry marks the duplication, so a later "why is this card due" (DBG-001's family) has a truthful first page.
  - 3. Media is referenced, not duplicated (MVC-002's rule), so a copy of a media-heavy deck adds no bytes.
  - 4. The copy lands next to the original in the deck tree, and duplicating a child deck keeps it a child of the same parent, because structure is part of what "a copy" means.
  - 5. Card-level media notes (CRP annotations) copy with the card content, since they are part of the content.
  - 6. A test duplicates and asserts settings, tree place, tags and annotations all match the original.
  - 7. A test asserts media rows are shared and byte counts do not change.
  - 8. A test with keep state asserts the marker entry opens the copy's history.
- **Data:** the new rows (DUP-001).
- **API and events:** part of DUP-001's route. No new events.
- **UI:** none beyond DUP-001's dialog.
- **Repo placement:** core `packages/core/src/decks/duplicate.ts` (`new`), tests (`new`).
- **Dependencies:** DUP-001, MVC-002, CRP-001, DBG-001.
- **Acceptance:**
  - [ ] Settings copy wholesale.
  - [ ] History follows the state choice, with a marker entry.
  - [ ] Media referenced, not duplicated.
  - [ ] Tree place is preserved.
- **Test plan:** a settings-and-structure test; a media test; a marker test.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy semantics exist.
- **Arabic and RTL:** No user-facing text beyond DUP-001.

### DUP-003 The two decks are independent, and nothing pretends otherwise

- **Parent / sub-features:** DUP-001. Children DUP-003.1 (no link), DUP-003.2 (the report).
- **What it does:** After duplication no sync, link or "original" pointer ties the decks; the report says what was made, and later source re-imports update only the deck that source made.
- **Rules and edge cases:**
  - 1. There is no link row: the copy is not a fork that tracks, because a tracking fork is a promise to merge later, and merging study state is a lie the spec refuses to tell.
  - 2. The original keeps its `sourceKey` values; the copy's are rewritten with the duplication scope (MVC-002), so a source update (DKC-007's re-import, or 28-deck-updates-from-a-source) lands only on the original.
  - 3. The completion report names the new deck, the card count, the media count and the state choice, and links to the new deck, so the owner lands somewhere useful.
  - 4. Deleting either deck is ordinary deletion (cascade) with no warning about the other, because there is nothing to warn about.
  - 5. A duplicated deck can itself be duplicated; the scope prefix chains, and the key stays unique by construction.
  - 6. A test re-imports the original's source and asserts the copy is untouched.
  - 7. A test duplicates a duplicate and asserts key uniqueness holds.
  - 8. A test deletes the original and asserts the copy is unaffected.
- **Data:** the new rows (DUP-001).
- **API and events:** part of DUP-001's route. No new events.
- **UI:** the completion report.
- **Repo placement:** core `packages/core/src/decks/duplicate.ts` (`new`), tests (`new`).
- **Dependencies:** DUP-001, DUP-002, DKC-007.
- **Acceptance:**
  - [ ] No link or tracking between the decks.
  - [ ] Source re-imports hit only the original.
  - [ ] The report names deck, counts and choice.
  - [ ] Either deck deletes ordinarily.
  - [ ] Chained duplication keeps keys unique.
- **Test plan:** a re-import isolation test; a chained-duplicate test; a delete test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duplication exists.
- **Arabic and RTL:** The report is translated; counts use the locale's digits.
