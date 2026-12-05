# 15.31 Password policy per workspace

**Status:** reachable - `packages/core/src/admin/password-policy.ts` exists and the import graph reaches it; `packages/core/tests/admin-password-policy.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f133ee64` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the password rules a workspace can require of its members: the policy, when it bites, and the honest limits of what a password rule can buy. Two-factor is `28-requiring-two-factor-sign-in.md` (TWN-001); sessions are `26-member-sessions-and-devices.md` (DVC-001); audit is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- No policy table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder. Password storage itself belongs to the account area; this file owns the workspace's stated requirements and their enforcement points.
- TWN-001 owns requiring a second factor; the policy screen states the relation between the two, because a workspace that can require both should say which buys what.
- DVC-002 owns ending sessions; a policy change that invalidates passwords uses that machinery, and this file references it.

### PWC-001 The policy is a short list of stated rules, each with its reason shown

- **Parent / sub-features:** root of 15.31. Children PWC-002 (when the policy bites), PWC-003 (the honest limits).
- **What it does:** An owner can require a minimum length, a breach check, and a stated reuse horizon for members' passwords; each rule on the screen carries its one-line reason.
- **Rules and edge cases:**
  - 1. The rules offered are a stated, closed set: minimum length, a check against known breached passwords, and a count of previous passwords a new one must differ from; no arbitrary composition rules are offered, and the screen says why, because forced symbol soup buys length-theatre, not strength.
  - 2. Each rule shows its reason in one line next to it, so an owner configures understanding, not superstition.
  - 3. The policy applies to password sign-in for the workspace's members; SSO members (SSO-001) are governed by their provider and are excluded, with the exclusion stated on the screen.
  - 4. The policy is one set per workspace, owner-managed, and every change is audited with the old and new values (PRM-040).
  - 5. The policy never requires periodic rotation: the screen states that scheduled expiry is not offered and why, because forced rotation is the rule with the best-documented backfire.
  - 6. A test sets each rule and asserts the reason line and the audit entry.
  - 7. A test asserts SSO members are excluded and the screen says so.
  - 8. A test looks for a rotation option and asserts its absence with the stated why.
- **Data:** `workspaces.password_policy JSON` (`new` column), migration number placeholder.
- **API and events:** part of the workspace settings route. Events `workspace.password_policy.changed`.
- **UI:** the policy screen with its reason lines.
- **Repo placement:** core `packages/core/src/admin/password-policy.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-005, SSO-001, PRM-040.
- **Acceptance:**
  - [ ] A closed rule set: length, breach check, reuse horizon.
  - [ ] Every rule carries its reason.
  - [ ] SSO members are excluded, stated.
  - [ ] Changes are audited.
  - [ ] No rotation option, with the why stated.
- **Test plan:** a rule test; an exclusion test; an audit test; a no-rotation test.
- **Sources:** our design; composition-rule and rotation positions follow published guidance comparisons in `../research/`, uncredited.
- **Baseline:** `[ ]` no policy exists.
- **Arabic and RTL:** The screen and reasons are translated.

### PWC-002 The policy bites at set and at change, never as a surprise lockout

- **Parent / sub-features:** PWC-001. Children PWC-002.1 (enforcement points), PWC-002.2 (a stricter policy).
- **What it does:** The policy is checked when a member sets or changes their password; tightening the policy never locks out existing members mid-session, and the path for members under the new bar is stated.
- **Rules and edge cases:**
  - 1. Enforcement happens at password set and change: a password under the bar is refused with the failed rule named, and a breached password is refused with the breach check named, never a vague "not allowed".
  - 2. Tightening the policy does not expire existing passwords: members below the new bar are asked to change at next sign-in with a stated grace, and the owner sees the count of members still below the bar with the grace end date.
  - 3. The owner can require an immediate change for everyone below the bar, which ends those members' sessions (DVC-002) and forces a compliant change at next sign-in; the confirm states that this signs people out, because sometimes that is exactly what is wanted and it should be said.
  - 4. The breach check runs against a stated corpus without the password leaving the service in the clear, and the mechanism is described on the screen in one honest line.
  - 5. New invitations (INV-001) under a policy say the password rules on the accept screen, so a new member meets the bar once, not twice.
  - 6. A test sets an under-bar password and asserts the named refusal.
  - 7. A test tightens the policy and asserts the grace prompt, the count and the date.
  - 8. A test forces immediate change and asserts the sessions end and the confirm said so.
- **Data:** the policy column and per-member compliance state (`new`).
- **API and events:** part of the password routes. Events `member.password.below_policy`, `workspace.password_policy.enforced`.
- **UI:** the refusals, the grace prompt and the count row.
- **Repo placement:** core `packages/core/src/admin/password-policy.ts` (`new`), tests (`new`).
- **Dependencies:** PWC-001, DVC-002, INV-001.
- **Acceptance:**
  - [ ] Refusals name the failed rule.
  - [ ] Tightening graces, never locks out, with the count and date shown.
  - [ ] Immediate enforcement signs people out and says so.
  - [ ] The breach check's mechanism is stated honestly.
  - [ ] Invites carry the rules on the accept screen.
- **Test plan:** a named-refusal test; a grace test; a force test; an invite test.
- **Sources:** our design.
- **Baseline:** `[ ]` no enforcement exists.
- **Arabic and RTL:** The refusals and prompts are translated.

### PWC-003 The policy screen says what passwords cannot do, and points at the stronger tool

- **Parent / sub-features:** PWC-001. Children PWC-003.1 (the statement), PWC-003.2 (the pointer).
- **What it does:** The policy screen states plainly that password rules stop at guessing and reuse, and points at the two-factor requirement (TWN-001) as the control that covers theft.
- **Rules and edge cases:**
  - 1. The screen carries a stated note: a password policy defends against guessing and reuse, and does nothing against a stolen password; the note sits above the rules, not in a footnote.
  - 2. The note links the two-factor requirement (TWN-001) with one line on what it adds, so the owner reaches the stronger control from the weaker one's page.
  - 3. When both are on, the settings row shows them together with one combined line, so the security posture reads as a single statement.
  - 4. The note's claims are conservative and checkable: it promises nothing about preventing breaches, and it names the two things the policy actually does.
  - 5. A test reads the screen and asserts the note, the link and the combined line when both are on.
  - 6. A test asserts the note names exactly the policy's two effects and no more.
- **Data:** none new.
- **API and events:** none beyond PWC-001.
- **UI:** the note, the link and the combined line.
- **Repo placement:** core `packages/core/src/admin/password-policy.ts` (`new`), tests (`new`).
- **Dependencies:** PWC-001, TWN-001.
- **Acceptance:**
  - [ ] The note sits above the rules and names the limit.
  - [ ] The link reaches the two-factor screen with its one-liner.
  - [ ] Both-on shows one combined line.
  - [ ] The note promises nothing unprovable.
- **Test plan:** a screen test; a claims test.
- **Sources:** our design.
- **Baseline:** `[ ]` no note exists.
- **Arabic and RTL:** The note and lines are translated.
