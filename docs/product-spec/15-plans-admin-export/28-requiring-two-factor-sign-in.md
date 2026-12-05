# 15.28 Requiring two-factor sign-in

**Status:** reachable - `packages/core/src/admin/two-factor.ts` exists and the import graph reaches it; `packages/core/tests/admin-two-factor.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the workspace rule that every member must use a second factor: turning it on, the grace period for members without one, and the break-glass case when someone loses their factor. Roles are `04-admin-and-workspace-controls.md` (ADX-002); invitations are `14-invitations-and-joining.md` (INV-001); break-glass access is `18-break-glass-access.md` (BGL-001 to BGL-003); audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No two-factor or policy table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder. How a member sets up their own factor belongs to the account area; this file owns the workspace's requirement and its edges.
- INV-001 owns inviting members; a requirement changes what joining means, and this file states the interaction instead of editing the invite flow.
- BGL-001 to BGL-003 own break-glass access; a lost factor under a requirement is the everyday case that must not reach for break-glass, and this file states the everyday path.

### TWN-001 The requirement is one switch with a stated grace period, and the switch is audited

- **Parent / sub-features:** root of 15.28. Children TWN-002 (members without a factor), TWN-003 (a lost factor).
- **What it does:** An owner can require a second factor for every member of the workspace; the switch states its grace period before it is turned on, and the requirement and every change to it are audited.
- **Rules and edge cases:**
  - 1. The switch is owner-only, and its screen states what will happen before it is flipped: the grace period's length, what members without a factor will see, and that the owner themselves must have a factor to turn it on.
  - 2. The owner turning it on must already have a second factor; the screen refuses otherwise and links the setup, because locking the rule behind a thing the owner lacks locks the workspace out of its own setting.
  - 3. The grace period is stated in days, and during it the settings row shows how many members still lack a factor and the date the grace ends, so the gap is managed, not discovered.
  - 4. Turning the requirement off is audited like turning it on, with the actor and the time, and the screen states that lowering the bar is itself a security event worth a record.
  - 5. New invitations issued while the requirement is on say in the invite that a second factor will be required, so nobody joins surprised (INV-001).
  - 6. A test turns the requirement on without an owner factor and asserts the refusal and the setup link.
  - 7. A test turns it on and asserts the grace row shows the count and the end date.
  - 8. A test asserts both on and off write audit rows.
- **Data:** `workspaces.require_2fa, workspaces.require_2fa_grace_ends` (`new` columns), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/require-2fa` (`new`). Events `workspace.2fa.required`, `workspace.2fa.unrequired`.
- **UI:** the switch with its stated consequences and the grace row.
- **Repo placement:** core `packages/core/src/admin/two-factor.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-002, ADX-005, INV-001, PRM-040.
- **Acceptance:**
  - [ ] Owner-only, with consequences stated before the flip.
  - [ ] The owner needs a factor to turn it on.
  - [ ] The grace row shows the count and the end date.
  - [ ] Off is audited like on.
  - [ ] Invites warn while the requirement is on.
- **Test plan:** an owner-factor test; a grace-row test; an audit test; an invite test.
- **Sources:** our design.
- **Baseline:** `[ ]` no requirement exists.
- **Arabic and RTL:** The screen and the invite warning are translated.

### TWN-002 A member without a factor is guided, then held at setup, never silently locked out

- **Parent / sub-features:** TWN-001. Children TWN-002.1 (the grace), TWN-002.2 (after the grace).
- **What it does:** During the grace period a member without a factor is asked to set one up each sign-in; after it, they must set one up before anything else, and every step says why and what to do.
- **Rules and edge cases:**
  - 1. During grace, each sign-in shows the setup prompt with the days left and a dismiss; the prompt names the workspace requiring it, so the member knows whose rule this is.
  - 2. After grace, sign-in leads to the setup screen and nowhere else in that workspace; the member's other workspaces are unaffected, and the screen says the requirement is per workspace.
  - 3. The setup screen is the member's own account setup, and completing it admits them immediately, with no admin action needed.
  - 4. A member who cannot use any offered factor type gets a stated route to the owner, and the owner sees such requests with the member's name, because an accessibility or device limit is a thing to solve, not a wall.
  - 5. The member's data is never at risk in this state: being held at setup changes what they can reach, never what exists, and the screen says so in one line.
  - 6. A test signs in during grace and asserts the prompt, the days left and the dismiss.
  - 7. A test signs in after grace and asserts setup is the only reachable screen for that workspace.
  - 8. A test completes setup and asserts immediate admission with no admin step.
  - 9. A test asserts other workspaces are reachable throughout.
- **Data:** the requirement columns (TWN-001); the member's factor state lives in the account area.
- **API and events:** part of the sign-in flow. Events `member.2fa.setup_completed` already implied by the account area.
- **UI:** the prompt and the post-grace setup gate.
- **Repo placement:** core `packages/core/src/admin/two-factor.ts` (`new`), tests (`new`).
- **Dependencies:** TWN-001, INV-001.
- **Acceptance:**
  - [ ] Grace prompts name the workspace and the days left.
  - [ ] After grace, setup gates that workspace only.
  - [ ] Completing setup admits immediately.
  - [ ] A no-possible-factor route reaches the owner.
  - [ ] The no-data-risk line is on the screen.
- **Test plan:** a grace test; a post-grace gate test; a completion test; an isolation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no gate exists.
- **Arabic and RTL:** The prompt and gate are translated.

### TWN-003 A lost factor has an everyday recovery path that is not break-glass

- **Parent / sub-features:** TWN-001. Children TWN-003.1 (the path), TWN-003.2 (the record).
- **What it does:** A member who loses their factor recovers through their own account's recovery codes or, failing that, a time-delayed owner-approved reset, and neither path is the break-glass procedure.
- **Rules and edge cases:**
  - 1. The first path is the member's own recovery codes from the account area; the sign-in screen offers that path by name and never implies the workspace can bypass it.
  - 2. Without codes, the member asks the owner for a reset; the owner's action starts a stated waiting period, and the reset completes only when the period ends, with the member notified at the start and at the end, so a rushed takeover rings a bell twice.
  - 3. The waiting period can be cancelled by the member signing in with the lost factor during it, which voids the reset and tells the owner, because a cancelled reset is the signal worth acting on.
  - 4. The reset removes the member's factor so they can set a new one; it never reads, bypasses or reveals anything, and the member sets the new factor themselves at next sign-in.
  - 5. Every step writes an audit row: request, waiting start, cancellation and completion (PRM-040), and the reset is separate from break-glass (BGL-001), which stays the exceptional, workspace-level procedure it is.
  - 6. A test requests a reset and asserts the waiting period, the two notifications and the audit rows.
  - 7. A test signs in with the factor mid-wait and asserts the reset is voided and the owner told.
  - 8. A test completes a reset and asserts the member must set a new factor before reaching the workspace.
- **Data:** `factor_resets(id, workspace_id, member_id, requested_at, completes_at, state)` (`new`).
- **API and events:** `POST /api/workspaces/:id/members/:id/factor-reset`, `POST .../cancel` (`new`). Events `member.factor_reset.requested`, `member.factor_reset.voided`, `member.factor_reset.completed`.
- **UI:** the request action, the waiting row and the member's notices.
- **Repo placement:** core `packages/core/src/admin/two-factor.ts` (`new`), worker job (`new`), tests (`new`).
- **Dependencies:** TWN-001, TWN-002, BGL-001, PRM-040.
- **Acceptance:**
  - [ ] Recovery codes are the first, named path.
  - [ ] The owner reset has a stated wait with notifications at both ends.
  - [ ] A mid-wait sign-in voids the reset and tells the owner.
  - [ ] The reset removes, never reveals, and the member re-enrols.
  - [ ] Every step is audited and distinct from break-glass.
- **Test plan:** a request test; a void test; a completion test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no reset flow exists.
- **Arabic and RTL:** The notices are translated; times use the locale's format.
