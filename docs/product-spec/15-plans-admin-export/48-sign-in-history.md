# 15.48 Sign-in history

**Status:** reachable - `packages/core/src/account/signin-history.ts` exists and the import graph reaches it; `packages/core/tests/account-signin-history.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the past tense of access: a member's own sign-in history, and what an owner can see for their workspace's members. Active sessions and remote sign-out are `26-member-sessions-and-devices.md` (that file owns the present tense); audit is PRM-040; suspension is `19-suspension-and-legal-hold.md` (SUS entries).

Read in the tree before writing:

- 26's file owns the list of live sessions; this file owns the finished record: sign-ins, sign-outs and failures, and the boundary between the two is stated in SGH-001.
- The audit log (PRM-040) is the compliance surface; the sign-in history is the member-facing reading of their own access events, and SGH-002 keeps the two from drifting.
- The history table is `[ ]` new, migration number placeholder, derived from the sign-in events the platform already records.

### SGH-001 Every member can read their own sign-in history: when, where from, and how it ended

- **Parent / sub-features:** root of 15.48. Children SGH-002 (the owner's view), SGH-003 (retention and the honest gaps).
- **What it does:** The account security page lists the member's sign-ins: time, device, approximate place, how the session ended, and any failed attempts, newest first.
- **Rules and edge cases:**
  - 1. Each row carries the sign-in time, the device description, the approximate place at the same precision 26's file uses, and the ending: signed out, expired, revoked remotely, or still live with a link to the live list.
  - 2. Failed attempts on the member's own account appear in their history marked as failures, because "someone tried my password last night" is exactly what this page exists to reveal.
  - 3. The place is approximate by the same rule as the live list, and the row says so, because a map pin implies a precision the data does not have.
  - 4. The history is the member's own only: no member ever reads another's rows through this page, and the owner's view (SGH-002) is a separate surface with its own rules.
  - 5. Rows paginate by the shared cursor contract (PAPI-006's family), because a long history must not arrive as one endless page.
  - 6. A test signs in, out, fails and revokes, and asserts each row kind with its ending.
  - 7. A test asserts a member cannot read another member's rows.
  - 8. A test pages a long history and asserts cursor stability.
- **Data:** `signin_history(id, member_id, at, device, place, outcome, ended_at, end_kind)` (`new`), migration number placeholder.
- **API and events:** `GET /api/account/signins` (`new`). No events; reads only.
- **UI:** the history section on the security page.
- **Repo placement:** core `packages/core/src/account/signin-history.ts` (`new`), tests (`new`).
- **Dependencies:** PRM-040, PAPI-006.
- **Acceptance:**
  - [ ] Rows carry time, device, approximate place and ending.
  - [ ] Failures appear, marked.
  - [ ] Place precision is stated as approximate.
  - [ ] Own history only.
  - [ ] Cursor pagination.
- **Test plan:** a row-kind test; an isolation test; a pagination test.
- **Sources:** our design.
- **Baseline:** `[ ]` no history view exists.
- **Arabic and RTL:** The page is translated; times and places use the locale's formats.

### SGH-002 The owner sees sign-in facts for their workspace's members, scoped and stated

- **Parent / sub-features:** SGH-001. Children SGH-002.1 (the owner's surface), SGH-002.2 (the boundaries).
- **What it does:** Owners and the stated admin roles can read sign-in history for members of their workspace, per member, with the same row shape; the access is gated, noticed, and audited.
- **Rules and edge cases:**
  - 1. The owner's view is per member, opened from the member list, with the roles that may read it stated on the surface, per the matrix's discipline (PRM-005's family).
  - 2. The view shows the same rows the member sees; there is no owner-only secret detail, because a two-tier truth about access is a surveillance tool with extra steps.
  - 3. Reads of the owner view write an audit row with actor and subject, per USG-003's read-audit rule for per-member data, and the surface says reads are logged.
  - 4. The owner's view covers workspace-relevant access only: a member's sign-ins to workspaces the owner does not control are not shown, because employment is not ownership of a person's account.
  - 5. The view feeds no analytics, no digest and no report (RPT-002), per the standing privacy rule for per-member data.
  - 6. A test reads as owner and asserts the same-row rule and the audit row.
  - 7. A test asserts cross-workspace rows are absent.
  - 8. A test asserts the logged-reads notice.
- **Data:** the history rows (SGH-001).
- **API and events:** `GET /api/workspaces/:id/members/:mid/signins` (`new`). No new events.
- **UI:** the owner view with its notice.
- **Repo placement:** core `packages/core/src/account/signin-history.ts` (`new`), tests (`new`).
- **Dependencies:** SGH-001, USG-003, PRM-005, RPT-002.
- **Acceptance:**
  - [ ] Per member, from the member list, roles stated.
  - [ ] Same rows, no owner-only detail.
  - [ ] Reads are audited and noticed.
  - [ ] Workspace-scoped, never account-wide.
  - [ ] No analytics or digest.
- **Test plan:** a same-row test; a scope test; a notice test.
- **Sources:** our design.
- **Baseline:** `[ ]` no owner view exists.
- **Arabic and RTL:** The notice is translated.

### SGH-003 The history has a stated retention, and its gaps say so

- **Parent / sub-features:** SGH-001. Children SGH-003.1 (retention), SGH-003.2 (the gaps).
- **What it does:** History rows live for a stated period under the retention schedule; where the record cannot know something, the row says so instead of guessing.
- **Rules and edge cases:**
  - 1. Retention prunes the history on RET-001's schedule with the other access records, and the page states the retention period, because a history that silently truncates is a history that lies.
  - 2. A session whose ending was never recorded (a crash, a lost token) shows "ended, exact time unrecorded" rather than a fabricated time, because an honest gap beats a precise fiction.
  - 3. A sign-in from before the feature existed simply does not appear, and the page says the record starts at its stated date, because backfilled history is invented history.
  - 4. Suspended or removed members (SUS's family, ADX-003's family) keep their history under the same retention, readable per SGH-002's rules, because departure does not erase what access happened.
  - 5. Account deletion takes the history with it under the deletion rules, and the member is told at deletion time, because their access record is their data.
  - 6. A test prunes and asserts the stated period on the page.
  - 7. A test asserts unrecorded endings render as stated gaps.
  - 8. A test deletes an account and asserts the history goes with it.
- **Data:** the history rows (SGH-001).
- **API and events:** part of SGH-001's routes. No new events.
- **UI:** the retention note and the gap rendering.
- **Repo placement:** core `packages/core/src/account/signin-history.ts` (`new`), tests (`new`).
- **Dependencies:** SGH-001, SGH-002, RET-001, ADX-003.
- **Acceptance:**
  - [ ] Retention is stated and runs on schedule.
  - [ ] Gaps render as gaps.
  - [ ] The record's start date is stated.
  - [ ] Departed members' history persists per the rules.
  - [ ] Account deletion takes it, stated in advance.
- **Test plan:** a retention test; a gap test; a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no retention rules exist for the history.
- **Arabic and RTL:** The notes are translated.
