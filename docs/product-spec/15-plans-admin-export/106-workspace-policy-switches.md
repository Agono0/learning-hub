# 15.106 Workspace policy switches

Header: repo read at branch head `92503200` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the owner's three hard switches over what members may do with workspace content: publishing forms and sites publicly, exporting, and duplicating content out of the workspace. Roles are `04-admin-and-workspace-controls.md` (ADX-002); the audit record is PRM-040; export is `05-export-and-archive.md`'s family; publishing is `../14-forms-sites-automations/03-form-publishing-and-responses.md` (FRS-001).

Read in the tree before writing:

- ADX-002 (the capability model the switches gate)

### WPS-001 An owner can forbid public publishing, export and duplication out, each switch stated in words

- **Parent / sub-features:** ADX-002's family.
- **What it does:** Workspace settings hold three switches - allow public publishing, allow export, allow duplication to another workspace - each on by default, each named with what it stops.
- **Rules and edge cases:**
  - 1. A switch off refuses the new act, never unpublishes or claws back: a form already public keeps serving, an export already downloaded stays downloaded, because a switch that rewrites the past teaches owners that controls are theater, and a respondent mid-form deserves better (Notion's take-live-ones-down pattern, read and refused; the refusal states the trade-off plainly: containment of the future, honesty about the present).
  - 2. With publishing off, the publish action is refused with the policy named - "this workspace's owner has turned off public publishing" - because a silent missing button sends the member hunting and a lie about the reason sends them to support.
  - 3. With export off, personal per-user export (EXP-004) still works, because a person's own data is theirs regardless of the workspace's policy, and the switch's copy says exactly this, so nobody mistakes the switch for a GDPR blocker.
  - 4. With duplication off, copying content to another workspace (39's family) is refused; duplication within the workspace still works, because the policy guards the boundary, not the plumbing.
  - 5. Only the owner changes switches; every change is an audit entry (PRM-040) with the old and new state, and members are not notified per flip, because the refusal at the act is the notice, and a mail per toggle is noise.
  - 6. Switches compose with roles: a capability the role lacks is refused regardless of the switch, and the refusal names the role reason, never the policy, when the role is what binds (11's denial-message discipline).
  - 7. A test covers each switch's refusal, the keeps-serving rule for publishing and the personal-export exception.
- **Data:** `workspaces` gains `policyPublishing`, `policyExport`, `policyDuplication` booleans in a new migration `0118_workspace_policies`.
- **API and events:** the publish, export and duplicate paths check the flags; events `policy.changed` per switch.
- **UI:** the three switches in workspace settings; the refusal messages at the acts.
- **Repo placement:** the settings surface (`apps/web`, `edit`), the checks beside the existing gates (`edit`), the migration with the others.
- **Dependencies:** ADX-002; PRM-040; 05's family; FRS-001; EXP-004; 39's family.
- **Acceptance:**
  - [ ] Each switch refuses its new act only; publishing stays live; personal export always works; every flip is audited.
- **Test plan:** the four cases.
- **Sources:** `../research/gap9-plan-limits-admin-export.md` section 3.1 (Notion's security toggles, including the take-down variant refused) and our design.
- **Baseline:** [ ] no policy switches exist.
- **Arabic and RTL:** the switches and refusals localize and mirror.

### WPS-002 A member can see the policy before they invest the work

- **Parent / sub-features:** WPS-001.
- **What it does:** Where a member starts an act a policy will refuse (the publish sheet, the export page), the policy state is shown up front - "publishing is off in this workspace" - so the refusal arrives before the effort, not after.
- **Rules and edge cases:**
  - 1. The up-front note names the owner as the decision's address without naming a person ("ask your workspace owner"), because routing a frustrated member at a named colleague is a social act the product should not perform.
  - 2. The note appears wherever the act starts, never as a banner on every screen, because policy is context for three actions, not an atmosphere.
  - 3. A test covers the note's presence on each entry point with its switch off.
- **Data:** none.
- **API and events:** none.
- **UI:** the up-front notes.
- **Repo placement:** with WPS-001.
- **Dependencies:** WPS-001.
- **Acceptance:**
  - [ ] The refusal is visible before the work on every gated entry point.
- **Test plan:** the three-entry test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the notes localize.
