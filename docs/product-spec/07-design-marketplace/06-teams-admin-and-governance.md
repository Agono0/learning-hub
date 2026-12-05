# 07.06 Design marketplace: teams, admin and governance

**Status:** reachable - `apps/web/app/online/page.tsx` exists and the import graph reaches it; `packages/core/tests/design-systems-policy.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/index.ts` (library routes), `packages/core/src/permissions/index.ts` (device permission catalog only, no roles) and `packages/core/src/share/index.ts` (share envelope). Entries below are our design unless a Sources line says otherwise.

### MKT-500 Private design library for a team

- **Parent / sub-features:** child of MKT-020, children MKT-500.1 (scope), MKT-500.2 (publish), MKT-500.3 (discovery)
- **What it does:** A workspace can keep its own design library, separate from the public marketplace, where members publish and install designs without leaving the workspace.
- **Rules and edge cases:**
  - 1. A private library belongs to one workspace and is never listed publicly.
  - 2. Publishing to it requires the editor role; installing requires the viewer role.
  - 3. Items are validated with the same schema and contrast gate as public items.
  - 4. The private library is searchable by members only, and search results never leak names to non members.
  - 5. A private item can be promoted to the public marketplace only by its author, with a fresh publish that states it will be public.
  - 6. Deleting the workspace deletes its private library items after the standard trash window.
  - 7. Private items carry the workspace as owner, not the author device, so a departing member does not take them away.
- **Data:** `library_items(scope 'public'|'workspace', workspace_id)`.
- **API and events:** workspace library routes; events `library.workspace.published`, `library.workspace.installed`.
- **UI:** a workspace tab in the marketplace with the same cards as the public list.
- **Repo placement:** worker routes (extended), core `packages/core/src/online/workspace-library.ts` (new), page `apps/web/app/online/page.tsx` (extended).
- **Dependencies:** MKT-020, PRM-003, MKT-201.
- **Acceptance:**
  - [ ] Private items never appear in public search.
  - [ ] Roles are enforced on publish and install.
  - [ ] Promotion requires the author and a public warning.
  - [ ] Workspace deletion handles items.
- **Test plan:** handler (role matrix, cross workspace reads), UI (workspace tab), manual script (promote an item).
- **Sources:** our design.
- **Baseline:** `[ ]` the library has no workspace scope.
- **Arabic and RTL:** Workspace library names accept Arabic; the tab mirrors and item cards keep their own direction.

### MKT-501 Design policy and enforced defaults

- **Parent / sub-features:** child of MKT-500, children MKT-501.1 (policy), MKT-501.2 (enforcement), MKT-501.3 (exceptions)
- **What it does:** An admin can set a design policy for the workspace: a default design, whether members may change it, whether per surface overrides are allowed, and a minimum contrast level above the standard.
- **Rules and edge cases:**
  - 1. Policy values are default design id, `allowMemberTheme` boolean, `allowSurfaceOverride` boolean and `minContrast` of AA or AAA.
  - 2. Enforcement happens on the server at read time, so a member cannot apply a design the policy forbids even through an imported file.
  - 3. A blocked action explains the policy and names the admin role, without naming a person.
  - 4. Exceptions are per member and per design id, with an expiry of at most 90 days.
  - 5. Policy changes apply on the next request, and a member whose active design becomes forbidden falls back to the default with a notice.
  - 6. Policy is stored per workspace and synced; it is not a per device setting.
  - 7. A workspace with a policy shows a lock icon beside the theme control.
- **Data:** `workspaces.settings.designPolicy`.
- **API and events:** `PATCH /api/workspace/design-policy`; events `design.policy.changed`, `design.policy.blocked`.
- **UI:** Settings, Appearance, Policy section visible to admins only.
- **Repo placement:** core `packages/core/src/design-systems/policy.ts` (new), handler `apps/web/src/server/handlers/workspace/design-policy/route.ts` (new).
- **Dependencies:** MKT-003, PRM-003, MKT-102.
- **Acceptance:**
  - [ ] Enforcement is server side.
  - [ ] Blocked actions explain the policy.
  - [ ] Exceptions expire.
  - [ ] Forbidden active designs fall back with a notice.
- **Test plan:** handler (policy matrix), UI (admin section, member view), manual script (apply a forbidden design by import).
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace policy.
- **Arabic and RTL:** The policy section and notices are translated; the lock icon has a text label.

### MKT-502 Admin review of workspace designs

- **Parent / sub-features:** child of MKT-500, children MKT-502.1 (list), MKT-502.2 (actions), MKT-502.3 (log)
- **What it does:** An admin can see every design in the workspace library with its author, usage count and contrast status, and can unpublish an item from the workspace with a reason.
- **Rules and edge cases:**
  - 1. The list shows name, author handle, version, installed count and contrast status, sortable by each.
  - 2. Unpublishing from the workspace removes it from discovery and new installs, and leaves installed copies in place with a notice.
  - 3. The reason is required and shown to the author.
  - 4. Every admin action is written to the workspace audit log with the actor, time and reason.
  - 5. The admin cannot edit another member's design; they can only unpublish or restore.
  - 6. Restoring an item keeps its id, versions and usage count.
  - 7. The list is paginated at 50 and exports as CSV with the visible columns.
- **Data:** audit entries in the workspace audit log; item state on `library_items`.
- **API and events:** `POST /api/workspace/library/:id/unpublish`; events `library.workspace.unpublished`, `library.workspace.restored`.
- **UI:** an admin page with a table, row actions and a reason dialog.
- **Repo placement:** page `apps/web/app/settings/workspace/designs/page.tsx` (new), handler under `apps/web/src/server/handlers/workspace/library/`.
- **Dependencies:** MKT-500, PRM-040.
- **Acceptance:**
  - [ ] Reasons are required and visible to the author.
  - [ ] Audit entries are written for every action.
  - [ ] Admins cannot edit designs.
  - [ ] CSV matches visible columns.
- **Test plan:** handler (role check, reason required), UI (table and dialog), manual script (unpublish and restore).
- **Sources:** our design.
- **Baseline:** `[ ]` no admin design review.
- **Arabic and RTL:** The table mirrors, reason text accepts Arabic, and handles keep their own direction.

### MKT-503 Licensing for workspace designs

- **Parent / sub-features:** child of MKT-206, children MKT-503.1 (default license), MKT-503.2 (ownership), MKT-503.3 (exit)
- **What it does:** Workspace designs carry a license chosen by the workspace, and a member who leaves keeps credit but the workspace keeps the right to use the design internally.
- **Rules and edge cases:**
  - 1. The workspace default license is chosen by an admin from the same list as public items, defaulting to all rights reserved for internal use.
  - 2. An author may choose a more open license per item, never a more restrictive one than the workspace default.
  - 3. Credit names the author handle on every card and in the export metadata.
  - 4. When a member leaves, their designs stay in the workspace library and the credit remains; the member cannot unpublish them.
  - 5. The member keeps a personal copy they can publish elsewhere only if the license allows it.
  - 6. License changes apply to future versions and are logged.
  - 7. An export from the workspace includes the license and credit in the metadata.
- **Data:** `library_items.license`, `workspaces.settings.defaultLicense`.
- **API and events:** publish and policy routes; event `library.license.changed`.
- **UI:** a license row in the publish form with the workspace default shown.
- **Repo placement:** core `packages/core/src/online/license.ts` (extended), UI in the publish sheet.
- **Dependencies:** MKT-206, MKT-500.
- **Acceptance:**
  - [ ] Default license is workspace level.
  - [ ] Authors cannot choose a more restrictive license.
  - [ ] Credit survives departure.
  - [ ] License changes are logged.
- **Test plan:** unit (license compatibility), UI (publish form), manual script (remove a member and check credit).
- **Sources:** our design.
- **Baseline:** `[ ]` no workspace license model.
- **Arabic and RTL:** License summaries are translated; handles and license names stay as published.

### MKT-504 Design usage reporting for admins

- **Parent / sub-features:** child of MKT-502, children MKT-504.1 (counts), MKT-504.2 (privacy), MKT-504.3 (export)
- **What it does:** Admins see how many members installed or activated each workspace design, and nothing about individual member activity.
- **Rules and edge cases:**
  - 1. Counts are installs and active uses, aggregated per item, with a minimum group size of 5 so a single member cannot be identified.
  - 2. No per member rows are shown or exported.
  - 3. Counts update at most once per day and show the last update time.
  - 4. A design with fewer than 5 users shows "fewer than 5" rather than an exact number.
  - 5. The report is exportable as CSV with the same aggregation rules.
  - 6. Deleting an item removes it from future reports and keeps past totals in the audit log.
  - 7. The report never includes device identifiers or handles.
- **Data:** daily aggregate table `design_usage(day, item_id, installs, active_users)`.
- **API and events:** `GET /api/workspace/library/usage`; no events.
- **UI:** a usage column in the admin table and a small chart per item.
- **Repo placement:** worker aggregate job `apps/worker/src/design-usage.ts` (new), admin page extension.
- **Dependencies:** MKT-502, 11 privacy rules.
- **Acceptance:**
  - [ ] Minimum group size is enforced.
  - [ ] No per member data exists in the response.
  - [ ] Update time is shown.
  - [ ] CSV follows the same rules.
- **Test plan:** handler (aggregation and threshold), UI (report), manual script (export and inspect columns).
- **Sources:** our design.
- **Baseline:** `[ ]` no usage reporting.
- **Arabic and RTL:** The report is translated; numbers use locale digits and dates the locale calendar.

### MKT-505 Migration between workspaces

- **Parent / sub-features:** child of MKT-500, children MKT-505.1 (export), MKT-505.2 (import), MKT-505.3 (conflicts)
- **What it does:** A workspace library can be exported as a bundle and imported into another workspace, with credit, licenses and versions preserved.
- **Rules and edge cases:**
  - 1. The bundle is a zip of design files plus a manifest with item ids, versions, licenses and author handles.
  - 2. Import validates every item and reports a per item result; a failing item does not stop the others.
  - 3. Imported items get new local ids and keep `originId` and `originWorkspace` for credit.
  - 4. A license that forbids reuse blocks the import of that item and reports it.
  - 5. Author handles are kept as text credit; no accounts are created.
  - 6. Import never activates any design and never changes the target workspace default.
  - 7. The bundle is capped at 50 MB and 500 items.
- **Data:** none beyond the bundle.
- **API and events:** `POST /api/workspace/library/import`; events `library.bundle.imported`.
- **UI:** an import dialog with a per item result list.
- **Repo placement:** `apps/web/src/lib/library-bundle.ts` (new), handler under `apps/web/src/server/handlers/workspace/library/`.
- **Dependencies:** MKT-500, MKT-206, MKT-305.
- **Acceptance:**
  - [ ] Per item results are reported.
  - [ ] Licenses are honored.
  - [ ] Nothing is activated on import.
  - [ ] Caps are enforced.
- **Test plan:** unit (bundle round trip), handler (mixed valid and invalid items), manual script (import into a second workspace).
- **Sources:** our design.
- **Baseline:** `[ ]` no bundle format.
- **Arabic and RTL:** The result list is translated; item names keep their own direction and handles stay LTR.

### MKT-506 Governance checklist before a team rollout

- **Parent / sub-features:** child of MKT-040, children MKT-506.1 (checklist), MKT-506.2 (verification), MKT-506.3 (record)
- **What it does:** Before a workspace turns on shared designs, an admin completes a short checklist that the app verifies where it can, and the result is recorded.
- **Rules and edge cases:**
  - 1. Checklist items: default design chosen, policy set, member theme permission decided, contrast minimum chosen, audit log enabled, exit plan stated for departing members.
  - 2. Items the app can verify are checked automatically (default exists, policy exists, audit enabled); the rest are declared by the admin.
  - 3. The rollout stays off until every item is satisfied, and the blocked state lists what remains.
  - 4. The record stores who completed it and when, and is shown in the admin settings afterwards.
  - 5. Re-running the checklist is possible after a policy change and does not erase the earlier record.
  - 6. The checklist text is plain and names the consequence of each choice.
  - 7. Disabling shared designs does not remove already installed items.
- **Data:** `workspace_governance(id, workspace_id, completed_by, completed_at, answers json)`.
- **API and events:** `POST /api/workspace/governance`; event `workspace.governance.completed`.
- **UI:** a checklist page with verified and declared items and a completion summary.
- **Repo placement:** page `apps/web/app/settings/workspace/governance/page.tsx` (new), core `packages/core/src/online/governance.ts` (new).
- **Dependencies:** MKT-500, MKT-501, PRM-040.
- **Acceptance:**
  - [ ] Verifiable items are checked by the app.
  - [ ] Rollout is blocked until complete.
  - [ ] The record names the admin and the time.
  - [ ] Disabling leaves installed items.
- **Test plan:** handler (blocked and complete states), UI (checklist), manual script (change policy and re-run).
- **Sources:** our design.
- **Baseline:** `[ ]` no governance record.
- **Arabic and RTL:** The checklist is translated and mirrors; the record date uses the locale calendar.
