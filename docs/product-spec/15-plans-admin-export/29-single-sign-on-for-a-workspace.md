# 15.29 Single sign-on for a workspace

**Status:** reachable - `packages/core/src/admin/sso.ts` exists and the import graph reaches it; `packages/core/tests/admin-sso.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns workspace single sign-on: connecting the workspace to the members' own identity provider, what joining looks like under it, and how the workspace behaves when the provider has a bad day. Note: folder 15/01 (ADM-004) lists domain-restricted sign-up and SSO as a later item with unverified demand; this file specs the surface and marks every demand claim accordingly. Members and roles are `04-admin-and-workspace-controls.md` (ADX-001, ADX-002); invitations are `14-invitations-and-joining.md` (INV-001); sessions are `26-member-sessions-and-devices.md` (DVC-001); audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No SSO or identity-provider table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- The sign-in mechanism itself belongs to the account area; this file owns the workspace-level connection and policy, and it never re-owns the account's own sign-in.
- ADM-004's note is a demand caveat, not a design: entries here state the surface plainly and leave the demand question where it lies.

### SSO-001 Connecting a provider is a verified exchange, tested before it governs anyone

- **Parent / sub-features:** root of 15.29. Children SSO-002 (joining under SSO), SSO-003 (when the provider is down).
- **What it does:** An owner connects the workspace to a SAML or OIDC provider through a stated setup, and the connection must pass a live test sign-in before it is allowed to govern any member.
- **Rules and edge cases:**
  - 1. The setup states what the owner must paste from the provider and what to copy back, field by field, for both SAML and OIDC, with the exact values the workspace expects, so no field is a guessing game.
  - 2. Before the connection governs anyone, the owner completes a test sign-in through the provider, and the screen shows the attributes the provider actually sent, so a mis-mapped field is caught before members hit it.
  - 3. The connection stores the provider's metadata and the workspace's client details, never any member's password; the screen states that passwords never live here.
  - 4. The connection is off until the test passes, and turning it off later is an audited action that returns members to the workspace's ordinary sign-in, with the consequence stated.
  - 5. The connection's certificate or secret expiry date is stored and shown with a warning ahead of it, because an expired certificate reads to members as a broken product.
  - 6. A test completes the setup and asserts the test sign-in gates the activation.
  - 7. A test asserts the sent attributes are shown before activation.
  - 8. A test asserts the expiry warning appears ahead of the stored date.
- **Data:** `sso_connections(workspace_id, protocol, metadata JSON, activated_at, expires_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/sso`, `POST /api/workspaces/:id/sso/test` (`new`). Events `workspace.sso.activated`, `workspace.sso.deactivated`.
- **UI:** the setup screen with the test and the attribute view.
- **Repo placement:** core `packages/core/src/admin/sso.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-005, PRM-040.
- **Acceptance:**
  - [ ] Both protocols have a field-by-field setup.
  - [ ] A live test sign-in gates activation, with sent attributes shown.
  - [ ] No passwords are stored, and the screen says so.
  - [ ] Deactivation is audited with the consequence stated.
  - [ ] Expiry is stored, shown and warned about.
- **Test plan:** a gate test; an attribute test; a deactivation test; an expiry test.
- **Sources:** our design. Demand is unverified per ADM-004's note.
- **Baseline:** `[ ]` no connection row exists.
- **Arabic and RTL:** The setup screen is translated; metadata values stay Latin.

### SSO-002 Joining under SSO maps to a workspace member with a stated role rule

- **Parent / sub-features:** SSO-001. Children SSO-002.1 (the join), SSO-002.2 (the role).
- **What it does:** A member arriving through the provider becomes a workspace member by the workspace's stated mapping, and every join is visible in the member list with its origin.
- **Rules and edge cases:**
  - 1. A first sign-in through the provider creates the membership with the role the workspace's mapping states, and the mapping is stated on the setup screen: which provider group or attribute maps to which workspace role (ADX-002).
  - 2. A provider user with no matching mapping is refused with a stated page naming the workspace and the reason, never a silent account with no access.
  - 3. The member list (ADX-001) marks SSO-joined members as such, and a member's role changes only through the workspace's own role actions, because the provider's groups are read at join, not watched forever.
  - 4. Removing a member at the provider does not by itself end workspace sessions; the workspace's own removal (ADX-003) and session actions (DVC-003) stay the tools, and the setup screen says so plainly, since half-federated offboarding is how access lingers.
  - 5. Invitations (INV-001) still work for people outside the provider, when the owner allows it, and the setting states the exception rather than pretending the provider covers everyone.
  - 6. A test joins through the provider and asserts the mapped role and the member-list origin mark.
  - 7. A test joins with no mapping and asserts the stated refusal page.
  - 8. A test removes a provider user and asserts the workspace session persists until the workspace's own action.
- **Data:** the member's origin mark (`new` column).
- **API and events:** part of the sign-in flow. Events `member.sso.joined`, `member.sso.refused`.
- **UI:** the mapping table and the origin mark.
- **Repo placement:** core `packages/core/src/admin/sso.ts` (`new`), tests (`new`).
- **Dependencies:** SSO-001, ADX-001, ADX-002, ADX-003, DVC-003, INV-001.
- **Acceptance:**
  - [ ] The mapping is stated and applied at join.
  - [ ] No mapping means a stated refusal, not a shadow account.
  - [ ] Roles change only through workspace actions.
  - [ ] Provider removal never silently ends workspace access, and the screen says so.
  - [ ] Out-of-provider invites are an explicit exception.
- **Test plan:** a mapping test; a refusal test; a role test; an offboarding test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mapping exists.
- **Arabic and RTL:** The refusal page is translated; attribute names stay Latin.

### SSO-003 When the provider is down, the workspace degrades in a stated way, not a creative one

- **Parent / sub-features:** SSO-001. Children SSO-003.1 (the outage), SSO-003.2 (the owner exception).
- **What it does:** If the provider cannot be reached, members see a stated page, the owner keeps a stated way in, and the whole episode is visible in the audit log.
- **Rules and edge cases:**
  - 1. A failed provider sign-in shows a stated page naming the provider as unreachable and the time, never a generic error, so members know whose door is closed.
  - 2. Existing sessions keep working until they expire, because an outage at the provider must not eject people mid-work; the page says so.
  - 3. The owner can sign in with the workspace's ordinary credentials during an outage, and this exception is stated on the setup screen before activation, so it is a known design point, not a discovered back door.
  - 4. Every failed provider attempt is logged, and a sustained outage surfaces on the operator dashboard (OPS-001) as its own signal, because one workspace's provider failing is that workspace's weather, not ours.
  - 5. The outage state never falls back to asking members for a password they never had; the only paths are the session, the owner exception, or waiting, and the page lists exactly those.
  - 6. A test fails the provider and asserts the stated page, the session continuity and the owner exception.
  - 7. A test asserts no password fallback is offered.
  - 8. A test asserts the failures are logged and surface on the dashboard.
- **Data:** the connection row and its health fields (SSO-001).
- **API and events:** part of the sign-in flow. Events `workspace.sso.provider_failed`.
- **UI:** the outage page and the dashboard signal.
- **Repo placement:** core `packages/core/src/admin/sso.ts` (`new`), tests (`new`).
- **Dependencies:** SSO-001, SSO-002, DVC-001, OPS-001, PRM-040.
- **Acceptance:**
  - [ ] The outage page names the provider and the time.
  - [ ] Existing sessions ride out the outage, and the page says so.
  - [ ] The owner exception is stated before activation.
  - [ ] Failures are logged and surfaced.
  - [ ] No password fallback exists.
- **Test plan:** an outage test; a session test; an owner-exception test; a no-fallback test.
- **Sources:** our design.
- **Baseline:** `[ ]` no outage handling exists.
- **Arabic and RTL:** The outage page is translated.
