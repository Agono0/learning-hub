# 11.19 Archiving a workspace

Archiving is the state between active and deleted. These entries define what it keeps, what it stops, and how a workspace comes back.

### PRM-230 The archived state

- **Parent / sub-features:** children PRM-231 (read-only), PRM-233 (restore), PRM-236 (deletion)
- **What it does:** An owner can archive a workspace, which makes it read-only and removes it from the active list without deleting anything.
- **Rules and edge cases:**
  - 1. Archiving requires an owner and a written reason of at least 10 characters.
  - 2. The workspace state moves to `archived` and the row records the actor, the time and the reason.
  - 3. Archived workspaces are excluded from the active workspace switcher and listed under an archived section.
  - 4. Content, members, guests, grants and audit events are unchanged by archiving.
  - 5. Archiving does not change seats, so the seat count continues until members are removed or the workspace is deleted.
  - 6. A workspace under legal hold can be archived, since archiving is not destructive.
- **Data:** `workspaces.state` gains `archived`; `workspaces.archived_at`, `archived_by`, `archive_reason`.
- **API and events:** `POST /api/workspaces/:id/archive`; audit `workspace.archived`.
- **UI:** An archive action in workspace settings and the archived section in the switcher.
- **Repo placement:** `apps/web/src/app/(admin)/settings/`, `packages/core/src/workspaces/archive.ts` (new).
- **Dependencies:** PRM-001, PRM-170, PRM-117.
- **Acceptance:**
  - [ ] Owner only, with a reason.
  - [ ] State, actor, time and reason are stored.
  - [ ] The switcher separates active and archived.
  - [ ] Nothing is deleted.
  - [ ] Seats are unchanged.
  - [ ] Held workspaces can be archived.
- **Test plan:** integration test per rule, manual script (archive and restore a fixture workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state.
- **Arabic and RTL:** The archived section heading is one Arabic word and the reason is shown under it.

### PRM-231 What an archived workspace allows

- **Parent / sub-features:** children PRM-231.1 (reads), PRM-231.2 (writes), PRM-231.3 (shares)
- **What it does:** An archived workspace is readable by its members and writable by nobody, and its share links keep resolving until they expire.
- **Rules and edge cases:**
  - 1. Members can read every item they could read before archiving.
  - 2. No write, comment, reaction or upload is accepted, and the interface shows a read-only banner naming the archive date.
  - 3. Existing share links keep working until their own expiry, because revoking them would break links other people already have.
  - 4. New share links cannot be created, and an existing link cannot be edited or re-minted.
  - 5. Public publications stay published, and the archive banner appears on them, since unpublishing silently would change what readers see.
  - 6. Automations, tokens and webhooks owned by the workspace are disabled, and the disable reason is `workspace_archived`.
- **Data:** `workspaces.state`.
- **API and events:** the resolver refuses writes with `read_only` for archived workspaces; audit `token.disabled` per token.
- **UI:** The read-only banner on every surface.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/app/(app)/`.
- **Dependencies:** PRM-230, PRM-017, PRM-125.
- **Acceptance:**
  - [ ] Reads are allowed.
  - [ ] No write of any kind.
  - [ ] Share links live out their expiry.
  - [ ] No new or edited links.
  - [ ] Publications stay up with the banner.
  - [ ] Tokens and webhooks are disabled with the reason.
- **Test plan:** integration test per rule, manual script (open an archived workspace and try to edit).
- **Sources:** our design.
- **Baseline:** `[ ]` no read-only state.
- **Arabic and RTL:** The banner is one Arabic sentence with the archive date.

### PRM-232 Archiving and notifications

- **Parent / sub-features:** children PRM-232.1 (notice), PRM-232.2 (guests), PRM-232.3 (silence)
- **What it does:** Archiving sends one notice to members and one to guests, and then the workspace goes quiet.
- **Rules and edge cases:**
  - 1. Members get one notice naming the actor and the reason and saying the workspace is read-only.
  - 2. Guests get one notice that names the workspace and says access is now read-only, with no reason.
  - 3. After archiving, no notification is generated from the workspace except for restore and deletion.
  - 4. Pending invites are paused rather than revoked, and accepting one while archived returns a message that the workspace is read-only, with no membership created.
  - 5. A member can leave an archived workspace, and leaving does not require a content reassignment because nothing can be written.
  - 6. The notices are sent once; a re-archive after a restore sends a new notice, since it is a new event.
- **Data:** no new table.
- **API and events:** the archive handler sends the notices; audit `workspace.archived`.
- **UI:** The notices and the paused invite state.
- **Repo placement:** `packages/core/src/workspaces/archive.ts`, `apps/web/src/app/(app)/notifications/`.
- **Dependencies:** PRM-230, PRM-183, PRM-021.
- **Acceptance:**
  - [ ] Two kinds of notice.
  - [ ] Guests get no reason.
  - [ ] Only restore and deletion notify afterward.
  - [ ] Invites pause and acceptance creates nothing.
  - [ ] Leaving needs no reassignment.
  - [ ] Re-archiving notifies again.
- **Test plan:** integration test on invite acceptance while archived, manual script (archive and read both notices).
- **Sources:** our design.
- **Baseline:** `[ ]` no notices.
- **Arabic and RTL:** Both notices are Arabic, and the guest notice omits the reason field entirely.

### PRM-233 Restoring an archived workspace

- **Parent / sub-features:** children PRM-233.1 (who), PRM-233.2 (what returns), PRM-233.3 (conflicts)
- **What it does:** An owner restores the workspace, and everything that was disabled comes back with the exception of tokens that expired while archived.
- **Rules and edge cases:**
  - 1. Only an owner can restore, and restore requires no reason.
  - 2. Tokens disabled by the archive are re-enabled unless their expiry passed, and webhooks resume delivery.
  - 3. Share links that expired while archived stay expired; links still within their window work again.
  - 4. Members keep their roles, and anyone who left while archived is not restored.
  - 5. A restore is refused if the workspace is over its seat limit because of members added elsewhere, with a sentence naming the limit and the excess count.
  - 6. Restore is audited with the actor and the time, and the notice goes to members only.
- **Data:** `workspaces.state`.
- **API and events:** `POST /api/workspaces/:id/restore`; audit `workspace.restored`.
- **UI:** A restore action on the archived row.
- **Repo placement:** `apps/web/src/app/(admin)/settings/`, `packages/core/src/workspaces/archive.ts`.
- **Dependencies:** PRM-230, PRM-125, PRM-106.
- **Acceptance:**
  - [ ] Owner only, no reason required.
  - [ ] Tokens return unless expired.
  - [ ] Expired links stay expired.
  - [ ] People who left are not restored.
  - [ ] The seat check runs with a count.
  - [ ] Members are notified.
- **Test plan:** integration test per rule, manual script (restore after an expiry).
- **Sources:** our design.
- **Baseline:** `[ ]` no restore.
- **Arabic and RTL:** The seat sentence is Arabic with two numerals, the limit and the excess.

### PRM-234 Archiving on a schedule

- **Parent / sub-features:** children PRM-234.1 (rule), PRM-234.2 (notice), PRM-234.3 (exception)
- **What it does:** A workspace with no writes for 12 months can be archived automatically, with a warning 30 days before and a way to keep it active.
- **Rules and edge cases:**
  - 1. Inactivity is measured by the last write of any kind, recorded as a workspace field updated by the write path.
  - 2. The warning goes to owners 30 days before the archive date and names the date.
  - 3. An owner can keep the workspace active with one action, which resets the inactivity clock.
  - 4. A workspace under legal hold, or one with an open data request scoped to it, is skipped and the skip is recorded.
  - 5. The automatic archive is recorded as actor `system` with the rule name.
  - 6. The rule runs once a day and never archives a workspace whose owner has signed in during the last 30 days, since that is evidence of intent to keep it.
- **Data:** `workspaces.last_write_at` (new column, updated by writes).
- **API and events:** a daily job; audit `workspace.archived` with actor `system`.
- **UI:** The warning with the keep-active action.
- **Repo placement:** `packages/core/src/workspaces/archive.ts`, scheduled job.
- **Dependencies:** PRM-230, PRM-117, PRM-232.
- **Acceptance:**
  - [ ] 12 months of inactivity.
  - [ ] A 30 day warning.
  - [ ] One action keeps it active.
  - [ ] Held workspaces are skipped and recorded.
  - [ ] The actor is `system`.
  - [ ] Recent owner sign-in prevents archiving.
- **Test plan:** integration test with a backdated write, manual script (keep a workspace active).
- **Sources:** our design.
- **Baseline:** `[ ]` no inactivity tracking.
- **Arabic and RTL:** The warning is Arabic and gives the date with the app's digit style.

### PRM-235 The archive record

- **Parent / sub-features:** children PRM-235.1 (fields), PRM-235.2 (readers), PRM-235.3 (retention)
- **What it does:** Each archive and restore writes one record, so a workspace's quiet periods are visible in one place.
- **Rules and edge cases:**
  - 1. Fields: workspace id, action (`archived` or `restored`), actor, time, reason when the actor is a person, and the rule name when the actor is `system`.
  - 2. The record is written in the same transaction as the state change.
  - 3. Readers are workspace owners and organization owners.
  - 4. The record is kept for the life of the workspace, since it explains gaps in activity.
  - 5. Records are never edited, and a correction is a new record referencing the old one.
  - 6. The admin settings page shows the last three records with a link to the full list.
- **Data:** `workspace_archive_events` (new): `id`, `workspace_id`, `action`, `actor`, `reason`, `rule`, `at`.
- **API and events:** `GET /api/workspaces/:id/archive/history`.
- **UI:** The history list in workspace settings.
- **Repo placement:** `packages/core/src/workspaces/archive.ts`, `apps/web/src/app/(admin)/settings/`.
- **Dependencies:** PRM-230, PRM-233, PRM-043.
- **Acceptance:**
  - [ ] Six fields.
  - [ ] Written in the same transaction.
  - [ ] Two reader groups.
  - [ ] Kept for the life of the workspace.
  - [ ] Never edited.
  - [ ] Last three shown.
- **Test plan:** unit test on the writer, manual script (archive, restore, read the history).
- **Sources:** our design.
- **Baseline:** `[ ]` no record.
- **Arabic and RTL:** Action names are two fixed Arabic labels.

### PRM-236 Deleting an archived workspace

- **Parent / sub-features:** children PRM-236.1 (extra step), PRM-236.2 (window), PRM-236.3 (record)
- **What it does:** Deleting an archived workspace requires a second confirmation that names what will be lost, and a 30 day window before the purge.
- **Rules and edge cases:**
  - 1. The confirmation requires typing the workspace name, because the workspace is not visible in the active list and a misclick is easy.
  - 2. The dialog lists item count, member count and guest count, all read at the time of the dialog.
  - 3. Deletion is a soft delete for 30 days, and restore during that window returns the workspace to archived rather than active.
  - 4. After the window the purge runs and the audit log entries for the workspace are kept per PRM-116.
  - 5. Members and guests are told once at deletion and once at purge, and the purge notice is the last message from the workspace.
  - 6. A workspace under legal hold cannot be deleted, and the refusal names the hold.
- **Data:** `workspaces.deleted_at`, purge job.
- **API and events:** `DELETE /api/workspaces/:id`; audit `workspace.deleted`, `workspace.purged`.
- **UI:** The typed confirmation and the counts.
- **Repo placement:** `apps/web/src/app/(admin)/settings/`, `packages/core/src/workspaces/archive.ts`.
- **Dependencies:** PRM-230, PRM-156, PRM-117.
- **Acceptance:**
  - [ ] Typed name confirmation.
  - [ ] Three counts are shown.
  - [ ] A 30 day soft delete with restore to archived.
  - [ ] Audit entries survive the purge.
  - [ ] Two notices.
  - [ ] Held workspaces are refused.
- **Test plan:** integration test with a purge on a short window, manual script (delete and restore).
- **Sources:** our design.
- **Baseline:** `[ ]` no archive-specific delete path.
- **Arabic and RTL:** The confirmation field accepts the name as typed, which may be Latin, with an Arabic label.

### PRM-237 Archive and search

- **Parent / sub-features:** children PRM-237.1 (default), PRM-237.2 (toggle), PRM-237.3 (results)
- **What it does:** Search excludes archived workspaces by default and includes them when the person asks, with results labelled by state.
- **Rules and edge cases:**
  - 1. The default scope is active workspaces plus the current one if it is archived.
  - 2. A toggle includes archived workspaces, and the toggle state is remembered per person.
  - 3. An archived result carries an archived label in the result row.
  - 4. Opening an archived result works, and the read-only banner appears.
  - 5. Search inside an archived workspace searches only that workspace, as usual.
  - 6. A person who has no access to an archived workspace never sees its results, archived or not.
- **Data:** no new table.
- **API and events:** search route takes a `states` parameter.
- **UI:** The toggle and the result label.
- **Repo placement:** `packages/core/src/search/index.ts`, `apps/web/src/app/(app)/search/`.
- **Dependencies:** PRM-231, PRM-034.
- **Acceptance:**
  - [ ] Archived is excluded by default.
  - [ ] The toggle is remembered.
  - [ ] Results carry a label.
  - [ ] Opening works with the banner.
  - [ ] In-workspace search is unchanged.
  - [ ] No access means no results.
- **Test plan:** integration test on the default scope, manual script (search across states).
- **Sources:** our design.
- **Baseline:** `[ ]` search has no state filter.
- **Arabic and RTL:** The label is one Arabic word placed at the end of the row in RTL.

### PRM-238 Archive and exports

- **Parent / sub-features:** children PRM-238.1 (allowed), PRM-238.2 (policy), PRM-238.3 (manifest)
- **What it does:** An owner can export an archived workspace, and the export is the supported way to take a workspace out of the product before deleting it.
- **Rules and edge cases:**
  - 1. Export is allowed for owners while archived, even though writes are not, because export is read.
  - 2. The workspace export policy (PRM-115) still applies, and a workspace that blocked export keeps blocking it.
  - 3. The manifest names the workspace, the archive date and the item count at archive time and at export time, so a difference is visible.
  - 4. The export is produced by the same generator as PRM-214, so the format is one format.
  - 5. A guest cannot export an archived workspace, per PRM-152.
  - 6. The export is audited with the row counts.
- **Data:** no new table.
- **API and events:** the export route accepts archived workspaces for owners.
- **UI:** The export action in the archived workspace settings.
- **Repo placement:** `packages/core/src/privacy/archive.ts`, `apps/web/src/app/(admin)/settings/`.
- **Dependencies:** PRM-231, PRM-214, PRM-115.
- **Acceptance:**
  - [ ] Owners can export while archived.
  - [ ] The export policy still applies.
  - [ ] The manifest has both counts and the archive date.
  - [ ] One generator is used.
  - [ ] Guests cannot export.
  - [ ] The export is audited with counts.
- **Test plan:** integration test on the policy case, manual script (export an archived workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` export requires an active workspace.
- **Arabic and RTL:** The manifest labels are Arabic with field names in Latin.

### PRM-239 Archiving does not weaken security settings

- **Parent / sub-features:** children PRM-239.1 (policies), PRM-239.2 (locks), PRM-239.3 (check)
- **What it does:** Policies, locks and access rules stay in force while archived, and an archive does not become a way around them.
- **Rules and edge cases:**
  - 1. Workspace policies stay applied, including sharing and export restrictions.
  - 2. Locks on items stay locked, and unlocking an item while archived is refused like any other write.
  - 3. The read-only rule is enforced by the resolver before any capability check, so a stale grant cannot write.
  - 4. Restoring does not reset any policy, and the policy values are the ones from before the archive.
  - 5. A policy change while archived is refused, since changing a policy is a write.
  - 6. A test archives a workspace with a locked item and asserts that both the lock and the read-only rule hold.
- **Data:** no new table.
- **API and events:** the resolver order is asserted by the test.
- **UI:** none.
- **Repo placement:** `packages/core/src/permissions/index.ts`, tests `packages/core/tests/archived-readonly.test.ts` (new).
- **Dependencies:** PRM-231, PRM-083, PRM-086.
- **Acceptance:**
  - [ ] Policies stay applied.
  - [ ] Locks stay and unlocking is refused.
  - [ ] Read-only is checked first.
  - [ ] Restore resets nothing.
  - [ ] Policy changes are refused.
  - [ ] The combined test exists.
- **Test plan:** the combined test in CI, manual script (archive a workspace with a locked item).
- **Sources:** our design.
- **Baseline:** `[ ]` no archived state to test.
- **Arabic and RTL:** No interface text.
