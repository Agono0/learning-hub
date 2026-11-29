# 15.42 Exporting the member list

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the roster as a document: the member list out of the app and into a file the owner can file, mail to their auditor, or reconcile against payroll. The member list is ADX-001; roles are ADX-002; exports are `05-export-and-archive.md` (XAR-001); per-member usage is `38-per-member-usage-breakdown.md` (USG-001).

Read in the tree before writing:

- USG-003 already established that per-member data exports with role scoping and audited reads; this file follows those rules and cites them rather than restating.
- The roster is small data: no job and no expiring link is needed at this scale, and MEX-001 says when that changes.
- The CSV discipline (CSV-002's family) binds: header naming, locale formats, and the stand-alone file rule.

### MEX-001 The owner exports the roster as CSV with the fields a roster needs and no more

- **Parent / sub-features:** root of 15.42. Children MEX-002 (the boundaries), MEX-003 (the record).
- **What it does:** The member screen offers export; the CSV carries each member's name, email, role, join date and state, in the workspace's locale formats, with the workspace and date on its first lines.
- **Rules and edge cases:**
  - 1. The columns are: name, email, role, joined date, last state change, and nothing about activity, because a roster is an administrative document, not a report card (USG-002's boundary applied here).
  - 2. Pending invitations are included as their own section or rows marked pending, under INV-001's vocabulary, because a headcount that ignores the invited is a headcount that lies by omission.
  - 3. The file names the workspace, the export date and the generating member on its first lines, per the stand-alone export rule (CSV-002's family).
  - 4. The export is generated on request and downloads directly; if a workspace's member count ever justifies a job, the export-job rules (XAR-001's family) apply and the screen says so.
  - 5. Roles follow USG-003's scoping: owners and the stated admin roles export the full roster; a member's export, where offered at all, carries their own row only.
  - 6. A test exports and asserts the column set, the pending rows and the header lines.
  - 7. A test exports as each role and asserts the scoping.
- **Data:** no new tables; reads the member and invitation rows.
- **API and events:** `GET /api/workspaces/:id/members.csv` (`new`). No events.
- **UI:** the export action on the member screen.
- **Repo placement:** core `packages/core/src/admin/member-export.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, ADX-002, USG-003, CSV-002.
- **Acceptance:**
  - [ ] The column set is the stated administrative one.
  - [ ] Pending invites are present and marked.
  - [ ] Header lines name workspace, date and exporter.
  - [ ] Direct download at roster scale; job rules if that changes.
  - [ ] Role scoping follows USG-003.
- **Test plan:** a content test; a scoping test.
- **Sources:** our design.
- **Baseline:** `[ ]` no roster export exists.
- **Arabic and RTL:** Headers are translated per CSV-002; names keep their direction.

### MEX-002 The roster never carries usage, activity or contact data beyond the email on the member row

- **Parent / sub-features:** MEX-001. Children MEX-002.1 (the exclusions), MEX-002.2 (the growth rule).
- **What it does:** The export's column set is fixed by rule; adding a column requires it to be administrative identity or state, never behavior, and the rule is stated where the export is built.
- **Rules and edge cases:**
  - 1. Excluded by stated rule: usage counts, last-active, review or study data, IP or device facts, and anything derived from them; the list is written next to the export code so a later feature cannot drift one in.
  - 2. The email column is the one on the member row, the address the person joined with; no secondary or recovered addresses are hunted up for the file.
  - 3. Usage has its own view and export (USG-001, USG-003) with its own audited rules, and the roster screen links there rather than growing columns, because two purposes in one file is how exports become dossiers.
  - 4. The export appears in no automation and no schedule: it is a document a person makes, not a feed.
  - 5. A test audits the column set against the exclusion list.
  - 6. A test asserts no automation or schedule can invoke the export.
- **Data:** no new data.
- **API and events:** part of MEX-001's route. No new events.
- **UI:** the link to the usage view.
- **Repo placement:** core `packages/core/src/admin/member-export.ts` (`new`), tests (`new`).
- **Dependencies:** MEX-001, USG-001, USG-002.
- **Acceptance:**
  - [ ] The exclusion list is stated and enforced.
  - [ ] One email, from the member row.
  - [ ] Usage stays in its own surface.
  - [ ] No automation or schedule reaches it.
- **Test plan:** a column audit; a no-automation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export exists to bound.
- **Arabic and RTL:** No additional text.

### MEX-003 Every export writes an audit row, and the file says who made it

- **Parent / sub-features:** MEX-001. Children MEX-003.1 (the audit), MEX-003.2 (the file's own honesty).
- **What it does:** Each roster export is recorded with actor and time (AUD-001), and the file itself names its generator, so a leaked roster is traceable to its making, not to a mystery.
- **Rules and edge cases:**
  - 1. The audit row records the actor, the time and the row count, following USG-003's read-audit rule for per-member data.
  - 2. The file's header lines carry the exporting member's name, per MEX-001 rule 3, because a roster that cannot name its origin is a roster that can circulate consequence-free.
  - 3. The member screen notes that exports are logged, per USG-003's notice rule, so exporting is done in the open by design.
  - 4. There is no per-export approval step; the roles gate and the audit are the control, stated here so nobody files a ticket asking for a workflow.
  - 5. A test exports and asserts the audit row's actor, time and count.
  - 6. A test reads the screen and asserts the logged notice.
- **Data:** the audit rows (MEX-001).
- **API and events:** part of MEX-001's route. No new events.
- **UI:** the logged notice on the member screen.
- **Repo placement:** core `packages/core/src/admin/member-export.ts` (`new`), tests (`new`).
- **Dependencies:** MEX-001, USG-003, AUD-001.
- **Acceptance:**
  - [ ] An audit row per export.
  - [ ] The file names its maker.
  - [ ] The screen says exports are logged.
  - [ ] No approval workflow, stated.
- **Test plan:** an audit test; a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no export record exists.
- **Arabic and RTL:** The notice is translated.
