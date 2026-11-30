# 10.106 A card's content history

Header: repo read at branch head `8072ba2c` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the record of what a card used to say: past content versions, who changed them and when, and a restore that fixes the words without touching the learning state. Grade undo is SES-004 (`revlog_undos`, schema line 185) and merge undo is UMG-001 (`98-undoing-a-deck-merge.md`); neither records content edits. The editor is `05-card-formats-and-authoring.md`'s family.

Read in the tree before writing:

- `packages/db/src/schema.ts` (line 120 cards) - `updatedAt` is the only trace an edit leaves today.

### CVH-001 Every content edit keeps the version it replaced, listed on the card

- **Parent / sub-features:** 05's family.
- **What it does:** Saving a card's content writes the previous content into a per-card history; the card's detail view lists versions with author and time, newest first.
- **Rules and edge cases:**
  - 1. A version records content, format and the author, never scheduling state, because the history answers "what did this card say," and the memory state is revlog's affair, not the editor's.
  - 2. The list is capped at a stated number per card, oldest dropping off, and the cap is named in the view, because an unbounded history is a storage decision no one made.
  - 3. On a shared deck (DKC-007's family), each subscriber's copy keeps its own history; the publisher's edits arrive as new versions through the channel, so the history reads as one honest timeline of the copy.
  - 4. Deleting the card deletes its history with it (cards `onDelete: cascade`, schema line 120's table), because a ghost history of a deleted card is data kept past its purpose (ACD-001's discipline).
  - 5. A bulk edit (FNR-001's find-and-replace) writes one version per changed card, recorded as the bulk run's, so the history can say "changed by find-and-replace on <date>" instead of pretending a person retyped forty cards.
  - 6. History syncs as card data does (HIS's family), and a conflict resolves as TEO-001's family states: both versions kept, the loser landing in history, never silently dropped.
  - 7. A test covers write-on-edit, the cap, cascade delete and the bulk-edit attribution.
- **Data:** a new migration `0108_card_content_versions`: `cardContentVersions` (id, cardId, authorUserId, contentJson, format, source (`edit`, `bulk`, `channel`), createdAt).
- **API and events:** the card save path writes the prior version; event `card.version.recorded`.
- **UI:** a versions section on the card detail with author, time and source.
- **Repo placement:** the save path (`apps/web`, `edit`), the version writer with the card store (`packages/core/src/`, `new`), the migration with the others.
- **Dependencies:** 05's family; FNR-001; DKC-007's family; HIS's family; TEO-001's family.
- **Acceptance:**
  - [ ] Every edit leaves a version; the cap holds; delete cascades; bulk edits are attributed.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no content-version table exists; `updatedAt` is the only trace.
- **Arabic and RTL:** the versions list mirrors; stored content keeps its own direction per version.

### CVH-002 Restoring an old version changes the words, never the memory

- **Parent / sub-features:** CVH-001.
- **What it does:** A version can be restored: the card's content becomes the old version's content, the current content becomes a new history entry, and scheduling state is untouched.
- **Rules and edge cases:**
  - 1. Restore is an edit, not time travel: the restore itself is recorded as a version sourced `restore`, because a history that hides its own rewinds is a forgery.
  - 2. Stability, difficulty and due date survive a restore exactly as they survive any content edit (01's rule: wording changes do not reset memory), and the confirm says so, because the learner must know the streak is safe.
  - 3. A restore on a subscribed copy stays local; it never flows back to the publisher, matching DKC-007's copy-is-yours rule.
  - 4. A test covers restore-keeps-scheduling and the restore's own history entry.
- **Data:** none.
- **API and events:** `POST /api/cards/:id/restore-version` (`new`); event `card.version.restored`.
- **UI:** a restore action per version with the confirm.
- **Repo placement:** with CVH-001.
- **Dependencies:** CVH-001; 01's update rules; DKC-007's family.
- **Acceptance:**
  - [ ] Restore changes content only, records itself, and never touches scheduling.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the confirm localizes.
