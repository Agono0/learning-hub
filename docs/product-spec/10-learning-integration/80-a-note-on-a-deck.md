# 10.80 A note on a deck

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the deck's own free-text note: what it is for, where it shows, and what it never does. Deck settings are DKC-002's family; card notes are the personal-note family's (47 in this folder); shared decks are DKC-003's family.

Read in the tree before writing:

- `decks` (line 93) carries settings and no description column; cards carry personal notes. A deck-level note is the place for "why this deck exists and how to use it", and it travels with shares.

### DDN-001 A deck carries one plain-text note, editable from its page, shown where the deck is introduced

- **Parent / sub-features:** root of 10.80, beside DKC-002. Children DDN-002 (the note in shared decks), DDN-003 (search and limits).
- **What it does:** The owner writes a note on the deck (plain text, stated length cap); it shows on the deck page and in the deck list's detail.
- **Rules and edge cases:**
  - 1. Plain text with a stated cap (a few thousand characters), no rich formatting, because a deck note is a sticky note, not a document, and formatting invites a second content system on the deck.
  - 2. The note is the deck's, not synced to cards: editing it touches nothing else, per the single-purpose discipline, because a note with side effects is a note nobody edits confidently.
  - 3. An empty note renders as nothing, never a placeholder nag, because "add a note" prompts on every deck are a todo list the owner never asked for.
  - 4. The note edits in place on the deck page with an ordinary save, because a note hidden three screens deep in settings is a note nobody writes.
  - 5. A test writes, edits and clears a note and asserts the states.
- **Data:** `decks.note` (`new` column, migration placeholder 069).
- **API and events:** the deck settings write path. Event `deck.note_changed`.
- **UI:** the note on the deck page and the list detail.
- **Repo placement:** core `packages/core/src/decks.ts` (`new`), the deck views, tests (`new`).
- **Dependencies:** DKC-002.
- **Acceptance:**
  - [ ] Plain text, capped.
  - [ ] No side effects.
  - [ ] Empty renders as nothing.
- **Test plan:** a write-edit-clear test.
- **Sources:** our design.
- **Baseline:** `[ ]` `decks` has no note column.
- **Arabic and RTL:** The note renders in the owner's direction with the page.

### DDN-002 The note travels with a shared deck, marked as the author's words, and the receiver can keep or replace it

- **Parent / sub-features:** DDN-001. Children DDN-002.1 (the share behavior), DDN-002.2 (the receiver's note).
- **What it does:** When a deck is shared (DKC-003's family), the note ships with it labeled as the author's; on install the receiver keeps it as their own editable copy.
- **Rules and edge cases:**
  - 1. The note ships as-is with the author's name attached in the share preview, because stripping authorship from published text is how attribution dies, and the preview family's honesty rules cover the rest.
  - 2. On install the note becomes the receiver's own copy: they can edit or clear it freely, and their edits never flow back, per the share family's no-upstream rule, because the receiver's deck is theirs now.
  - 3. A share update from the author never overwrites the receiver's edited note, per the update family's conflict rules, because the author's words arriving over the receiver's edits is exactly the overwrite the share conflict rules exist to prevent.
  - 4. The note is excluded from any "what changed" share diff unless it changed on the author's side and the receiver never touched it, stated plainly, because diffing prose nobody curates is noise.
  - 5. A test shares, edits on the receiver side, updates the share, and asserts the receiver's note survives.
- **Data:** no new storage; the note rides the share payload.
- **API and events:** the share and install paths.
- **UI:** the share preview and the installed note.
- **Repo placement:** the share channel beside DKC-003's family, tests (`new`).
- **Dependencies:** DDN-001, DKC-003.
- **Acceptance:**
  - [ ] Ships with attribution.
  - [ ] Receiver's copy, freely editable.
  - [ ] Updates never overwrite.
- **Test plan:** a share-update-conflict test.
- **Sources:** our design.
- **Baseline:** `[ ]` shares carry no note.
- **Arabic and RTL:** Attribution renders in the share preview's direction rules.

### DDN-003 The note is searchable as deck text, never as card content, and stays out of every count

- **Parent / sub-features:** DDN-001. Children DDN-003.1 (search), DDN-003.2 (exclusions).
- **What it does:** Deck search matches the note; the note never enters card search, export content, or any statistic.
- **Rules and edge cases:**
  - 1. Deck-level search (the deck list's filter) matches name and note, because the note is where owners write "old syllabus, archived 2025" and then need to find it.
  - 2. Card search never matches the note, per the search family's separation rule, because a deck note saying "these are all wrong, redo" must not surface every card in the deck as a match for "wrong".
  - 3. The note exports with the deck's metadata in deck exports (the CSV family's header rules) as one labeled field, because it is the deck's metadata and exports are where metadata belongs.
  - 4. No statistic counts it, because prose is not a metric.
  - 5. A test searches the deck list by note text and asserts card search does not match it.
- **Data:** no new storage.
- **API and events:** the search and export read paths.
- **UI:** the search behavior.
- **Repo placement:** the search and export paths, tests (`new`).
- **Dependencies:** DDN-001, DKC-008.
- **Acceptance:**
  - [ ] Deck search matches.
  - [ ] Card search never does.
  - [ ] Exports carry it as metadata.
- **Test plan:** a search-separation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note search behavior exists.
- **Arabic and RTL:** Search matches Arabic text as any text.
