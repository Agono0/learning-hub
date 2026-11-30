> CAUTION: 288 raw lines include 37 quotation lines, so not 288 unique. Six dated official sources, nothing tested. The "design decisions" section is proposal only, not source fact. Retention tiers and cadence are source-dated. Restoring a database container is not full content recovery. Compare against the earlier Notion and Airtable inventories before counting as unique.

# Gap 2 chunk A — Notion and Airtable: history, trash, undo, conflicts, offline

Docs-only gap research, primary sources only. Peer gap 2. All pages retrieved 29 Nov 2026; each
section cites the exact URL it came from.

Labels: `[V]` verified in the cited primary page, `[U]` not found in the pages fetched, `[INF]`
inference or proposal. Quotations are blockquoted and verbatim; everything outside a blockquote is
analysis.

Product scope: Notion and Airtable. Two products per chunk keeps the mechanics comparable instead of
listing features.

## N-01. Notion trash: deletion happens in three stages, not one

Source: `https://www.notion.com/help/duplicate-delete-and-restore-content`

> When you move a page to Trash, it isn't gone right away. Removing a page happens in stages:
>
> - In Trash: The page goes to Trash, where you can still open it and restore it. By default, pages stay in Trash for 30 days.
> - Deleted: When the time in Trash runs out, or when you permanently delete the page from Trash, it becomes deleted. By default, deleted pages are kept for another 30 days.
> - Permanently deleted: After that, the page is permanently deleted and no one can get it back, including workspace owners.

`[V]` The same page states Enterprise workspace owners "may customize these settings".

**Behavior, as documented** `[V]`

- Trash is a first-class location, not a modal: it sits at the bottom of the sidebar on desktop and
  mobile, and on iOS and Android it is inside the sidebar's `•••` menu.
- Trash is searchable and filterable by `Last edited by`, `In` (the page the content used to live in)
  and `Teamspace`. Filters are the part most trash implementations skip, and they exist because a
  workspace trash fills with other people's deletions.
- A page in Trash can be opened and read but not edited until restored.
- There is no bulk "empty trash": the FAQ says "There isn't a way to empty your trash all at once."

**Testable detail**

- Two retention windows, applied in sequence, mean the effective recovery period is 60 days by
  default and each stage has its own name. A spec that says "30 days" without saying which window
  is ambiguous.
- Restore must return the item to its original parent, which is why the trash filter by `In` exists;
  restore without a parent needs a fallback location.

## N-02. Notion archive is a separate mechanic from trash

`[V]` Same source.

> Archiving a page allows you to mark pages as no longer current without deleting them.

> Archived pages are still accessible. When you archive a page: You will see an Archived banner at
> the top of the page. It is hidden from search by default. ... Links to the page still work. If you
> archive a parent page, all Archive pages below are archived automatically.

**Behavior, as documented** `[V]`

- Archive is in beta and limited to Business and Enterprise plans.
- Unarchive happens from the banner on the page itself.
- Search can include archived pages through `Content status` → `All pages (including archived)`.
- In a database, archived pages are filtered out of views and reachable through `Settings` → `View
archived pages`.

**Testable detail**

- Archive and trash differ in three ways a spec should keep: search visibility (hidden by default but
  opt-in), link survival (links still work), and cascading (archiving a parent archives children).
- Because archive is hidden from search by default, a person can "lose" a page without deleting it;
  the `Content status` filter is the only documented way back.

## N-03. Notion version history: cadence, plan retention, and what restore does not restore

`[V]` Same source.

> Note: A new version of a particular page will be recorded every 10 minutes as you actively edit it.
> Two minutes after you've made your last edit on a page, we will record another version.

> You can view and restore past versions of any Notion page going back: 7 days if you're on a Free
> Plan. 30 days if you're on a Plus Plan. 90 days if you're on a Business Plan. Any number of days if
> you're on an Enterprise Plan.

**Behavior, as documented** `[V]`

- Access needs at least `Can edit`.
- The history view highlights what changed and can regroup changes; it "won't capture every single
  change", and detailed comparison is not available on mobile.
- A version can be restored wholesale, or blocks can be copied out of a version into the current
  page. A version can be bookmarked, named and shared by URL.
- Restoring is itself reversible: "Even if you or someone on your team restores a past version, you
  can always go back to the page as it was."
- Restoring a database restores its pages and properties but "any contents of the database pages,
  like text inside of the pages, won't be restored"; each page must be restored separately.
- Restoring a database "can change its existing views", and column permission rules stay as they are
  now rather than as they were in the restored version.
- Before restoring, Notion shows a preview of what will change.
- Enterprise shows the history of all changes "including who made those changes and when"; other
  plans get a "more limited history".
- Deleted database properties are viewable and restorable from `Settings` → `Edit Properties` →
  `Deleted Properties`, and deleting from there is permanent.
- The FAQ states support can restore a snapshot: "We keep backups of our database, which allows us
  to restore a snapshot of your content in the past 30 days if you need it."

**Testable detail**

- Version cadence is time-based (every 10 minutes, plus one at edit-end), not change-based, so a
  burst of edits inside 10 minutes collapses into one version. A spec that promises "every change"
  cannot be built this way.
- Restore is a copy-forward operation, not a rollback: the restore itself becomes a new current
  state that can be undone by restoring again. That is the single most reusable idea in this chunk.
- Restoring a container is explicitly partial. The doc's own caveat (database pages' contents are not
  restored) is the kind of limit that must be in the UI, not only in docs.
- Permission rules are deliberately not versioned: security state is current, content is historical.

## N-04. Notion concurrent editing and offline merge

Sources: `https://www.notion.com/help/collaborate-within-a-workspace`,
`https://www.notion.com/help/use-pages-offline`

> There's no limit on the number of people who can view and edit the same page or database at the
> same time.

> You can edit the same block as someone else at the same time. Unlike other document software,
> content is not locked if someone else is making changes to it. The most recent change will be
> reflected on the page.

> While Notion attempts to automatically resolve conflicts (edits made by several people at once)
> for text-based edits, note that there are still risks associated with conflicts related to
> non-text edits. For example, if two people update a select property in a database while they're
> offline, only one update can ultimately be saved.

**Behavior, as documented** `[V]`

- Conflict policy is two-tier: text edits are merged automatically, non-text edits resolve to one
  winner with the other lost. The doc gives a select property as the example.
- Offline is desktop and mobile only, "isn't available on web browsers", and is per page: a page
  must be toggled `Available offline`, with a download progress bar.
- Paid plans auto-download recently visited and favorited pages; subpages of a downloaded page do not
  download automatically.
- Downloading a database or a page containing one downloads "the first 50 rows of the first view".
- Offline, a person can create pages and edit downloaded pages with "all of the essential block
  types", except blocks that need a connection: "Embeds from other apps, AI blocks, Forms, Buttons".
  Sharing and permission edits are unavailable offline.
- Downloaded pages are refreshed in the background when the device is online.

**Testable detail**

- The offline unit is the page, chosen by the person, not the workspace. That is a deliberate
  product decision with a visible cost: the docs warn subpages are not included.
- The list of block types that fail offline is a design commitment the spec should copy explicitly,
  because "offline support" without a block-level exclusion list is a promise the implementation
  cannot keep.
- Naming the losing side of a conflict ("only one update can ultimately be saved") is honest and
  cheap; a spec that stays silent here ships silent data loss.

## A-01. Airtable trash: two levels, and permission decides who can restore

Source: `https://support.airtable.com/articles/4837035377-managing-trash-in-airtable`

> 1. Base trash allows you to view and restore the tables, views, fields, extensions, and records
>    that have been deleted in a base in the past 7 days.
> 2. Workspace trash allows you to view and restore bases or workspaces that have been deleted in
>    the past 30 days.

**Behavior, as documented** `[V]`

- Restore permission is tiered by role, stated in the article's own table: Owners restore deleted
  bases from the workspace trash; Creators restore tables and fields or empty the trash; Editors
  restore views and records and can view the trash dialog.
- Enterprise Scale admins can set the workspace trash retention to 30, 60, 90 or 180 days.
- Base trash is reached through the base history icon next to `Share`; workspace trash through the
  profile menu.

**Testable detail**

- Two scopes with two windows (7 days for objects inside a base, 30 for the base itself) is the
  inverse of Notion's single container with staged windows. Both are defensible; what matters is
  that the window is stated per scope.
- Restore rights are part of the permission model, not an admin-only switch. A spec for shared
  workspaces should decide this explicitly, since "who can undo a deletion" is a social question.

## A-02. Airtable record revision history: sources, retention, and deliberate non-export

Source: `https://support.airtable.com/articles/3516802427-record-level-revision-history-in-airtable`

> Record-level revision history is an overview of the changes made to each record over time. You can
> see the record-level revision history inside each record's activity feed when a record is
> expanded.

**Behavior, as documented** `[V]`

- Entries name the actor and the time, and distinguish `Users`, `Automations` (with the specific
  automation named), `Syncs`, `API calls` and `Form submissions`.
- Retention by plan: Free 2 weeks, Team 1 year, Business 2 years, Enterprise Scale 3 years. Comments
  are exempt: "All comments will remain in the activity feed unless they are manually deleted."
- In an interface, revision history shows only changes to visible fields: "If changes are made to
  fields that are hidden in your interface, these changes will not show in the interface's revision
  history."
- History is view-only and cannot be taken out: "Airtable doesn't offer a download or export option
  for revision history in the product", the Web API "has no endpoint that returns revision history",
  eDiscovery exports exclude it, and "Bases restored from a snapshot don't carry over revision
  history."
- Clearing a base's record revision history is immediate and irreversible, and clears comments only
  if they are deleted separately.
- Synced fields carry a deliberate gap: "Changes made to data that is syncing in from outside
  Airtable are hidden." A two-way sync can write a value back into the base.
- Anonymous form submissions are attributed to a shared anonymous user and "Submitter identity isn't
  recoverable after the fact."

**Testable detail**

- An audit trail that cannot be exported is a design choice with consequences: the doc's own advice
  is "Set up a change log before you need the history." A spec that needs compliance should not copy
  this.
- Naming the writer's type (human, automation, sync, API, form) is what makes a history readable
  when a value changes unexpectedly. A generic "someone changed this" entry is the failure mode.
- Hiding changes to hidden fields in an interface is a deliberate privacy rule, and it means two
  views of the same record can legitimately disagree about its history.

## A-03. Airtable undo: scoped to a tab, deep but not global

`[V]` Same source, section "How undo affects record-level revision history".

> Undo history is tracked per browser tab, per base, and per table. Each tab where you have the base
> open keeps its own undo history, and undoing in one tab doesn't change what another tab can undo.

> Undo only reaches your own changes, made in that tab. You can't undo an edit made by another
> collaborator, by an automation, by a sync, or through the API, and you can't undo your own edit if
> you made it in a different tab or a different sign-in session.

> Undo reaches back through the 200 most recent undoable changes you made to that table in that tab.

> There's no time limit on undo. A tab left open since yesterday can still undo the change you made
> in it yesterday.

**Behavior, as documented** `[V]`

- Undo is recorded in the record's activity feed "like any other change: as a new entry, timestamped
  when the undo happened and attributed to the collaborator who pressed undo."
- Clearing a base's revision history "also clears what can be undone in that base."
- Shortcuts are `Cmd Z` / `Ctrl Z`, with redo on `Cmd Y` or `Cmd Shift Z`
  (`https://support.airtable.com/articles/7980233311-airtable-keyboard-shortcuts`).
- The FAQ's diagnostic for "why did a value revert hours later" lists an open tab's undo first,
  which shows the product team treats this as a real support cost.

**Testable detail**

- Undo here is a client-side stack, not a server transaction: depth 200, no time limit, bound to a
  tab and a sign-in session, and blind to other writers. Copying "undo" without copying that scope
  produces surprises, and the doc names the surprise: an undo pressed in a long-open tab can reverse
  an edit hours later.
- Recording the undo as a new attributed entry is what makes the history explain a reverted value.
  A rollback that erases its own trace makes the history lie.

## A-04. What this pair says a spec must decide

`[INF]` Nine decisions, each grounded in a documented behaviour above rather than invented.

1. **Deletion stages and windows.** One container with two windows (Notion) or two scopes with one
   window each (Airtable). State the window per scope and name the stages.
2. **Archive as a third state.** Separate from trash, hidden from search by default, links survive,
   cascading on parents. Do not overload one "deleted" flag.
3. **Version cadence.** Time-based snapshotting is cheaper and honest; change-based history is a
   different product. Say which.
4. **Restore is copy-forward.** The restore creates a new current state and is itself reversible.
5. **Partial restore must be stated in the UI.** Containers restore partially; the person must see
   what will not come back before confirming.
6. **Security state is not versioned.** Permissions stay current; content is historical.
7. **Undo scope.** Per session or per tab, depth-limited, own-changes-only, and recorded as a new
   attributed entry.
8. **Conflict policy per data type.** Text merges, scalars take one winner, and the loser is named.
9. **Export.** History that cannot be exported is a choice; if the spec needs audit, say so and
   provide a stream, not a screenshot.

## Coverage note

| Mechanic                  | Notion                                                                        | Airtable                                                       |
| ------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Trash / restore           | `[V]` three stages, 30+30 days, filters                                       | `[V]` base 7 days, workspace 30 days, role-gated restore       |
| Archive as separate state | `[V]` Business/Enterprise beta                                                | `[U]` not found in the pages fetched                           |
| Version history           | `[V]` 10-minute cadence, 7/30/90/unlimited by plan, partial container restore | `[V]` record-level, 2 weeks to 3 years by plan, not exportable |
| Undo                      | `[U]` no dedicated undo page found in the pages fetched                       | `[V]` per-tab, 200 deep, no time limit, own changes only       |
| Concurrent edits          | `[V]` unlocked blocks, latest change wins, text auto-merge                    | `[U]` not found in the pages fetched                           |
| Offline / merge           | `[V]` page-level download, block-type exclusions, one-winner conflicts        | `[U]` not found in the pages fetched                           |
| Export of history         | `[U]` not addressed in the pages fetched                                      | `[V]` explicitly not offered                                   |

Sources, all retrieved 29 Nov 2026:
`https://www.notion.com/help/duplicate-delete-and-restore-content`;
`https://www.notion.com/help/collaborate-within-a-workspace`;
`https://www.notion.com/help/use-pages-offline`;
`https://support.airtable.com/articles/4837035377-managing-trash-in-airtable`;
`https://support.airtable.com/articles/3516802427-record-level-revision-history-in-airtable`;
`https://support.airtable.com/articles/7980233311-airtable-keyboard-shortcuts`.
