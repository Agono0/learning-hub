> CAUTION: 191 raw lines include 21 quoted lines. The opening claim that Anki sync is new is wrong: anki-inventory-03 section 2.5 already owns merge, latest-state conflict, one-way schema choice and media sync, so repeats get zero credit. Only the Anki backup and deletion-log details are kept. Obsidian version history retention overlaps obsidian-inventory-05-sync.md. Only File Recovery and the Sync history sidebar are distinct. Offline implications in the coverage table are inference. The copy-policy section is proposal, not requirement.

# Gap 2 chunk B — Obsidian and Anki: snapshots, version history, sync conflicts, backups

Docs-only gap research, primary sources only. Peer gap 2. All pages retrieved 29 Nov 2026; each
section cites its exact URL. Labels: `[V]` verified in the cited page, `[U]` not found in the pages
fetched, `[INF]` inference or proposal. Quotations are blockquoted and verbatim.

Scope note: Obsidian's sync mechanics and conflict-file behaviour are owned by the earlier Obsidian
chunk-05 in this project, so this chunk covers only File Recovery and Sync version history, which are
the history and restore mechanics that chunk does not own. Anki is new here.

## O-01. Obsidian File Recovery: device-local snapshots with two knobs

Source: `https://help.obsidian.md/plugins/file-recovery`

> File recovery is a core plugin that protects your work from accidental deletions, file corruption,
> or unwanted changes by automatically saving complete snapshots of your notes at regular intervals.
> File recovery is not a complete backup solution, and we recommend also backing up your Obsidian
> files separately.

> By default, snapshots are saved a minimum of 5 minutes from each other, and kept for 7 days. You
> can configure both intervals under Settings → Core plugins → File recovery.

**Behavior, as documented** `[V]`

- A snapshot stores "the full content of your files, not just changes", which is what lets any
  previous version be restored rather than replayed.
- Snapshots live in the global settings folder, "outside of the vault, to account for vault-related
  data loss", and are stored against the note's absolute path.
- Snapshots are device-specific: "File recovery snapshots will not sync between devices."
- Recovery flow: `Settings` → `File recovery` → `Snapshots` → `View`, type the file name, pick a
  snapshot, then either `Copy` (paste into a new note) or `Restore`. A `Show changes` toggle shows
  what was added, removed or modified between snapshots.
- `Clear history` deletes every snapshot in the vault and is irreversible.
- Storage note: snapshots "typically use minimal disk space, as they only store changed files".

**Limitations, as documented** `[V]`

- Unavailable on Apple devices with Lockdown Mode enabled unless Obsidian is exempted.
- "Only `.md` and `.canvas` files can be restored using File recovery."
- Moving a vault without the vault switcher can make existing snapshots inaccessible, because they
  are keyed to the old absolute path.

**Testable detail**

- Two independent knobs, interval and retention, is the minimum a snapshot feature needs; the
  defaults (5 minutes, 7 days) are a stated starting point rather than a hidden policy.
- Storing snapshots outside the vault is the design decision that makes them survive vault
  corruption; storing them by absolute path is the cost, and the docs name the failure it causes
  after a move.
- Restricting restore to two file types is an honest scope limit; a spec that snapshots everything
  should say so instead of inheriting this silently.

## O-02. Obsidian Sync version history: server-side history with plan-based retention

Source: `https://help.obsidian.md/sync/version-history`

> The retention period for your version history depends on your Obsidian Sync plan. On the Standard
> plan, notes are retained for 1 month, while on the Plus plan, they are kept for 12 months. After
> this period, older versions of your notes are deleted. For attachments, older versions are stored
> for two weeks.

**Behavior, as documented** `[V]`

- Sync history (Obsidian 1.7+) is a separate surface from version history: a sidebar of recently
  created or modified synced notes and attachments, "an editing history", desktop-only. Hovering a
  file shows "who last edited the file", which matters in shared vaults. Settings and deleted items
  do not appear there; they appear in version history.
- Per-file version history is reached by `Open version history` from the file explorer; the version
  list is on the left and the content preview on the right.
- Restore replaces the note's contents with the restored version.
- Deleted or renamed files are restorable from `Settings` → `Sync` → `Deleted files` → `View`, and a
  restore returns the note "to its original location in the filesystem".
- Bulk restore exists via checkboxes or shift-click, with a stated limit: those files "will not be
  able to be reviewed in this menu".
- Settings themselves are versioned: `Vault configuration sync` → `Settings version history` →
  view, then `Restore`, and "Reload or restart Obsidian to have the setting take effect".

**Testable detail**

- Three histories with different retention live side by side: local snapshots (7 days, device),
  note and attachment versions (1 or 12 months, server, attachments 2 weeks), and settings versions.
  A spec should not collapse them into one "history" concept with one retention.
- Restore-to-original-location for deleted files is only possible because the path is recorded; that
  is the same dependency File Recovery has, handled server-side.
- Versioning configuration state is unusual and useful: the object most likely to be broken by a bad
  setting is the one a person cannot easily inspect.

## A-01. Anki sync: merge by default, one-way sync when merging is impossible

Source: `https://docs.ankiweb.net/manual/syncing`

> Under normal circumstances, reviews and note edits can be merged, so if you review or edit on two
> different devices before syncing, Anki will preserve your changes from both locations. If the same
> card has been reviewed in two different locations, both reviews will be marked in the revision
> history, and the card will be kept in the state it was when it was most recently answered.

> There are certain changes that Anki is unable to merge. These mainly relate to the format of notes:
> things like adding a new field, or removing a card template. When you perform an operation that
> can't be merged, Anki will warn you, and give you the option of aborting the operation.

**Behavior, as documented** `[V]`

- The first sync of a collection is one-way: the person chooses upload or download. If both sides
  have content, "more work is required to avoid losing data", and the manual documents a manual
  merge procedure using exports.
- After that, sync merges, with a hard rule for the one case that cannot merge: schema changes
  (a new field, a removed card template) force a choice of which side survives.
- When sync detects problems it "forces a one-way sync", and "If changes have been made on both
  ends, only changes on one end can be preserved." The person then chooses local or AnkiWeb, and
  other devices must choose Download to pick the result up.
- A forced direction can be set deliberately in `Tools > Preferences > Network` ("On next sync,
  force changes in one direction"), which is the documented way to undo a mistaken deletion by
  replacing one side rather than syncing the deletion.
- A forced one-way sync affects cards only: "media is synced as normal".
- Review history is additive even when the card state is not: both reviews are recorded, and the
  card takes the state of the most recent answer.
- Media has its own merge rules: additions, removals and replacements are noticed, but "will not
  notice if you have made edits to existing files"; deletions only propagate once media is fully in
  sync; and logging out then syncing restores deleted media still present on AnkiWeb.

**Testable detail**

- This is the clearest documented model in this chunk for schema-level conflict: content merges,
  structure does not, and the structure decision is escalated to the person with an abort option
  offered before the choice.
- "Both reviews are marked in the revision history" is the trick that makes last-write-wins
  acceptable for the card state: the losing event is still recorded, so nothing is silent.
- Separating media from card sync is a design commitment worth copying: one direction for records,
  always-merge for blobs, with deletion ordering rules.

## A-02. Anki backups: local, interval-based, media-free, and pruned

Source: `https://docs.ankiweb.net/manual/backups.md`

> Anki will create automatic backups of your card data. These include the text on your cards and
> your scheduling information, but do not include sounds or image files.

> After backups are two days old, Anki will start removing some of the older ones. You can control
> how many daily, weekly and monthly backups you'd like to keep.

**Behavior, as documented** `[V]`

- Default interval is 30 minutes, configurable in preferences.
- Certain operations force a backup regardless of the interval: "A one-way sync download", importing
  a `.colpkg`, and `Tools > Check Database`.
- Restoring from a backup loses "any changes made since the backup was created", and Anki disables
  automatic syncing and backups until the app is restarted.
- Automatic backups are local only: "Because they are stored on your local device, they will not
  protect you if your device breaks or is stolen."
- Media needs a manual `.colpkg` export with "include media" enabled; AnkiWeb is described as
  off-device protection.
- A deletion log exists: deleted notes are written to `deleted.txt` in the profile folder, in a text
  format importable via `File > Import`, and it is per profile, "not interchangeable between
  different user profiles".

**Testable detail**

- Backups that exclude media are cheaper and restore faster, and the docs say so plainly; the cost is
  a second, manual path for media. A spec should state which artefacts are in which backup.
- Disabling automation during a restore is the safety detail most implementations miss: a restore
  that races a scheduled backup or an automatic sync can destroy the very state being recovered.
- A plain-text deletion log that can be re-imported is a cheap undo for the single most common
  destructive action.

## Coverage and gaps

| Mechanic                      | Obsidian                                                                         | Anki                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Snapshots / automatic backups | `[V]` 5-minute interval, 7-day retention, device-local, `.md` and `.canvas` only | `[V]` 30-minute interval, tiered daily/weekly/monthly retention, no media |
| Version history               | `[V]` 1 month Standard, 12 months Plus, attachments 2 weeks                      | `[V]` review history per card, not a document history                     |
| Trash / restore deleted file  | `[V]` Sync → Deleted files, restore to original location, bulk restore           | `[U]` no trash in the pages fetched; a deletion log exists instead        |
| Undo                          | `[U]` not found in the pages fetched                                             | `[U]` no undo page found in the pages fetched                             |
| Concurrent-edit conflicts     | `[U]` owned by chunk 05, not covered here                                        | `[V]` merge by default, schema changes escalate, forced one-way sync      |
| Offline behaviour             | `[U]` not addressed in the two pages fetched                                     | `[V]` implied by merge-on-reconnect; no offline page found                |

`[INF]` Three semantics worth carrying into the spec, each with a source above:

1. **Two histories, two owners.** Device-local snapshots and server-side versions answer different
   failures (corruption on this machine, deletion across devices) and have different retention. Name
   both rather than one "history".
2. **Escalate structure conflicts, merge content conflicts.** Anki merges reviews and note edits and
   stops at schema changes, offering an abort before a choice. That is the policy a multi-device
   product should copy.
3. **Record the losing event.** Anki keeps both reviews in the revision history while the card takes
   the latest answer. Last-write-wins becomes defensible when the write that lost is still visible.

Sources, all retrieved 29 Nov 2026:
`https://help.obsidian.md/plugins/file-recovery`;
`https://help.obsidian.md/sync/version-history`;
`https://docs.ankiweb.net/manual/syncing`;
`https://docs.ankiweb.net/manual/backups.md`.
