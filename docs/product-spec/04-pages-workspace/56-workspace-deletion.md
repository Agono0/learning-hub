# 04.56 Workspace deletion and recovery

Deleting a whole workspace. Backups are 04.23; account deletion is outside this lane.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No workspace deletion flow exists.

### PGS-660 [ ] Who can delete

- **Parent / sub-features:** parent PGS-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Only the workspace owner can start deletion.
- **Rules and edge cases:**
  1. Only the workspace owner can start deletion.
  2. Deletion needs recent sign in within 10 minutes.
  3. The dialog shows page, file and member counts.
  4. The owner must type the workspace name.
  5. Deleting the last workspace of an account is allowed with a notice.
  6. Members are told before deletion starts.
  7. The action is blocked while a restore is running.
  8. Start is an audit event.
- **Data:** none.
- **API and events:** `POST /api/workspaces/[id]/delete`.
- **UI:** danger zone in settings.
- **Repo placement:** `packages/core/src/workspace/delete.ts` (new).
- **Dependencies:** members directory (04.41)
- **Acceptance:**
  - [ ] Typed name is required.
  - [ ] Old sign in is refused.
  - [ ] Counts are shown.
- **Test plan:** delete tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Typed name uses normalized text.

### PGS-661 [ ] Grace period

- **Parent / sub-features:** parent PGS-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Deletion is scheduled with a 30 day grace period, matching the recovery window in PGS-007 rule 5.
- **Rules and edge cases:**
  1. Deletion is scheduled with a 30 day grace period, matching the recovery window in PGS-007 rule 5.
  2. The workspace is read only during grace.
  3. Members see a banner with the date.
  4. The owner can cancel at any time in grace.
  5. Cancel restores write access at once.
  6. Reminders go to the owner at 7 days and 1 day before final deletion.
  7. Exports remain available during grace.
  8. Sync from devices works read only.
- **Data:** `workspaces.delete_at`. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/[id]/delete/cancel`.
- **UI:** banner and cancel button.
- **Repo placement:** `packages/core/src/workspace/grace.ts` (new).
- **Dependencies:** sync surface (04.24)
- **Acceptance:**
  - [ ] Write is refused in grace.
  - [ ] Cancel restores write.
  - [ ] Reminders at 7 and 1 days.
- **Test plan:** grace tests with a fake clock.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Banner mirrors.

### PGS-662 [ ] Export before delete

- **Parent / sub-features:** parent PGS-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** The dialog offers a full export first.
- **Rules and edge cases:**
  1. The dialog offers a full export first.
  2. Export covers pages, files, comments and history metadata.
  3. Export size is shown before start.
  4. Export is a job with a link valid for 7 days.
  5. Deletion does not wait for export unless chosen.
  6. A failed export is reported and deletion can still go on.
  7. Export links need the owner to sign in.
  8. Export is an audit event.
- **Data:** none new.
- **API and events:** `POST /api/workspaces/[id]/export`.
- **UI:** export step in the dialog.
- **Repo placement:** `packages/core/src/workspace/export-all.ts` (new).
- **Dependencies:** page import, export and print (04.06)
- **Acceptance:**
  - [ ] Link expires in 7 days.
  - [ ] Failed export does not block.
  - [ ] Link needs sign in.
- **Test plan:** export tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Archive names are NFC.

### PGS-663 [ ] Final deletion

- **Parent / sub-features:** parent PGS-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** After grace all data is deleted by a job.
- **Rules and edge cases:**
  1. After grace all data is deleted by a job.
  2. Attachments are deleted within 7 days.
  3. Backups expire on their normal schedule and the dialog says so.
  4. Audit log is kept 30 days for the owner then deleted.
  5. Shared links stop working at grace start.
  6. Member data tied only to this workspace is removed.
  7. The job reports a completion record, without content.
  8. Deletion cannot be undone after this point.
- **Data:** none new.
- **API and events:** job `workspace.purge`.
- **UI:** completion email to owner.
- **Repo placement:** `packages/core/src/workspace/purge.ts` (new).
- **Dependencies:** admin purge (PGS-612)
- **Acceptance:**
  - [ ] Links stop at grace start.
  - [ ] Backups expire on schedule.
  - [ ] Record has no content.
- **Test plan:** purge tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Email translated.

### PGS-664 [ ] Recovery limits

- **Parent / sub-features:** parent PGS-660. Children .1 rules, .2 states, .3 errors.
- **What it does:** Recovery after final deletion is not offered by the app.
- **Rules and edge cases:**
  1. Recovery after final deletion is not offered by the app.
  2. Backups under retention can be restored only by an operator on request, labeled proposal.
  3. No recovery promise is shown in the UI.
  4. The dialog states what is permanent.
  5. Support requests need the owner.
  6. Recovered data keeps ids.
  7. Recovery is never automatic.
  8. Policies are labeled proposals.
- **Data:** none.
- **API and events:** none.
- **UI:** dialog text.
- **Repo placement:** `packages/core/src/workspace/recovery-policy.ts` (new).
- **Dependencies:** backup and restore (04.23)
- **Acceptance:**
  - [ ] Dialog states permanence.
  - [ ] No automatic recovery.
  - [ ] Owner is required.
- **Test plan:** policy tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text translated.
