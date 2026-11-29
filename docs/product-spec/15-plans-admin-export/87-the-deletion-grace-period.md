# 15.87 The deletion grace period

Header: repo read at branch head `ddb9e9af` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the window between "delete this workspace" and the bytes actually going: the hold, the restore, and the final purge. Workspace deletion is ENT-001's family; the export safety net is CEX-001's family; the audit log is PRM-040's family.

Read in the tree before writing:

- ENT-001 owns the deletion act and its preconditions. This file owns the waiting period after it: what still exists, who can undo, and when nothing can.

### DGR-001 Deleting a workspace starts a stated grace period during which the workspace is frozen, hidden and fully restorable

- **Parent / sub-features:** root of 15.87, beside ENT-001. Children DGR-002 (restoring), DGR-003 (the purge).
- **What it does:** The delete act moves the workspace into a grace state for a stated number of days: members lose access, the workspace vanishes from lists, every row survives untouched.
- **Rules and edge cases:**
  - 1. The grace window is stated in days at the point of deletion and in the confirmation mail, because "a while" is not a deadline an owner can plan a regret around.
  - 2. During grace the workspace serves nothing: no logins into it, no public forms, no embeds, no API, all answering with a plain gone-state, because a half-alive deleted workspace is a zombie that confuses members, respondents and integrations alike.
  - 3. Billing stops at the delete act per the plan family's rules, and the grace state is free, because charging rent for a frozen workspace is a fee for our caution.
  - 4. Members are told once at deletion that the workspace is scheduled for deletion with the date, per the mail discipline (MLG-001's family), because people keep working in a doomed workspace when nobody tells them.
  - 5. The audit log records the deletion act with the grace deadline (PRM-040's rules), because the day the window ends is a fact someone will ask about.
  - 6. A test deletes and asserts the frozen behavior on every surface with the data intact.
- **Data:** `workspaces.deletion_scheduled_at` (`new` column, migration placeholder 066).
- **API and events:** the delete path. Event `workspace.deletion_scheduled` with the purge date.
- **UI:** the gone-state pages, the owner banner with the deadline.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** ENT-001, PLN-001, PRM-040, MLG-001.
- **Acceptance:**
  - [ ] Stated window, frozen surfaces.
  - [ ] Billing stops, grace is free.
  - [ ] Members told once, audited.
- **Test plan:** a frozen-surfaces test.
- **Sources:** our design.
- **Baseline:** `[ ]` no grace state exists; deletion handling beyond ENT-001's act is unspecified.
- **Arabic and RTL:** The gone-state pages and mails are translated.

### DGR-002 The owner alone can restore during grace, in one act, and everything comes back as it was

- **Parent / sub-features:** DGR-001. Children DGR-002.1 (who and how), DGR-002.2 (what comes back).
- **What it does:** The owner sees the deleted workspace on a stated recovery screen with its deadline; one confirmed act restores full access for all members.
- **Rules and edge cases:**
  - 1. Restore is the owner role only, because a frozen workspace is still the owner's property and a member reviving it is a mutiny, not a feature.
  - 2. The restore returns everything: members, forms, responses, decks, settings, schedules (re-armed from now, never a backlog, per SCX-003's no-catch-up rule), because a restore that picks and chooses is a migration, not an undo.
  - 3. The owner is warned at restore if the plan lapsed during grace and what that means (limits apply until re-subscribed), because restoring into silently degraded service is a surprise we can state in one line.
  - 4. Restore is impossible after the purge, and the recovery screen says the deadline plainly on every visit, because the difference between "hard" and "impossible" is the whole window.
  - 5. A test deletes, restores inside the window, and asserts full state; a test attempts restore after the window and asserts refusal.
- **Data:** the grace column clears; no other writes beyond re-arming schedules.
- **API and events:** `workspace_restore` mutation. Event `workspace.restored`.
- **UI:** the recovery screen with the deadline, the restore confirm.
- **Repo placement:** the workspace service (`new`), tests (`new`).
- **Dependencies:** DGR-001, ENT-001, SCX-003, PLN-001.
- **Acceptance:**
  - [ ] Owner-only restore.
  - [ ] Everything returns, no backlog.
  - [ ] Deadline stated; after it, impossible.
- **Test plan:** a restore test; a late-restore test.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore exists.
- **Arabic and RTL:** The recovery screen is translated.

### DGR-003 At the deadline the purge runs, and it is total, verified and audited - no rows, no files, no shadow copies

- **Parent / sub-features:** DGR-001. Children DGR-003.1 (the purge), DGR-003.2 (the proof).
- **What it does:** A scheduled job purges workspaces past their deadline: every row and file removed, the export bundles included; the audit log keeps only the deletion facts.
- **Rules and edge cases:**
  - 1. The purge covers the workspace's rows across every table and its stored files, enumerated in the code with a test per table, because a purge that forgets a table is a data-retention policy written by accident.
  - 2. Export bundles of the workspace are purged too and their download links die, per IDO-001's rules extended, because an export that outlives its workspace is a copy of the data wearing a link.
  - 3. The audit log keeps the minimal facts (the deletion act, the purge run, the date, the actor id), per PRM-040's minimization rule, because an audit trail that keeps the data is not an audit trail.
  - 4. The purge is idempotent and resumable, because a purge that half-runs and cannot resume leaves a workspace in a state with no name.
  - 5. A test purges a seeded workspace and asserts zero rows across the enumerated tables and dead file links.
- **Data:** the purge job and its run record (`new`, migration placeholder 066).
- **API and events:** none external. Event `workspace.purged` (audit only).
- **UI:** none; the recovery screen stops listing the workspace after purge.
- **Repo placement:** the workspace service and a maintenance job (`new`), tests (`new`).
- **Dependencies:** DGR-001, IDO-001, PRM-040.
- **Acceptance:**
  - [ ] Total purge, per-table tested.
  - [ ] Bundles and links die.
  - [ ] Idempotent and resumable.
- **Test plan:** a full-purge test.
- **Sources:** our design.
- **Baseline:** `[ ]` no purge exists.
- **Arabic and RTL:** No new copy.
