# 26. Local sync: merge rules per data type

**Status:** reachable - `packages/core/src/local-sync/allowlist.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-allowlist.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per data type the LAN merge touches. Base merge behavior is LSYN-007 (field-level LWW, HLC comparison); these entries name the per-type exceptions and checks. Migration numbers are placeholders: new migration, number assigned at implementation.

### LSYN-029 Merge: lists and items

- **Parent / sub-features:** LSYN-007.
- **What it does:** Field-level merge for list and item records.
- **Rules and edge cases:**
  1. Title, status, dates and order-key merge field-by-field on HLC comparison; the newer write wins per field, never per record (LSYN-007 rule 1).
  2. Order keys never conflict-resolve by discard: when two devices assign the same order key, the loser gets a fresh key and keeps its position intent (new rule).
  3. A field written on a device whose HLC is behind never overwrites a newer field, even if its record is newer overall.
  4. Required fields that would become empty through a merge keep their older value and log the anomaly; a merge never produces an invalid record (new rule).
- **Data:** Existing `lists` and `items` tables; no shape change.
- **API and events:** Merge report event (`unknown`: confirm event bus name in `packages/core/src/share-channels`).
- **UI:** None directly; conflicts surface per LSYN-033.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-007, HLC utilities in `packages/core/src/sync-crypto.ts` (existing).
- **Acceptance:**
  - [ ] Two devices editing different fields of one item both keep their edits.
  - [ ] No merged record violates a required-field rule.
- **Test plan:** Property tests on field-level merge; required-field injection test.
- **Sources:** `../research/local-discovery-sync-08.md` section 4.4 (verified HLC basis); exception rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-030 Merge: item events and history

- **Parent / sub-features:** LSYN-007.
- **What it does:** Merges append-only history: item events, completions, comments.
- **Rules and edge cases:**
  1. Event streams are append-only and dedupe on event ID; re-syncing the same peer never duplicates an event (idempotent by design).
  2. Event order for display is HLC order with event ID as tiebreaker (new rule).
  3. An event referencing an item the receiver does not have is held and applied when the item arrives; nothing is dropped (new rule).
  4. Events are never edited or deleted by a merge; user-facing delete writes a compensating event instead (new rule).
- **Data:** Existing event tables (`unknown`: confirm table names in `packages/db/src/schema.ts`).
- **API and events:** Held-event applied event (`new`).
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-007.
- **Acceptance:**
  - [ ] A repeated sync adds zero duplicate events.
  - [ ] Out-of-order arrival applies held events correctly.
- **Test plan:** Idempotency test; out-of-order delivery test.
- **Sources:** Our design; append-only convention consistent with `packages/core/src/share-channels/engine.ts` (existing).
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-031 Merge: deletions and tombstones

- **Parent / sub-features:** LSYN-007.
- **What it does:** Handles deletes across devices without resurrection or permanent ghosts.
- **Rules and edge cases:**
  1. A delete writes a tombstone with the deleting HLC; a later field write loses to the tombstone unless its HLC is newer than the tombstone (LWW on delete-vs-write).
  2. Tombstones sync like ordinary data; a device that was offline for months still learns the delete.
  3. Tombstones are purged only after every trusted peer has acknowledged them or after a retention window proposal of 90 days, whichever comes first; purging earlier risks resurrection.
  4. A delete of a record that has unsynced local attachments deletes the local binaries too, after the tombstone is acknowledged (ties to LSYN-032).
- **Data:** Tombstone columns on synced tables (new migration, number assigned at implementation).
- **API and events:** None new.
- **UI:** None directly.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-007, LSYN-032.
- **Acceptance:**
  - [ ] A deleted item never resurrects on a late sync.
  - [ ] Tombstones purge only after full acknowledgment or the window.
- **Test plan:** Offline-months resurrection test; purge timing test.
- **Sources:** Our design; retention number proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-032 Merge: attachment references and binaries

- **Parent / sub-features:** LSYN-012, LSYN-031.
- **What it does:** Merges attachment metadata and decides when binaries move.
- **Rules and edge cases:**
  1. Attachment metadata merges field-by-field like other records; binaries never merge, they are content-addressed and either present or not (LSYN-004).
  2. A reference to a binary neither side has resolves to a missing state the UI can show, not an error (new rule).
  3. Two attachments with identical content on both devices dedupe to one stored binary (content addressing).
  4. Binary fetch follows the on-demand setting (LSYN-028); a merge never auto-pulls binaries when on-demand is on.
- **Data:** Existing attachment tables plus content-address keys (new migration, number assigned at implementation).
- **API and events:** Missing-attachment state event (`new`).
- **UI:** Missing-attachment badge.
- **Repo placement:** `packages/core/src/local-sync/attachments.ts` (`new`).
- **Dependencies:** LSYN-004, LSYN-028, LSYN-031.
- **Acceptance:**
  - [ ] Identical binaries store once.
  - [ ] Missing binary shows a badge, not an error.
- **Test plan:** Dedupe test; missing-binary UI test.
- **Sources:** Our design; content-addressed transfer basis `../research/local-discovery-sync-08.md` section 4.3 (verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Badge localized.

### LSYN-033 Merge: conflict surfacing

- **Parent / sub-features:** LSYN-007, LSYN-029.
- **What it does:** Decides when the user hears about a merge conflict and how.
- **Rules and edge cases:**
  1. Field-level LWW resolves silently for ordinary fields; the user is never interrupted for a conflict the rules resolve cleanly (new rule).
  2. A conflict surfaces only when both sides changed the same field within the same HLC window and the values differ in meaning, proposal: for titles and long text only; the UI shows both values with keep-both and pick-one actions.
  3. Keep-both writes the loser into the record history, never into a duplicate record.
  4. Every surfaced conflict is logged with both values and the resolution, for audit.
- **Data:** Conflict log table (new migration, number assigned at implementation).
- **API and events:** Conflict surfaced event (`new`).
- **UI:** Conflict card in the item view.
- **Repo placement:** `packages/core/src/local-sync/conflicts.ts` (`new`).
- **Dependencies:** LSYN-029.
- **Acceptance:**
  - [ ] Ordinary conflicts never interrupt.
  - [ ] Keep-both preserves the loser in history.
- **Test plan:** Conflict injection test; audit log check.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Conflict card localized and RTL-checked.

### LSYN-034 Merge: device-local data never synced

- **Parent / sub-features:** LSYN-007.
- **What it does:** Lists what the LAN merge must never move between devices.
- **Rules and edge cases:**
  1. Never synced over local sync: device identity keys, trusted-peer rows, per-device settings (LSYN-021 through LSYN-028), session keys, log files, and cloud-sync cursors (new rule list).
  2. Cloud-sync cursors stay per device so a LAN merge can never fork the cloud sync state (new rule).
  3. Anything not in the synced table allowlist is rejected at the chunk protocol level, defense in depth (LSYN-008).
  4. The allowlist is code, not configuration; adding a table is a reviewed change.
- **Data:** Allowlist constant (`new`).
- **API and events:** Rejected-chunk log line.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/allowlist.ts` (`new`).
- **Dependencies:** LSYN-008, DISC-031.
- **Acceptance:**
  - [ ] A crafted chunk naming a device-local table is rejected and logged.
- **Test plan:** Protocol fuzz test against the allowlist.
- **Sources:** Our design; chunk validation basis LSYN-008.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
