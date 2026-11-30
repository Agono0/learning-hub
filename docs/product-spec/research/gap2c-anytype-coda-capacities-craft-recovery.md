> CAUTION: 185 raw lines include 17 quoted. Zero credit: Craft document versus nested page trash and undo (already in the Craft chunk), generic Anytype restorable delete (already in the Anytype 04 chunk). Compare Anytype bin, cleanup and type-link restore against Anytype 01 and 02. Capacities object history does NOT protect the irreversible type-property deletion already documented. Copy-design items are proposals.

# Gap 2 chunk C — Anytype, Coda, Capacities, Craft: what deletion and history actually cover

Docs-only gap research, primary sources only. Peer gap 2. All pages retrieved 29 Nov 2026; each
section cites its exact URL. Labels: `[V]` verified in the cited page, `[U]` not found in the pages
fetched, `[INF]` inference or proposal. Quotations are blockquoted and verbatim.

Anytype's sync transport is owned by its earlier chunk in this project; this chunk covers only its
deletion model, Bin and Cleanup.

## Y-01. Anytype: object independence makes deletion a different problem

Source: `https://doc.anytype.io/anytype/organize/deletion`

> In Anytype, everything exists as its own independent Object — the same image can be used many
> times across many documents. Because of this, everything must be intentionally deleted
> independently. There are no folders you can simply delete with all their contents.

**Behavior, as documented** `[V]`

- Deleting a block does not delete the object it points at: "Blocks represent a link to an Object.
  If you delete a block, the underlying Object still remains."
- Deleting a Type prompts: "If you delete a Type, you will be asked if you want to delete all
  Objects with it."
- Deleting a Query, Collection or Type can preserve its entries, because "Objects are not contained
  in 'databases' in Anytype".
- Delete moves an object to the Bin, "otherwise known as 'archiving'", and "All Objects stay in the
  Bin indefinitely until you choose to delete it permanently." There is no retention window.
- The Bin is reachable from `Channel Settings > Preferences > Bin` and from
  `Sidebar > Manage Sections > Bin`.
- Restore returns the object to the space and "will retain all of its previous links and settings.
  This includes restoring Types, Properties, and Templates."
- Permanent delete asks for confirmation "every time".
- The Bin is searchable by name and sortable by deletion date, with a caveat: "At times, Objects may
  not have a deletion date so it's best to scroll down the list."

**The Cleanup surface, as documented** `[V]`

- Cleanup lists suggested deletions that are not in the Bin and still exist in the space: "These are
  merely suggestions."
- Two suggestion types are defined: `Created In` (an object created inside a parent and linked
  nowhere else becomes orphaned when the parent is deleted) and `Link Removed From` (an object whose
  link block was removed from its parent).
- Each suggestion can be dismissed or deleted permanently.
- The doc explains why the surface exists: with an object model, "deleting something will move it to
  the bin" is not always what happens, so spaces bloat with orphans.

**Testable detail**

- Object-based storage inverts the usual expectation, and the vendor says so outright. A spec for an
  object model needs a surface like Cleanup, or it ships a product where deletion does not reduce
  clutter.
- Indefinite Bin retention is the simplest policy and the most expensive; it removes the "restore
  window expired" support case and replaces it with unbounded storage.
- Restoring "all of its previous links and settings" is the requirement that makes an object restore
  worth doing; a restore that returns the row but not its relationships is not a restore.

## C-01. Coda: a short, permission-gated trash with an owner rule

Source: `https://help.coda.io/hc/en-us/articles/39555867229197-Delete-and-recover-docs`

> If your doc was deleted within the last 7 days, you have the option to restore it from the trash.
> If the doc was deleted more than 7 days ago, it has been permanently removed from Coda's systems
> and cannot be restored.

**Behavior, as documented** `[V]`

- Deletion requires both roles: "you must be a Doc Maker and the doc owner to delete a doc", and the
  same pair is required to restore.
- Restore path: `coda.io/docs` → workspace → `Deleted` tab → the doc's menu → `Undelete doc`.
- A disabled delete option is explained as an ownership problem, with a named resolution: ask the
  owner, or have a workspace admin contact support if the owner has left.
- Workspace admins on non-Enterprise plans can transfer ownership of docs from departed employees,
  after which the new owner can delete. Enterprise org admins "can choose to delete docs owned by
  others via the Org Docs dashboard".

**Testable detail**

- One window (7 days), one container (docs), one permission pair. This is the minimal honest trash,
  and the doc states the expiry consequence without hedging.
- Tying delete and restore to ownership, rather than to an edit role, is a deliberate choice: a
  shared doc cannot be destroyed by a collaborator who merely has edit rights.
- The "owner has left" path is a real operational gap in most products; Coda answers it with
  ownership transfer plus an admin override.

## P-01. Capacities: bounded version history with a stated cost model

Source: `https://docs.capacities.io/reference/version-history`

> Object version history keeps a record of an object's content and properties as you edit it. If you
> accidentally delete something, or you want to see how an object looked earlier, you can open a
> previous version and bring it back. That includes changes made by an external assistant through AI
> Chat Connectors.

> Keeps up to 50 versions per object. Keeps versions for up to 30 days. Older versions are removed
> automatically. Saves a new version at most once every 15 minutes from your latest change, so rapid
> edits made close together are captured in one version.

**Behavior, as documented** `[V]`

- Scope limits: works "for all object types but not for object type level changes, queries, and
  collections", and "is not available for daily notes or dashboards".
- Attached files are excluded: "Files attached to an object are not part of a version", and on
  restore "files stay as they are now. They are not reset by the restore."
- Plan-gated to Capacities Pro and Believer, with the reason stated: "Each saved version is another
  copy of an object's content and properties. That storage is a real cost for us."
- Versions are only created while a subscription is active: "Versions are only created if there is
  already an active subscription", so upgrading after a loss does not recover anything.
- The version list shows date and time, previews block and property counts, and offers `Restore`.
- The FAQ notes an object with no edits has no versions: "Version history only starts recording after
  an object has been edited."

**Testable detail**

- Three limits stated together — 50 versions, 30 days, 15-minute cadence — is the clearest cost
  model in this set, and it is honest about the trade: rapid edits collapse into one version.
- Excluding attachments from versions is a deliberate asymmetry (content versioned, blobs not); a
  spec must state it or a restore will silently leave a document pointing at a newer file.
- "Only created while subscribed" is a policy that protects the vendor's storage and is worth copying
  explicitly in the UI, because the alternative expectation is reasonable and wrong.

## R-01. Craft: which deletion goes to Recently Deleted depends on nesting

Source: `http://support.craft.do/en/account-and-subscription/storage-and-recovery/recovering-deleted-content`

> All deleted documents are automatically moved to the Recently Deleted folder, where they are kept
> for 30 days.

> Pages (documents within documents) and collection blocks inside a document are treated as blocks
> and will not go to the Recently Deleted folder. To recover them, use Undo or Version History.

**Behavior, as documented** `[V]`

- A document restores by right-click → `Restore` from `Recently Deleted`; after 30 days it is
  "permanently removed and cannot be recovered".
- Deleting a folder removes "the folder structure" but "all documents within the folder remain
  accessible from the All Documents view".
- A Collection that is its own document follows the document rule. A Collection that lives as a block
  inside another document "does not appear in Recently Deleted" and needs Undo or `View Backups`.
- Deleting a collection "never deletes the documents it referenced. They stay available in All
  Documents and their original folders; only the collection structure (its views, filters, and
  grouping) is removed."
- For a deleted page or block, the two documented routes are Undo (`Cmd + Z`, `Ctrl + Z`, or the iOS
  undo button or shake) and Version History: `Info` tab → `View Backups` → choose a backup from
  before the deletion → `Restore`.
- The same backup path is the documented remedy for an AI Assistant edit: "restore a version from
  just before the AI Assistant's edit."

**Testable detail**

- The rule is structural, not global: what lands in the trash depends on whether the deleted thing is
  a top-level document or a block inside one. A spec that promises "everything goes to trash for 30
  days" is describing a different product.
- Two recovery routes with different reach (immediate undo, point-in-time backup) cover the two real
  cases: the mistake you notice now, and the mistake you notice later.
- Container deletion preserving its contents, and only removing structure, is the inverse of the usual
  cascade. It is the safer default for collections and worth stating explicitly.

## Comparison

| Mechanic                | Anytype                                       | Coda                                  | Capacities                                        | Craft                               |
| ----------------------- | --------------------------------------------- | ------------------------------------- | ------------------------------------------------- | ----------------------------------- |
| Trash window            | Indefinite Bin                                | 7 days                                | `[U]` no trash page fetched                       | 30 days, documents only             |
| Nested content in trash | Blocks are links; objects survive             | `[U]` not addressed                   | `[U]` not addressed                               | Pages and blocks do not enter trash |
| Version history         | `[U]` no version history page fetched         | `[U]` no version history page fetched | 50 versions, 30 days, 15-minute cadence, Pro only | `View Backups`, point-in-time       |
| Restore fidelity        | Links, settings, Types, Properties, Templates | Doc-level                             | Content and properties, not files                 | Document-level                      |
| Undo                    | `[U]` not found in the page fetched           | `[U]` not found in the page fetched   | `[U]` not found in the page fetched               | `Cmd/Ctrl + Z`, immediate           |
| Orphan handling         | `Cleanup` suggestions                         | `[U]`                                 | `[U]`                                             | `[U]`                               |
| Deletion permission     | `[U]`                                         | Doc Maker plus owner                  | `[U]`                                             | `[U]`                               |

`[INF]` The four decisions this set forces, each sourced above:

1. **What enters the trash is a structural rule, not a universal one.** Craft's nesting rule and
   Anytype's object model are two answers; either must be stated.
2. **Window versus no window.** Indefinite retention removes a support case and adds storage cost;
   a fixed window removes storage cost and adds a hard failure the UI must state.
3. **Version history needs three limits named together** — count, age, cadence — or the promise is
   unfalsifiable. Capacities is the model to copy.
4. **Two recovery routes beat one.** Immediate undo for the noticed mistake, point-in-time restore for
   the later one, with the backup path also serving as the remedy for AI-made edits.

Sources, all retrieved 29 Nov 2026:
`https://doc.anytype.io/anytype/organize/deletion`;
`https://help.coda.io/hc/en-us/articles/39555867229197-Delete-and-recover-docs`;
`https://docs.capacities.io/reference/version-history`;
`http://support.craft.do/en/account-and-subscription/storage-and-recovery/recovering-deleted-content`.
