# 15.30 An IP allow-list for a workspace

**Status:** reachable - `apps/web/next.config.ts` exists and the import graph reaches it; `packages/core/tests/admin-ip-allowlist.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns restricting a workspace to stated networks: the list, the block page, and the emergency path when a member is locked out by their own travel. Security surfaces are `04-admin-and-workspace-controls.md`; audit is `19-audit-log.md` (PRM-040); support access is `13-support-actions-catalogue.md` (SUP-001).

Read in the tree before writing:

- No allow-list table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- The list gates workspace data, not the account: a member can still sign in and reach other workspaces, and this file states that boundary wherever it matters.
- `apps/web/next.config.ts` shows requests carry the headers this enforcement reads; the entry states the spoofing rule rather than trusting a header blindly.

### IPW-001 The list is stated networks, owner-managed, and audited end to end

- **Parent / sub-features:** root of 15.30. Children IPW-002 (the block), IPW-003 (locked out by travel).
- **What it does:** An owner can list the networks a workspace answers to; requests from anywhere else are refused before any workspace data is touched.
- **Rules and edge cases:**
  - 1. The list holds stated networks in CIDR form with a label each, so six months later the entry still says whose office it was.
  - 2. The check runs before any workspace handler reads or writes data, and a refused request gets the same shape of refusal everywhere (ERR-001), not a data-shaped hint.
  - 3. The list gates workspace data only: signing in, the account's own settings and other workspaces stay reachable, and the setting screen states this in one line, so nobody fears losing their account over a network rule.
  - 4. The owner adding the first entry sees the address they are currently on and a confirm that includes it, because locking yourself out mid-setup is the classic failure of every allow-list.
  - 5. Every change to the list is audited with the actor, the old and new value, and the time (PRM-040).
  - 6. The client address is taken from the trusted proxy's verified chain, never from a client-supplied header, and the rule is stated in the entry because the whole feature is theatre otherwise.
  - 7. A test adds an entry and asserts the current address is shown and must be confirmed in.
  - 8. A test requests from outside the list and asserts the refusal shape and that no handler ran.
  - 9. A test spoofs a client header and asserts the refusal stands.
- **Data:** `ip_allowlist(workspace_id, cidr, label, added_by, added_at)` (`new`), migration number placeholder.
- **API and events:** `GET/POST/DELETE /api/workspaces/:id/ip-allowlist` (`new`). Events `workspace.allowlist.changed`.
- **UI:** the list screen with the current-address confirm.
- **Repo placement:** core `packages/core/src/admin/ip-allowlist.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-005, ERR-001, PRM-040.
- **Acceptance:**
  - [ ] Entries are CIDR plus label.
  - [ ] The check runs before any handler, with one refusal shape.
  - [ ] The account and other workspaces stay reachable, stated.
  - [ ] First-entry setup shows and confirms the current address.
  - [ ] Changes are audited; the address source is spoof-proof.
- **Test plan:** a self-include test; a refusal test; a spoof test; an audit test.
- **Sources:** `apps/web/next.config.ts` read for the header environment.
- **Baseline:** `[ ]` no list exists.
- **Arabic and RTL:** The screen is translated; CIDR values stay Latin.

### IPW-002 The block page says whose rule fired and what to do, and logs every refusal

- **Parent / sub-features:** IPW-001. Children IPW-002.1 (the page), IPW-002.2 (the log).
- **What it does:** A refused member sees a stated page naming the workspace's network rule and their options; every refusal is logged with the address and time.
- **Rules and edge cases:**
  - 1. The page states that this workspace is limited to certain networks, that the member's current network is not one of them, and the options: switch network, or contact the workspace owner, with the owner not named on the page.
  - 2. The page never shows the list itself, the member's own address, or any hint about which networks pass, because the list is part of the defence.
  - 3. Each refusal is logged with the address, the time and the workspace, and the owner can see the recent refusal count on the list screen, so a misconfigured entry shows up as a number, not as complaints.
  - 4. A member with several workspaces sees the refusal only for the listed one; the page links their other workspaces normally.
  - 5. API and webhook traffic from outside the list is refused the same way, and the refusal answer there is the API's own error shape (PAPI-005), never the human page.
  - 6. A test is refused and asserts the page's content and what it withholds.
  - 7. A test asserts the refusal count appears on the list screen.
  - 8. A test calls the API from outside and asserts the API error shape.
- **Data:** the refusal log (`new`).
- **API and events:** part of the gate. Events `workspace.allowlist.refused`.
- **UI:** the block page and the refusal count.
- **Repo placement:** core `packages/core/src/admin/ip-allowlist.ts` (`new`), tests (`new`).
- **Dependencies:** IPW-001, PAPI-005, ERR-001.
- **Acceptance:**
  - [ ] The page states the rule and the options, and names no owner.
  - [ ] The page withholds the list and the member's address.
  - [ ] Refusals are logged with a visible count.
  - [ ] Other workspaces stay linked.
  - [ ] API refusals use the API error shape.
- **Test plan:** a page-content test; a withholding test; a count test; an API test.
- **Sources:** our design.
- **Baseline:** `[ ]` no block page exists.
- **Arabic and RTL:** The page is translated.

### IPW-003 A travelling member has a stated exception path, and it is time-boxed

- **Parent / sub-features:** IPW-001. Children IPW-003.1 (the exception), IPW-003.2 (the audit trail).
- **What it does:** An owner can grant a member a time-boxed exception for a stated network or anywhere-access, and every exception expires on its own with the whole trail in the audit log.
- **Rules and edge cases:**
  - 1. The exception names the member, the scope (one added network or any network), and the end date, and it is granted from the member list (ADX-001) with a stated reason.
  - 2. The exception expires automatically at its end date; there is no open-ended exception, and the list screen shows active exceptions with their remaining time, so none is forgotten.
  - 3. The member is notified that an exception was granted and when it ends, because a silent relaxation of a security rule is the kind that gets discovered at the worst time.
  - 4. A support agent (SUP-001) cannot grant exceptions; the owner path is the only one, and a support request gets the stated reply naming the owner.
  - 5. Requests under an exception are logged as exception traffic, so the audit view separates them from listed-network traffic without extra work.
  - 6. A test grants an exception and asserts the scope, the end date, the member notice and the audit row.
  - 7. A test reaches the end date and asserts the exception lapses and the member is refused again.
  - 8. A test asks support for an exception and asserts the refusal naming the owner.
- **Data:** `ip_allowlist_exceptions(id, workspace_id, member_id, scope, reason, ends_at)` (`new`).
- **API and events:** `POST /api/workspaces/:id/members/:id/ip-exception` (`new`). Events `workspace.allowlist.exception_granted`, `workspace.allowlist.exception_expired`.
- **UI:** the exception action and the active-exceptions row.
- **Repo placement:** core `packages/core/src/admin/ip-allowlist.ts` (`new`), worker job (`new`), tests (`new`).
- **Dependencies:** IPW-001, IPW-002, ADX-001, SUP-001, PRM-040.
- **Acceptance:**
  - [ ] Exceptions name member, scope, reason and end date.
  - [ ] Every exception expires and is shown while active.
  - [ ] The member is told at grant and the end is stated.
  - [ ] Support cannot grant; the owner is named.
  - [ ] Exception traffic is separately visible in the audit view.
- **Test plan:** a grant test; an expiry test; a support test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exception path exists.
- **Arabic and RTL:** The notices are translated; dates use the locale's format.
