# 15.49 A session timeout policy

**Status:** reachable - `packages/core/src/admin/session-policy.ts` exists and the import graph reaches it; `packages/core/tests/admin-session-policy.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `4802f0b1` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the workspace rule that sessions must not live forever: an owner-set timeout, how it applies, and the honest moment it bites. Sessions are `26-member-sessions-and-devices.md` (that file owns listing and revoking); two-factor enforcement is `28-requiring-two-factor-sign-in.md` (TWN-001, the sibling enforcement pattern); audit is PRM-040.

Read in the tree before writing:

- 26's file owns what a session is and how it ends by hand; this file owns ending sessions by rule, and the ending kinds in the sign-in history (SGH-001) must name the timeout ending.
- TWN-001's pattern binds: an enforcement switch with a stated grace and an audited change; the timeout follows it.
- No policy table exists at this reading; the row is `[ ]` new, migration number placeholder.

### STO-001 The owner sets a maximum session age, and every session older than that ends

- **Parent / sub-features:** root of 15.49. Children STO-002 (the bite), STO-003 (the record and the exceptions).
- **What it does:** Workspace security settings offer a maximum session age; sessions older than the setting are ended, and the setting's change is announced before it bites.
- **Rules and edge cases:**
  - 1. The setting is a duration from a stated set, off by default, per workspace, because a workspace that handles ordinary study notes and one that handles payroll data are not the same risk.
  - 2. Turning it on or tightening it shows what will happen before it happens: how many current sessions exceed the new age, and that they will be ended, following TWN-001's announce-before-enforce pattern.
  - 3. The timeout counts from sign-in, not from last activity, and the setting says so in one line, because an idle timeout is a different policy with its own user-hostile edge cases and this file does not pretend otherwise.
  - 4. Loosening or turning off applies at once to future sessions; already-ended sessions stay ended, because resurrection is not a thing sessions do.
  - 5. The policy applies to every member including owners, stated on the screen, because an enforcement the enforcer escapes is a decoration.
  - 6. A test sets a timeout and asserts the pre-change count and the ending of exceeding sessions.
  - 7. A test loosens and asserts no resurrection.
  - 8. A test asserts the owner's own sessions are covered.
- **Data:** `workspace_session_policy(workspace_id, max_age, updated_by, updated_at)` (`new`), migration number placeholder.
- **API and events:** `PUT /api/workspaces/:id/session-policy` (`new`). Events `session_policy.changed`.
- **UI:** the setting with its pre-change statement.
- **Repo placement:** core `packages/core/src/admin/session-policy.ts` (`new`), tests (`new`).
- **Dependencies:** TWN-001, PRM-040.
- **Acceptance:**
  - [ ] Off by default, per workspace, from a stated set.
  - [ ] Pre-change count of affected sessions.
  - [ ] Age counts from sign-in, stated.
  - [ ] Loosening never resurrects.
  - [ ] Owners are covered, stated.
- **Test plan:** an enforcement test; a loosening test; an owner test.
- **Sources:** our design; the announce pattern follows TWN-001.
- **Baseline:** `[ ]` no session policy exists.
- **Arabic and RTL:** The setting and statements are translated; durations use the locale's units.

### STO-002 When a session times out, the member learns why, and the work in hand survives

- **Parent / sub-features:** STO-001. Children STO-002.1 (the ending), STO-002.2 (the return).
- **What it does:** A timed-out session ends at its next request; the member sees a stated message naming the workspace policy, and after signing back in lands where they were, with unsaved work preserved where the app holds drafts.
- **Rules and edge cases:**
  - 1. The ending message names the cause: the workspace requires sign-in every stated duration, in the member's language, because a bare "session expired" reads as a bug, not a policy.
  - 2. The sign-in history (SGH-001) records the ending as a policy timeout, its own kind, so the member's own record explains itself.
  - 3. Return lands on the page the member was on, and drafts held by the app (form drafts, editor autosaves per their own files) survive, because a security policy that eats work teaches people to hate security.
  - 4. A session mid-payment or mid-irreversible-confirm is not interrupted; the ending takes effect at the next ordinary request after it, stated in the policy text, because cutting a checkout in half is how double-charges happen.
  - 5. The timeout never ends another workspace's session: policies are per workspace, and a member in two workspaces lives under each one's rule, stated on the screen.
  - 6. A test times out a session and asserts the named message and the history kind.
  - 7. A test returns and asserts the landing page and the survived draft.
  - 8. A test asserts two workspaces apply their own policies independently.
- **Data:** the policy row (STO-001); history rows (SGH-001's table).
- **API and events:** part of the session lifecycle. Events `session.ended` with kind `policy_timeout`.
- **UI:** the timeout message and the return flow.
- **Repo placement:** core `packages/core/src/admin/session-policy.ts` (`new`), session middleware (exists, touched), tests (`new`).
- **Dependencies:** STO-001, SGH-001.
- **Acceptance:**
  - [ ] The message names the policy.
  - [ ] The history kind is policy timeout.
  - [ ] Return restores place and drafts.
  - [ ] Mid-confirm sessions finish their act first.
  - [ ] Policies are per workspace, stated.
- **Test plan:** a message test; a return test; a two-workspace test.
- **Sources:** our design.
- **Baseline:** `[ ]` no timeout ending exists.
- **Arabic and RTL:** The message is translated.

### STO-003 The policy's changes are audited, and there are no quiet exceptions

- **Parent / sub-features:** STO-001. Children STO-003.1 (the audit), STO-003.2 (no exceptions).
- **What it does:** Every policy change writes an audit row with the old and new values; the policy admits no per-member exceptions, and that is stated on the screen.
- **Rules and edge cases:**
  - 1. Each change records the actor, the old and new durations and the count of sessions the change will end, following TWN-001's audited-switch rule.
  - 2. There are no per-member exceptions, stated on the screen, because an exception list for a session policy is a backdoor with a settings page; service and automation access never rides member sessions (PAPI's family owns keys), so no exception is needed.
  - 3. The policy's current value and its last change are visible to every member on the workspace's security page, because a rule that binds everyone should be readable by everyone.
  - 4. A workspace deletion takes the policy row with it; the audit rows follow the audit log's own retention.
  - 5. The policy feeds no analytics and no digest (RPT-002).
  - 6. A test changes the policy and asserts the audit row's old, new and affected count.
  - 7. A test reads the security page as a member and asserts the visible value.
  - 8. A test looks for an exception mechanism and asserts none exists.
- **Data:** the policy row and audit rows (STO-001).
- **API and events:** part of STO-001's routes. No new events.
- **UI:** the security page's policy line.
- **Repo placement:** core `packages/core/src/admin/session-policy.ts` (`new`), tests (`new`).
- **Dependencies:** STO-001, TWN-001, PRM-040, RPT-002.
- **Acceptance:**
  - [ ] Audited changes with affected counts.
  - [ ] No exceptions, stated with the reason.
  - [ ] Visible to every member.
  - [ ] Deletion and retention follow their owners.
  - [ ] No analytics or digest.
- **Test plan:** an audit test; a visibility test; a no-exception test.
- **Sources:** our design.
- **Baseline:** `[ ]` no policy record exists.
- **Arabic and RTL:** The policy line is translated.
