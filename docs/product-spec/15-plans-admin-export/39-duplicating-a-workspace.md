# 15.39 Duplicating a workspace

**Status:** reachable - `packages/core/src/admin/duplicate-workspace.ts` exists and the import graph reaches it; `packages/core/tests/admin-duplicate-workspace.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns "another one like this one": a new workspace stamped from an existing one's structure. Workspace creation and defaults are `12-workspace-creation-and-defaults.md` (WCR-001's family); export is `05-export-and-archive.md` (XAR-001); members and roles are `04-admin-and-workspace-controls.md` (ADX-001); limits are ENT-001.

Read in the tree before writing:

- `packages/db/src/backup.ts` has `backupAll`/`restoreAll` with `BACKUP_VERSION = 1`: the shape of a full copy exists; this file rides it and states what is deliberately left behind.
- No workspace row exists in `packages/db/src/schema.ts` at this reading; workspace-scoped duplication rules are stated against the workspace model the spec files share, with new rows marked `[ ]` new, migration number placeholder.
- XAR-001's manifest rules bind: a duplicate that leaves something behind says so, in writing, before it runs.

### DWS-001 The owner picks what carries over, and people never do

- **Parent / sub-features:** root of 15.39. Children DWS-002 (the run), DWS-003 (what the copy is not).
- **What it does:** An owner duplicates a workspace into a new one; the dialog lists what carries over, structure, settings, templates and content, and what never does, members, invitations, billing and history, before anything runs.
- **Rules and edge cases:**
  - 1. The choice set is stated: structure and settings always; content is one switch; personal study history, members, open invitations (INV-001's family), API credentials and billing state are never copied, and the dialog says each one aloud.
  - 2. Members never carry over, including the duplicating owner's teammates: the new workspace starts with exactly one member, the owner who ran the copy, because a copied membership is an access grant nobody was asked about.
  - 3. The new workspace is on the duplicating owner's own plan, and content that would exceed its limits (ENT-001) is refused before the run with the offending meter named, never truncated mid-copy.
  - 4. The name defaults to the original's name with a stated suffix and can be edited before the run; slug and domain rules are the creation file's own (WCR-001's family).
  - 5. Duplicating runs on the owner's authority over the source workspace; a non-owner never sees the action, stated in the roles the matrix gives (PRM-005).
  - 6. A test duplicates with each switch and asserts the carry-over list matches the dialog's promises.
  - 7. A test duplicates as a non-owner and asserts refusal.
  - 8. A test duplicates into a plan that cannot hold the content and asserts the pre-run refusal with the meter named.
- **Data:** a `workspace_duplications(id, source_workspace_id, new_workspace_id, actor_id, choices, state, created_at)` record (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/duplicate` (`new`). Events `workspace.duplicated`.
- **UI:** the duplicate dialog with the carry-over list.
- **Repo placement:** core `packages/core/src/admin/duplicate-workspace.ts` (`new`), tests (`new`).
- **Dependencies:** WCR-001, ENT-001, PRM-005, INV-001.
- **Acceptance:**
  - [ ] The dialog lists what carries and what never does.
  - [ ] The copy starts with exactly one member.
  - [ ] Over-limit copies are refused before running, meter named.
  - [ ] Only an owner can duplicate.
- **Test plan:** a carry-over test; a role test; a limit test.
- **Sources:** our design; `backupAll` was read in the tree.
- **Baseline:** `[ ]` no duplication exists.
- **Arabic and RTL:** The dialog is translated; the suffix follows the locale's convention.

### DWS-002 The copy runs as a stated job with a manifest, like an export with a target

- **Parent / sub-features:** DWS-001. Children DWS-002.1 (the job), DWS-002.2 (the manifest).
- **What it does:** The duplication runs in the background on the backup/restore shape, writes a manifest of what was copied and what was left, and lands the owner in the finished workspace.
- **Rules and edge cases:**
  - 1. The run follows the `backupAll`/`restoreAll` shape into the new workspace's scope, so the copy path is the same code the recovery path already trusts, not a second copier to keep honest.
  - 2. The job reports progress like an export (XAR-001's family) and the new workspace appears only complete: a half-stamped workspace is never visible to anyone.
  - 3. The manifest lists every object type copied and every type left behind with its reason, mirroring XAR-001's rule, so "where did my members go" has a written answer.
  - 4. A failed run leaves no partial workspace: the new workspace is removed and the job record says where it stopped, because a ghost half-workspace is worse than an error message.
  - 5. While the job runs, the source workspace is fully usable; the copy reads a consistent snapshot and never locks the source.
  - 6. A test runs a copy and asserts the manifest's copied and left-behind lists.
  - 7. A test forces a failure and asserts no partial workspace remains.
  - 8. A test edits the source mid-run and asserts the copy matches the snapshot, not the edit.
- **Data:** the duplication record (DWS-001).
- **API and events:** part of DWS-001's route. Events `workspace.duplication.completed`, `workspace.duplication.failed`.
- **UI:** the progress view and the completion handoff.
- **Repo placement:** core `packages/core/src/admin/duplicate-workspace.ts` (`new`), tests (`new`).
- **Dependencies:** DWS-001, XAR-001.
- **Acceptance:**
  - [ ] One copier, on the backup shape.
  - [ ] The new workspace appears only complete.
  - [ ] The manifest lists copied and left-behind with reasons.
  - [ ] Failure leaves no partial workspace.
  - [ ] The source stays usable and the copy is a snapshot.
- **Test plan:** a manifest test; a failure test; a snapshot test.
- **Sources:** our design; `BACKUP_VERSION` and the backup module were read in the tree.
- **Baseline:** `[~]` backup and restore exist; the duplication job is `[ ]`.
- **Arabic and RTL:** The manifest's reasons are translated; object names keep their own direction.

### DWS-003 The copy is not a link, a sync, or a fork, and the record says what happened

- **Parent / sub-features:** DWS-001. Children DWS-003.1 (independence), DWS-003.2 (the audit).
- **What it does:** After the run the two workspaces share nothing; the source's record shows the copy was made, and the copy's record shows where it came from, once, as history.
- **Rules and edge cases:**
  - 1. No ongoing link exists: edits in either workspace never propagate, and no UI hints at a relationship after the day of the copy, because a silent coupling between workspaces is a data-leak in waiting.
  - 2. The audit log (PRM-040) in the source records the duplication with actor, time and choices; the copy's fresh audit log opens with its creation and its origin, and both entries are ordinary audit rows.
  - 3. The copy gets no access to the source's credentials, webhooks or automation secrets: automation definitions can carry over per the dialog, but their secrets are blank and the settings screen says so on first visit.
  - 4. Deleting either workspace is ordinary deletion (ADX-006) with no mention of the other.
  - 5. A workspace can be duplicated repeatedly and a copy can be duplicated; each run is independent with its own manifest.
  - 6. A test asserts both audit entries with their choices and origin.
  - 7. A test asserts carried-over automations hold no secrets.
  - 8. A test asserts no cross-workspace effect after the run.
- **Data:** the duplication record (DWS-001).
- **API and events:** part of DWS-001's route. No new events.
- **UI:** the first-visit note about blanked secrets.
- **Repo placement:** core `packages/core/src/admin/duplicate-workspace.ts` (`new`), tests (`new`).
- **Dependencies:** DWS-001, DWS-002, PRM-040, ADX-006.
- **Acceptance:**
  - [ ] No link after the run.
  - [ ] Both audit logs record the copy.
  - [ ] Secrets never carry over; the blank state is announced.
  - [ ] Deletion is ordinary on both sides.
- **Test plan:** an audit test; a secrets test; an independence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no duplication record exists.
- **Arabic and RTL:** The note and audit entries are translated.
