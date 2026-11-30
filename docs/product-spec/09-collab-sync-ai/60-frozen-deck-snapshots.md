# 09.60 Frozen deck snapshots

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (decks) and `packages/core/src/share-channels/engine.ts` (versions per manifest, per-version checksum). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. An owner can freeze a deck as a read-only version for a class while editing the live deck.

### COL-630 Taking a snapshot

- **Parent / sub-features:** parent COL-165, children COL-630.1 to COL-630.2
- **What it does:** Freezes the current cards of a deck as a named read-only version.
- **Rules and edge cases:**
  1. Owners and editors can take a snapshot with a name of at most 80 characters (proposal).
  2. A snapshot copies card text and order, not member study state.
  3. A deck holds at most 20 snapshots (proposal).
  4. A snapshot cannot be edited, only deleted.
  5. Taking one does not change the live deck.
  6. A test asserts the name limit and the read-only rule.
- **Data:** snapshot rows; new migration, number assigned at implementation.
- **API and events:** `POST /api/decks/:id/snapshots`; event `snapshot.created`.
- **UI:** a snapshots tab on the deck.
- **Repo placement:** `packages/core/src/decks/snapshot.ts` (new).
- **Dependencies:** COL-165, HIS-500
- **Acceptance:**
  - [ ] N
  - [ ] a
  - [ ] m
  - [ ] e
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] p
  - [ ]
  - [ ] 8
  - [ ] 0
  - [ ] ;
  - [ ]
  - [ ] c
  - [ ] a
  - [ ] p
  - [ ]
  - [ ] o
  - [ ] f
  - [ ]
  - [ ] 2
  - [ ] 0
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] a
  - [ ] d
  - [ ] -
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot exists; the share engine versions manifests only.
- **Arabic and RTL:** Names keep their own direction.

### COL-631 Sharing a snapshot

- **Parent / sub-features:** parent COL-630, children COL-631.1 to COL-631.2
- **What it does:** States who can open a snapshot.
- **Rules and edge cases:**
  1. A snapshot is shared with the same members as the deck unless limited.
  2. An owner can share one snapshot by link as read-only (COL-034).
  3. A link to a snapshot never reveals the live deck.
  4. Revoking the link ends access at once.
  5. Members studying a snapshot keep their own schedule for it.
  6. A test asserts the live deck is not reachable from a snapshot link.
- **Data:** link rows reference snapshot ids.
- **API and events:** `POST /api/snapshots/:id/links`.
- **UI:** a share action per snapshot.
- **Repo placement:** `packages/core/src/decks/snapshot-share.ts` (new).
- **Dependencies:** COL-630, COL-034
- **Acceptance:**
  - [ ] L
  - [ ] i
  - [ ] n
  - [ ] k
  - [ ] s
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] a
  - [ ] c
  - [ ] h
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ]
  - [ ] t
  - [ ] h
  - [ ] e
  - [ ]
  - [ ] s
  - [ ] n
  - [ ] a
  - [ ] p
  - [ ] s
  - [ ] h
  - [ ] o
  - [ ] t
  - [ ] ;
  - [ ]
  - [ ] r
  - [ ] e
  - [ ] v
  - [ ] o
  - [ ] k
  - [ ] e
  - [ ]
  - [ ] i
  - [ ] s
  - [ ]
  - [ ] i
  - [ ] m
  - [ ] m
  - [ ] e
  - [ ] d
  - [ ] i
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot link exists.
- **Arabic and RTL:** None.

### COL-632 Study state on a snapshot

- **Parent / sub-features:** parent COL-630, children COL-632.1 to COL-632.2
- **What it does:** States how reviews on a snapshot behave.
- **Rules and edge cases:**
  1. A snapshot has its own schedule per member, separate from the live deck.
  2. Reviews on a snapshot never change the live deck's schedule.
  3. Totals for a class show per snapshot.
  4. A member can copy their snapshot schedule to the live deck once, with a confirm.
  5. Deleting a snapshot deletes its schedules after a 30-day trash (proposal).
  6. A test asserts the separation.
- **Data:** per-snapshot schedule rows.
- **API and events:** none.
- **UI:** a copy-schedule action.
- **Repo placement:** `packages/core/src/decks/snapshot-study.ts` (new).
- **Dependencies:** COL-630, HIS-532
- **Acceptance:**
  - [ ] S
  - [ ] c
  - [ ] h
  - [ ] e
  - [ ] d
  - [ ] u
  - [ ] l
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] s
  - [ ] e
  - [ ] p
  - [ ] a
  - [ ] r
  - [ ] a
  - [ ] t
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] e
  - [ ] -
  - [ ] t
  - [ ] i
  - [ ] m
  - [ ] e
  - [ ]
  - [ ] c
  - [ ] o
  - [ ] p
  - [ ] y
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot study state exists.
- **Arabic and RTL:** None.

### COL-633 Comparing a snapshot with the live deck

- **Parent / sub-features:** parent COL-630, children COL-633.1 to COL-633.2
- **What it does:** Shows what changed since the freeze.
- **Rules and edge cases:**
  1. The compare view lists added, removed and edited cards by count and by card.
  2. Edits show the old and new text side by side.
  3. It is read-only.
  4. It uses the card edit rows (HIS-501).
  5. Large decks page the list at 100 per page (proposal).
  6. A test asserts the three change classes.
- **Data:** none.
- **API and events:** `GET /api/snapshots/:id/compare`.
- **UI:** a compare view.
- **Repo placement:** `packages/core/src/decks/snapshot-compare.ts` (new).
- **Dependencies:** COL-630, HIS-501
- **Acceptance:**
  - [ ] T
  - [ ] h
  - [ ] r
  - [ ] e
  - [ ] e
  - [ ]
  - [ ] c
  - [ ] l
  - [ ] a
  - [ ] s
  - [ ] s
  - [ ] e
  - [ ] s
  - [ ] ;
  - [ ]
  - [ ] p
  - [ ] a
  - [ ] g
  - [ ] e
  - [ ] d
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No compare exists.
- **Arabic and RTL:** Side by side swaps order in RTL.

### COL-634 Restoring from a snapshot

- **Parent / sub-features:** parent COL-630, children COL-634.1 to COL-634.2
- **What it does:** Brings a snapshot back into the live deck.
- **Rules and edge cases:**
  1. Restore is owner only and needs a confirm stating how many cards change.
  2. It runs as new edits, so history keeps the earlier state (HIS-500).
  3. Cards added later are removed to trash, not erased.
  4. Reviews by members stay with surviving card ids.
  5. A failed restore changes nothing.
  6. A test asserts the all-or-nothing result.
- **Data:** none.
- **API and events:** `POST /api/snapshots/:id/restore`; event `snapshot.restored`.
- **UI:** a restore action with a count.
- **Repo placement:** `packages/core/src/decks/snapshot-restore.ts` (new).
- **Dependencies:** COL-630, HIS-194
- **Acceptance:**
  - [ ] O
  - [ ] w
  - [ ] n
  - [ ] e
  - [ ] r
  - [ ]
  - [ ] o
  - [ ] n
  - [ ] l
  - [ ] y
  - [ ] ;
  - [ ]
  - [ ] t
  - [ ] r
  - [ ] a
  - [ ] s
  - [ ] h
  - [ ]
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ]
  - [ ] e
  - [ ] r
  - [ ] a
  - [ ] s
  - [ ] e
  - [ ] ;
  - [ ]
  - [ ] a
  - [ ] t
  - [ ] o
  - [ ] m
  - [ ] i
  - [ ] c
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot restore exists.
- **Arabic and RTL:** The confirm is Arabic-ready.

### COL-635 Snapshots in exports and bundles

- **Parent / sub-features:** parent COL-630, children COL-635.1 to COL-635.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A deck export covers the live deck only.
  2. The workspace bundle includes snapshots (COL-441).
  3. A copied deck gets no snapshots.
  4. A snapshot can be exported alone as a deck file.
  5. An import never creates snapshots.
  6. A test asserts the bundle inclusion.
- **Data:** none.
- **API and events:** none.
- **UI:** an export action on a snapshot.
- **Repo placement:** `packages/core/src/decks/snapshot-portability.ts` (new).
- **Dependencies:** COL-630, COL-441
- **Acceptance:**
  - [ ] B
  - [ ] u
  - [ ] n
  - [ ] d
  - [ ] l
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] i
  - [ ] n
  - [ ] c
  - [ ] l
  - [ ] u
  - [ ] d
  - [ ] e
  - [ ]
  - [ ] t
  - [ ] h
  - [ ] e
  - [ ] m
  - [ ] ;
  - [ ]
  - [ ] c
  - [ ] o
  - [ ] p
  - [ ] i
  - [ ] e
  - [ ] s
  - [ ]
  - [ ] d
  - [ ] o
  - [ ]
  - [ ] n
  - [ ] o
  - [ ] t
  - [ ] .
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No snapshot export exists.
- **Arabic and RTL:** None.
