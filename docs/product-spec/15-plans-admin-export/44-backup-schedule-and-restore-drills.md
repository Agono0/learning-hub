# 15.44 Backup schedule and restore drills

**Status:** reachable - `packages/core/src/admin/backups.ts` exists and the import graph reaches it; `packages/core/tests/admin-backups.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the difference between having backups and knowing they work: a stated schedule for automatic workspace backups, and a drill that proves a restore before anyone needs it. Export on demand is `05-export-and-archive.md` (XAR-001); retention is RET-001; `packages/db/src/backup.ts` (`backupAll`/`restoreAll`, `BACKUP_VERSION = 1`) is the machinery, read in the tree.

Read in the tree before writing:

- XAR-001 owns the on-demand, owner-initiated export; this file owns the automatic ones and the proof they restore, and the two share the envelope and the manifest rules.
- Automatic backups live platform-side on hosted; a self-hosted workspace gets the schedule as a documented task instead, stated in BKP-001.
- `restoreAll` truncates and reinserts; a drill therefore never runs against live data, and BKP-002's sandbox rule is absolute.

### BKP-001 Automatic backups run on a stated schedule, and the owner can see the last good one

- **Parent / sub-features:** root of 15.44. Children BKP-002 (the restore drill), BKP-003 (what the owner does when a backup fails).
- **What it does:** Hosted workspaces are backed up automatically on a stated schedule; the admin screen shows the last successful backup's time and size, and a failure raises a stated alert.
- **Rules and edge cases:**
  - 1. The schedule is stated in plain words on the admin screen (per the hosted platform's own policy), and the screen shows the last success with its time and size, because "we back up" without a date is a slogan, not a fact.
  - 2. A backup failure alerts the owners through the ordinary admin-alert path (OPS-003's family) with the failure's time, because a broken backup discovered during a disaster is the worst sentence in computing.
  - 3. Self-hosted workspaces get no automatic schedule from us: the screen shows the documented task to schedule instead, because pretending to back up a database we do not run would be a lie.
  - 4. Automatic backups are platform-side copies, not owner downloads; the owner's own export stays XAR-001's on-demand path, and the screen links it, because conflating the two makes neither trustworthy.
  - 5. Backup content follows the same inclusion rules as the workspace export's archive (XAR-001's manifest family), so "what is in a backup" has one answer, not two.
  - 6. A test reads the admin screen and asserts the schedule text, the last-success row and the failure alert path.
  - 7. A test asserts the self-hosted guidance replaces the schedule.
- **Data:** the backup run record (`new`: run time, size, outcome), migration number placeholder.
- **API and events:** part of the admin routes. Events `backup.failed` feeding the alert path.
- **UI:** the backup section on the admin screen.
- **Repo placement:** core `packages/core/src/admin/backups.ts` (`new`), using `backupAll` (exists), tests (`new`).
- **Dependencies:** XAR-001, OPS-003.
- **Acceptance:**
  - [ ] The schedule is stated; the last success shows time and size.
  - [ ] Failures alert the owners.
  - [ ] Self-hosted gets the documented task, honestly.
  - [ ] Platform copies and owner exports are stated apart.
  - [ ] One inclusion answer, shared with the export.
- **Test plan:** a screen test; a failure-alert test.
- **Sources:** our design; `backupAll` was read in the tree.
- **Baseline:** `[~]` the backup machinery exists; the schedule surface is `[ ]`.
- **Arabic and RTL:** The screen is translated; times and sizes use the locale's formats.

### BKP-002 A restore drill proves the backup, in a sandbox, with a report

- **Parent / sub-features:** BKP-001. Children BKP-002.1 (the drill), BKP-002.2 (the proof).
- **What it does:** The owner can run a drill: the latest backup is restored into a throwaway copy, checked, and reported, with the live workspace never touched.
- **Rules and edge cases:**
  - 1. The drill restores into an isolated copy, never into or against the live workspace, because `restoreAll` replaces data and a drill that risks the real thing is not a drill.
  - 2. The drill checks what it can honestly check: the envelope version, the table counts against the backup's own manifest, and a stated set of spot reads, and it reports each check's outcome.
  - 3. The report states what was proven and what was not, because a green checkmark that means "we restored some rows" must not read as "your data is safe forever".
  - 4. The drill's copy is destroyed when the drill ends, and the report says so, because a forgotten copy of a workspace is a leak with a fuse.
  - 5. A drill can be run on demand; a stated cadence reminds the owner that one is due, and the reminder is a nudge, never an automatic restore.
  - 6. A test runs a drill over a fixture backup and asserts the checks and the report's honesty lines.
  - 7. A test asserts the copy is destroyed at the end.
- **Data:** the drill report (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/backup/drill` (`new`). Events `backup.drill.completed` with the outcome.
- **UI:** the drill action and the report.
- **Repo placement:** core `packages/core/src/admin/backups.ts` (`new`), tests (`new`).
- **Dependencies:** BKP-001, XAR-001.
- **Acceptance:**
  - [ ] Drills run against an isolated copy only.
  - [ ] Checks are stated and reported per check.
  - [ ] The report says what was not proven.
  - [ ] The copy is destroyed, stated.
  - [ ] A cadence nudge, never an automatic restore.
- **Test plan:** a drill test; a cleanup test.
- **Sources:** our design; `restoreAll`'s replace semantics were read in the tree.
- **Baseline:** `[ ]` no drill exists.
- **Arabic and RTL:** The report is translated.

### BKP-003 When a backup fails, the owner gets the state, the cause class and the next step

- **Parent / sub-features:** BKP-001. Children BKP-003.1 (the failure notice), BKP-003.2 (the recovery path).
- **What it does:** A failed backup produces a stated notice: when it failed, the class of cause, and what happens next, with a path to a real restore when the day comes.
- **Rules and edge cases:**
  - 1. The notice names the failed run's time and the last good run's time, because the distance between those two times is the whole story.
  - 2. The cause is given as a stated class (storage, load, platform fault) in plain words, never a raw error, because owners act on classes, not stack traces.
  - 3. The notice states the next step: whether a retry is automatic and when, and where to ask for help, because an alert without a next step is just dread.
  - 4. Repeated failures escalate the notice per the admin-alert rules (OPS-003's family), and the audit log (PRM-040) records the run outcomes, because backup health is part of the workspace's record.
  - 5. When a restore is genuinely needed, the path is the platform's documented restore with an owner-facing request flow, stated on the screen, because a disaster is the wrong time to invent a process.
  - 6. A test fails a backup and asserts the notice's two times, the cause class and the next step.
  - 7. A test asserts repeated failures escalate and the audit rows exist.
- **Data:** the run records and drill reports (BKP-001, BKP-002).
- **API and events:** part of the admin routes. No new events beyond BKP-001's.
- **UI:** the failure notice and the restore-request path.
- **Repo placement:** core `packages/core/src/admin/backups.ts` (`new`), tests (`new`).
- **Dependencies:** BKP-001, BKP-002, OPS-003, PRM-040.
- **Acceptance:**
  - [ ] The notice names both times.
  - [ ] Causes are plain classes.
  - [ ] A next step is always stated.
  - [ ] Escalation and audit on repeats.
  - [ ] The real restore path is documented on the screen.
- **Test plan:** a notice test; an escalation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no failure surface exists.
- **Arabic and RTL:** The notice is translated; times use the locale's format.
