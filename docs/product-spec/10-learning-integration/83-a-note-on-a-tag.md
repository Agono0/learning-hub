# 10.83 A note on a tag

**Status:** reachable - `packages/core/src/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `54342bd4` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns a short free-text note attached to a tag itself: why the tag exists and how it is used. The deck note is DDN-001's family; tags are `cards.tags`' family; the tag list is the browser's (17) family.

Read in the tree before writing:

- Tags are bare strings; nothing describes them. A tag note keeps the convention ("only past-paper questions, never draft cards") where the owner will see it: on the tag.

### TGN-001 A tag carries one short note, shown wherever the tag is managed or hovered

- **Parent / sub-features:** root of 10.83, beside DDN-001 (deck notes). Children TGN-002 (the note in bulk and filtered views), TGN-003 (limits and housekeeping).
- **What it does:** The owner writes a note on a tag from the tag list; it shows in the tag list row and as a hover line wherever the tag appears as a filter.
- **Rules and edge cases:**
  - 1. One note per tag, plain text, capped short (a few hundred characters), because a tag note is a label's subtitle, not a document.
  - 2. The note is metadata, never matched by card search, per the search-separation rule (DDN-003's discipline), because a note saying "deprecated, do not use" must not pull every card under it into a search for "deprecated".
  - 3. The note shows on hover or focus in filter pickers, because that is the moment the owner decides what the tag means, and a note they must navigate to is a note that does not exist.
  - 4. An empty note renders as nothing, per the no-placeholder-nag discipline.
  - 5. A test writes and clears notes and asserts the display points.
- **Data:** a tag-metadata store (`new` table `tag_meta`: workspace, tag, note, timestamps; migration placeholder 073).
- **API and events:** `tag_note_set` mutation. Event `tag.note_changed`.
- **UI:** the tag list row and the hover line.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), the tag list view, tests (`new`).
- **Dependencies:** DDN-001.
- **Acceptance:**
  - [ ] One short note per tag.
  - [ ] Never in card search.
  - [ ] Shown at the decision point.
- **Test plan:** a display-points test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag metadata exists.
- **Arabic and RTL:** The note renders in its own direction.

### TGN-002 Renaming or merging a tag carries the note under DKC-009's rules, and a note left orphaned by the last card's departure is kept but marked

- **Parent / sub-features:** TGN-001. Children TGN-002.1 (note survival), TGN-002.2 (orphans).
- **What it does:** Notes follow their tag through renames and merges; a note whose tag no card still carries stays listed as unused with the fact stated.
- **Rules and edge cases:**
  - 1. A rename moves the note to the new name, per DKC-009 rule 5's one-transaction rename, because the note is about the concept, not the string.
  - 2. A rename onto an existing tag merges the tags under DKC-009's normalization rules; the merge keeps the target tag's note and offers the source's note in the rename confirm for the owner to keep or drop, because two notes cannot occupy one tag and the choice is the owner's.
  - 3. A note on a tag with zero cards stays in the tag list marked "unused", never silently deleted, because a convention note predates its first card and outlives its last, and deleting it with the card is losing the instruction with the inventory.
  - 4. Deleting the note itself is an explicit act, per the everything-is-explicit discipline.
  - 5. A test renames, merges and orphans notes and asserts each rule.
- **Data:** the `tag_meta` rows keyed by workspace and tag name.
- **API and events:** inside the rename and merge paths.
- **UI:** the unused mark in the tag list.
- **Repo placement:** core `packages/core/src/cards.ts` (`new`), tests (`new`).
- **Dependencies:** TGN-001, DKC-009.
- **Acceptance:**
  - [ ] Notes survive renames.
  - [ ] Merge offers the source note.
  - [ ] Orphans kept and marked.
- **Test plan:** a lifecycle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note lifecycle exists.
- **Arabic and RTL:** The unused mark is translated.

### TGN-003 The note rides deck exports as tag metadata and is imported with a stated conflict rule

- **Parent / sub-features:** TGN-001. Children TGN-003.1 (export), TGN-003.2 (import).
- **What it does:** Deck and workspace exports include tag notes in their metadata section; importing notes conflicts resolve as: existing local note wins, stated in the import summary.
- **Rules and edge cases:**
  - 1. Export carries tag notes as a labeled metadata section, per the export family's metadata rules, because conventions are part of the deck's working state.
  - 2. Import keeps the local note when both exist and says so in the summary, per the import family's local-wins rule, because an import that overwrites local curation is a data loss with a progress bar.
  - 3. Imported notes for tags the import introduces land as new notes, because new conventions arriving with new cards is the note's purpose.
  - 4. A test exports and re-imports over an edited local note and asserts the local note survives with the summary line.
- **Data:** the export payload section; no new storage.
- **API and events:** the export and import paths.
- **UI:** the import summary line.
- **Repo placement:** the export and import services, tests (`new`).
- **Dependencies:** TGN-001, CEX-001, IMP-001.
- **Acceptance:**
  - [ ] Exported as metadata.
  - [ ] Local wins on conflict, stated.
  - [ ] New tags' notes land.
- **Test plan:** a conflict test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tag-note export exists.
- **Arabic and RTL:** The summary line is translated.
