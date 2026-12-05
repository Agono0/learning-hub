# 15.35 Importing members in bulk

**Status:** reachable - `packages/core/src/admin/member-import.ts` exists and the import graph reaches it; `packages/core/tests/admin-member-import.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owned by no one until now: inviting many members at once from a spreadsheet, with a dry run, per-row results and honest handling of the rows that fail. Invitations are `14-invitations-and-joining.md` (INV-001 to INV-004); roles are ADX-002; seats are ENT-004.

Read in the tree before writing:

- No member or import table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- INV-001 owns inviting one member; a bulk import produces exactly those invitations, one per accepted row, and this file states that nothing about a bulk invite differs from a single one once created.
- ENT-004 owns the seat rule; the dry run checks the whole file against it before a single invite goes out, and this file states that check.

### CSV-001 The import takes a stated file shape and shows a dry run before anything sends

- **Parent / sub-features:** root of 15.35. Children CSV-002 (per-row results), CSV-003 (what the invites are once sent).
- **What it does:** The owner uploads a file of addresses and roles, and the import shows exactly what it would do, row by row, before a single invitation exists.
- **Rules and edge cases:**
  - 1. The file shape is stated with a downloadable example: one address per row with an optional role, in a stated format, and a pasted list is accepted with the same rules, so nobody needs spreadsheet software to invite ten people.
  - 2. The dry run classifies every row: would invite, already a member, already invited, invalid address, unknown role, and each class is shown with its rows and counts before anything is sent.
  - 3. The dry run checks the seat rule (ENT-004) against the would-invite count and says plainly when the file exceeds the plan, with the number that fit.
  - 4. Role names in the file match the workspace's own roles (ADX-002), case-folded and trimmed; an unknown role is a row error, never a silent default to the most powerful role, and the default when the column is empty is the stated least-privilege role.
  - 5. The dry run costs nothing and creates nothing; running it twice on the same file gives the same classes, and a test asserts the idempotence.
  - 6. A test uploads a file with each row class and asserts the classes and counts.
  - 7. A test uploads an over-seat file and asserts the plain statement with the fitting number.
  - 8. A test uses an unknown role and asserts the row error, and an empty role and asserts the stated default.
- **Data:** the import run row (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/members/import` with `dry_run` (`new`). No events for the dry run.
- **UI:** the upload, the example file and the dry-run report.
- **Repo placement:** core `packages/core/src/admin/member-import.ts` (`new`), tests (`new`).
- **Dependencies:** INV-001, ADX-002, ENT-004.
- **Acceptance:**
  - [ ] A stated shape with an example and a paste path.
  - [ ] Every row classified with counts before sending.
  - [ ] The seat check runs on the whole file first.
  - [ ] Unknown roles error; empty roles get the stated least-privilege default.
  - [ ] The dry run creates nothing and is idempotent.
- **Test plan:** a class test; a seat test; a role test; an idempotence test.
- **Sources:** our design.
- **Baseline:** `[ ]` no import exists.
- **Arabic and RTL:** The report is translated; addresses stay Latin.

### CSV-002 The real run reports per row, finishes what it can, and never half-sends a row

- **Parent / sub-features:** CSV-001. Children CSV-002.1 (the run), CSV-002.2 (the report).
- **What it does:** On confirm, the import creates one ordinary invitation per accepted row, reports every row's outcome, and a row either fully invites or fully does not.
- **Rules and edge cases:**
  - 1. Each accepted row creates exactly the invitation INV-001 would create, with the role the row named, so a bulk invite is indistinguishable from a hand-sent one afterwards.
  - 2. The run processes rows independently: a failing row is reported with its reason and never blocks or rolls back other rows, because row nine's typo is not row ten's problem.
  - 3. A row's invite is atomic: the row either has a complete invitation or nothing, and a crash mid-run leaves each row in one of those two states, with the report showing which.
  - 4. The report lists every row with its outcome and reason, downloadable for the owner's records, and the counts match the dry run's classes except where the world changed between the two, which the report notes.
  - 5. Re-running the same file after a completed run is safe: already-invited rows classify as already invited, and a test asserts no duplicate invite is ever created.
  - 6. A test runs an import and asserts per-row outcomes matching INV-001's shape.
  - 7. A test fails one row and asserts the others complete and the reason is reported.
  - 8. A test re-runs the file and asserts no duplicates.
- **Data:** the import run and its row results (`new`).
- **API and events:** `POST /api/workspaces/:id/members/import` (confirmed) (`new`). Events `member.import.completed`.
- **UI:** the run report and its download.
- **Repo placement:** core `packages/core/src/admin/member-import.ts` (`new`), worker runner (`new`), tests (`new`).
- **Dependencies:** CSV-001, INV-001, INV-002.
- **Acceptance:**
  - [ ] Each row yields an ordinary INV-001 invitation.
  - [ ] Rows are independent; failures carry reasons.
  - [ ] No row is ever half-invited.
  - [ ] The report is per-row, downloadable, honest about drift.
  - [ ] Re-runs never duplicate.
- **Test plan:** a shape test; an independence test; an atomicity test; a re-run test.
- **Sources:** our design.
- **Baseline:** `[ ]` no run exists.
- **Arabic and RTL:** The report is translated; reasons are translated.

### CSV-003 Bulk invites behave like all invites afterwards, and the run is on the record

- **Parent / sub-features:** CSV-001. Children CSV-003.1 (no special class), CSV-003.2 (the audit).
- **What it does:** After the run, the imported invitations live in the ordinary invitation list with their origin marked, and the run itself is audited with its counts and its file's fingerprint.
- **Rules and edge cases:**
  - 1. Imported invites appear in the invitation list (INV-001) marked as from an import, with the run named, so an owner can answer "where did these come from" in one look.
  - 2. Every normal invitation action works on them identically: resend, revoke, change role, and no imported invite is stickier than a hand-sent one.
  - 3. The run writes one audit row (PRM-040) with the counts per class and a fingerprint of the file, never the file's contents, so the record proves what happened without keeping a copy of everyone's addresses.
  - 4. Revoking a whole run's invites is one stated action on the run's report, for the day the wrong file went out; the confirm names the count, and already-accepted invites are listed as unaffected, because a joined member is removed by ADX-003, not by revoking.
  - 5. A test imports and asserts the origin mark and the ordinary actions.
  - 6. A test asserts the audit row holds counts and fingerprint, not contents.
  - 7. A test revokes a run and asserts the count, the unaffected list and the confirm.
- **Data:** the run row and the invites' origin mark (CSV-002).
- **API and events:** `POST /api/workspaces/:id/members/import/:id/revoke` (`new`). Events `member.import.revoked`.
- **UI:** the origin mark and the revoke action.
- **Repo placement:** core `packages/core/src/admin/member-import.ts` (`new`), tests (`new`).
- **Dependencies:** CSV-002, INV-001, ADX-003, PRM-040.
- **Acceptance:**
  - [ ] Imported invites are ordinary invites with an origin mark.
  - [ ] Resend, revoke and role change work identically.
  - [ ] The audit row holds counts and a fingerprint, never contents.
  - [ ] Run-level revoke exists with accepted invites named unaffected.
- **Test plan:** an origin test; an audit-content test; a revoke test.
- **Sources:** our design.
- **Baseline:** `[ ]` no run record exists.
- **Arabic and RTL:** The marks and confirms are translated.
