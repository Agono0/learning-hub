# 15.25 Data residency

**Status:** reachable - `packages/core/src/admin/residency.ts` exists and the import graph reaches it; `packages/core/tests/admin-residency.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns where a workspace's data physically lives: the stated region, what the owner can see about it, and what happens when a workspace asks to move. Billing geography is `16-billing-contact-and-tax-details.md`; export is `05-export-and-archive.md` (XAR-001); the security overview for owners is `04-admin-and-workspace-controls.md`.

Read in the tree before writing:

- No workspace or region table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- The deployment is the source of truth for where data actually sits; this file owns what the product states and guarantees about it, and it never claims a region the deployment does not run. Every region claim in an entry is a stated choice, marked against what the deployment can prove.
- `05-export-and-archive.md` owns taking data out; residency governs where it rests, and the two files must never contradict each other about where a byte is.

### DRS-001 Every workspace has one stated home region, shown in words the owner can act on

- **Parent / sub-features:** root of 15.25. Children DRS-002 (what stays in the region), DRS-003 (moving regions).
- **What it does:** Each workspace is pinned to one stated region at creation, and the settings show the region, what it means, and the date it was set.
- **Rules and edge cases:**
  - 1. The region is chosen at workspace creation (WCR-001) from the regions the deployment actually runs, and the chooser lists only those, never an aspirational map.
  - 2. The settings row states the region in plain words with its jurisdiction, the date the workspace was pinned, and one line on what the pin covers, which DRS-002 defines.
  - 3. The region is a fact the API returns on the workspace record, so an owner's own tooling can verify what the UI says.
  - 4. A workspace created before regions existed shows its actual region by measurement, labelled as assigned rather than chosen, with the date of the assignment.
  - 5. The region statement never overclaims: it names what stays in the region and names the exceptions (DRS-002) on the same screen, so the owner reads the whole truth in one place.
  - 6. A test creates a workspace and asserts the region is pinned, returned by the API and shown with its date.
  - 7. A test views a pre-regions workspace and asserts the assigned label and date.
- **Data:** `workspaces.region, workspaces.region_set_at` (`new` columns), migration number placeholder.
- **API and events:** the workspace record gains `region`. No new events.
- **UI:** the region row in settings.
- **Repo placement:** core `packages/core/src/admin/residency.ts` (`new`), tests (`new`).
- **Dependencies:** WCR-001, ADX-005.
- **Acceptance:**
  - [ ] The chooser lists only regions the deployment runs.
  - [ ] The row shows region, jurisdiction, date and scope in plain words.
  - [ ] The API returns the same fact.
  - [ ] Legacy workspaces are labelled assigned, not chosen.
  - [ ] Exceptions are stated on the same screen.
- **Test plan:** a creation test; an API-parity test; a legacy test.
- **Sources:** our design; the deployment inventory is the source of truth for the region list.
- **Baseline:** `[ ]` no region column exists.
- **Arabic and RTL:** The row and its jurisdiction line are translated.

### DRS-002 The pin covers content at rest, and the exceptions are listed by name

- **Parent / sub-features:** DRS-001. Children DRS-002.1 (covered), DRS-002.2 (exceptions).
- **What it does:** The region pin covers the workspace's content at rest: its database rows, files and backups; everything that may leave the region is listed by name on the same screen.
- **Rules and edge cases:**
  - 1. Covered: the workspace's database rows, uploaded files and images, backups and snapshots (WRS-001), and exports while they wait for download (XAR-003); all stored in the pinned region.
  - 2. Listed exceptions, each named with its reason: email delivery, which transits the mail provider; payment details, which live with the payment provider and never with us (BIL-001); and any third-party integration the owner connected, which answers to its own region.
  - 3. Telemetry about the workspace carries no content: operational metrics may be aggregated outside the region, and the exception list says they contain no workspace content.
  - 4. A support access (SUP-001) from outside the region is logged as an access event with the operator's location, because residency is about storage, and access is its own stated thing.
  - 5. If a covered store would leave the region for any reason, that is an incident with an owner-facing notice, not a silent configuration change.
  - 6. A test reads the exception list and asserts each entry has a name and a reason.
  - 7. A test runs a backup and an export and asserts both rest in the pinned region.
- **Data:** the exception list is stated configuration, versioned with the release (`new`).
- **API and events:** `GET /api/workspaces/:id/residency` (`new`). Events `workspace.residency.exception_changed`.
- **UI:** the covered and exceptions lists on the residency screen.
- **Repo placement:** core `packages/core/src/admin/residency.ts` (`new`), tests (`new`).
- **Dependencies:** DRS-001, XAR-003, WRS-001, BIL-001, SUP-001.
- **Acceptance:**
  - [ ] Content at rest, files, backups and waiting exports are covered.
  - [ ] Every exception is named with its reason.
  - [ ] Telemetry is stated as content-free.
  - [ ] Out-of-region support access is logged with location.
  - [ ] A covered byte leaving the region is an incident with notice.
- **Test plan:** an exception-list test; a backup-and-export location test; a support-access log test.
- **Sources:** our design.
- **Baseline:** `[ ]` no residency statement exists.
- **Arabic and RTL:** The lists are translated; provider names stay Latin.

### DRS-003 Moving a region is a planned operation with a stated window, never a toggle

- **Parent / sub-features:** DRS-001. Children DRS-003.1 (the request), DRS-003.2 (the move).
- **What it does:** An owner can request a move to another region; the move is scheduled, the workspace is read-only for a stated window, and the move is verified and audited end to end.
- **Rules and edge cases:**
  - 1. The move starts from a request, not a switch: the screen states the target region, the estimated read-only window and what the owner must confirm, including that exceptions (DRS-002) do not move.
  - 2. During the window the workspace is read-only with a stated banner, the same shape a restore uses (WRS-002), so no write is lost mid-move.
  - 3. After the copy, the workspace is verified in the new region against row counts and checksums before traffic switches, and a failed verification aborts the move with the workspace live in the old region and a stated reason.
  - 4. When the move completes, the old region's copy is deleted on a stated schedule with a provable deletion (RET-004), and the residency row updates with the new region and the move date.
  - 5. The whole operation writes audit rows at request, window start, verification, switch and deletion (PRM-040), so the chain is reconstructable for any later question.
  - 6. A test runs a move and asserts the verification gate runs before the switch.
  - 7. A test fails verification and asserts the workspace stays live in the old region with a stated reason.
  - 8. A test asserts the deletion of the old copy is provable and the audit chain is complete.
- **Data:** `region_moves(id, workspace_id, from, to, state, requested_by, timestamps)` (`new`).
- **API and events:** `POST /api/workspaces/:id/region-move` (`new`). Events `workspace.region_move.requested`, `workspace.region_move.completed`, `workspace.region_move.aborted`.
- **UI:** the request screen, the banner and the move status.
- **Repo placement:** core `packages/core/src/admin/residency.ts` (`new`), worker job (`new`), tests (`new`).
- **Dependencies:** DRS-001, DRS-002, WRS-002, RET-004, PRM-040.
- **Acceptance:**
  - [ ] The request states target, window and that exceptions stay.
  - [ ] The workspace is read-only with a banner during the window.
  - [ ] Verification gates the switch; failure aborts cleanly.
  - [ ] The old copy is provably deleted on a stated schedule.
  - [ ] Every step is audited.
- **Test plan:** a gate test; an abort test; a deletion test; an audit-chain test.
- **Sources:** our design.
- **Baseline:** `[ ]` no move operation exists.
- **Arabic and RTL:** The screens and banners are translated; dates use the locale's format.
