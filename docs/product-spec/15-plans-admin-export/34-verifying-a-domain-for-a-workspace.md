# 15.34 Verifying a domain for a workspace

**Status:** reachable - `packages/core/src/admin/domains.ts` exists and the import graph reaches it; `packages/core/tests/admin-domains.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `d3508459` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns proving the workspace controls a domain: the DNS check, what verification unlocks, and keeping it verified over time. Custom domains for published sites are `09-form-analytics-and-custom-domains.md` (SDO-001); SSO is `29-single-sign-on-for-a-workspace.md` (SSO-001); invitations are `14-invitations-and-joining.md` (INV-001).

Read in the tree before writing:

- No domain table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- SDO-001 owns verifying a hostname to serve a published site; this file owns verifying the domain itself as a workspace property, and it states that the two are different claims with different proofs, never one borrowed for the other.
- SSO-001 owns the provider connection; a verified domain is what makes domain-level policies meaningful, and this file states the dependency.

### VRY-001 Verification is one DNS proof, stated exactly, with the check repeatable on demand

- **Parent / sub-features:** root of 15.34. Children VRY-002 (what verification unlocks), VRY-003 (staying verified).
- **What it does:** The owner proves control of a domain by adding one stated DNS record; the workspace checks it, records the proof, and lets the owner re-check on demand.
- **Rules and edge cases:**
  - 1. The setup states the exact record to add: type, name and value, with the value unique per workspace, so a record proves this workspace's request, not the general idea of the domain.
  - 2. The check runs on demand and on a stated schedule; the screen shows the last check's time and result, and a re-check button, because DNS moves at its own pace and guessing helps nobody.
  - 3. A pending verification shows what the checker currently sees, with the common mistakes listed plainly: the record not there, the name one level off, the value quoted wrong.
  - 4. The domain is stored in its canonical form, and look-alike input, such as a pasted URL or a trailing dot, is normalized with the normalization shown, never silently reinterpreted.
  - 5. One domain verifies for one workspace; a domain verified elsewhere is refused with the conflict stated, and the resolution path named, because a domain is an identity, not a sticker.
  - 6. A test adds the record and asserts the check passes and the proof is recorded.
  - 7. A test checks too early and asserts the pending view with the mistake list.
  - 8. A test pastes a URL and asserts the shown normalization.
  - 9. A test verifies a domain already taken and asserts the conflict and the path.
- **Data:** `verified_domains(workspace_id, domain, record_value, verified_at, last_check_at, state)` (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/domains`, `POST /api/workspaces/:id/domains/:id/check` (`new`). Events `workspace.domain.verified`, `workspace.domain.check_failed`.
- **UI:** the setup and status screens.
- **Repo placement:** core `packages/core/src/admin/domains.ts` (`new`), worker checker (`new`), tests (`new`).
- **Dependencies:** ADX-005, PRM-040.
- **Acceptance:**
  - [ ] One stated record, unique per workspace.
  - [ ] On-demand and scheduled checks with visible results.
  - [ ] Pending shows what the checker sees plus the common mistakes.
  - [ ] Input is normalized with the normalization shown.
  - [ ] One domain, one workspace, with the conflict path named.
- **Test plan:** a happy-path test; a pending test; a normalization test; a conflict test.
- **Sources:** our design.
- **Baseline:** `[ ]` no domain row exists.
- **Arabic and RTL:** The screens are translated; DNS values stay Latin.

### VRY-002 Verification unlocks stated things, each gated on the check, never on the claim

- **Parent / sub-features:** VRY-001. Children VRY-002.1 (the unlocks), VRY-002.2 (losing the unlock).
- **What it does:** Domain-level policies, such as restricting joins to the domain's email addresses and marking SSO users from it, take effect only while the domain is verified, and every gated surface names the requirement.
- **Rules and edge cases:**
  - 1. The stated unlocks: restricting new joins to addresses on the domain (INV-001), and treating provider users on the domain as the workspace's own in the SSO mapping (SSO-002); each is a separate switch, each gated on verification.
  - 2. Every gated surface shows the requirement where the switch lives: a domain-restricted join setting names the verified domain it depends on and refuses to turn on without it, with the refusal stating why.
  - 3. Verification of a domain never changes what a published site's custom hostname does (SDO-001), and the screen says so, because the two proofs answer different questions.
  - 4. If verification lapses (VRY-003), every gated policy keeps its setting but stops applying, and each surface shows paused-until-reverified, because silently dropping a security policy is worse than loudly pausing it.
  - 5. Turning a gated policy off is always allowed, verified or not; losing verification never traps a setting in the on position.
  - 6. A test turns on a gated policy without verification and asserts the refusal.
  - 7. A test lapses verification and asserts each policy pauses with the stated label.
  - 8. A test turns a policy off while unverified and asserts it is allowed.
- **Data:** the domain row's state (VRY-001).
- **API and events:** part of the settings routes. Events `workspace.domain.policy_paused`, `workspace.domain.policy_resumed`.
- **UI:** the gated switches with their requirement lines.
- **Repo placement:** core `packages/core/src/admin/domains.ts` (`new`), tests (`new`).
- **Dependencies:** VRY-001, INV-001, SSO-002, SDO-001.
- **Acceptance:**
  - [ ] Each unlock is a separate switch gated on verification.
  - [ ] Switches name the requirement and refuse without it.
  - [ ] Site hostnames are stated as unaffected.
  - [ ] Lapse pauses policies loudly; settings survive.
  - [ ] Off is always allowed.
- **Test plan:** a gate test; a lapse test; an always-off test.
- **Sources:** our design.
- **Baseline:** `[ ]` no gated policies exist.
- **Arabic and RTL:** The requirement lines are translated.

### VRY-003 Verification is re-checked on a stated schedule, and losing it is announced before it bites

- **Parent / sub-features:** VRY-001. Children VRY-003.1 (the re-check), VRY-003.2 (the lapse).
- **What it does:** The record is re-checked on a stated schedule; a failing re-check warns the owners with a stated grace before policies pause, and a lapse and its recovery are both recorded.
- **Rules and edge cases:**
  - 1. The re-check cadence is stated, and a failing check starts a stated grace period, not an instant lapse, because DNS records get edited for good reasons.
  - 2. During grace the owners are mailed and shown a banner naming the domain, the failing check and the date policies will pause, with the exact record to restore.
  - 3. A record that comes back during grace clears the warning with no pause, and the recovery is recorded, so the audit shows the whole episode.
  - 4. After grace the policies pause per VRY-002, and the domain row shows lapsed with the date; re-verifying later is the same one-record flow, and policies resume with the resume event.
  - 5. Removing the domain from the workspace is allowed any time with a confirm stating which policies will stop, and the removal is audited.
  - 6. A test fails a re-check and asserts the grace, the mail, the banner and the date.
  - 7. A test restores the record mid-grace and asserts the recovery record and no pause.
  - 8. A test lapses and re-verifies and asserts the pause and resume events.
  - 9. A test removes the domain and asserts the confirm's policy list and the audit row.
- **Data:** the domain row's check history (VRY-001).
- **API and events:** the checker job. Events `workspace.domain.grace_started`, `workspace.domain.lapsed`, `workspace.domain.recovered`, `workspace.domain.removed`.
- **UI:** the banner and the domain row.
- **Repo placement:** core `packages/core/src/admin/domains.ts` (`new`), worker checker (`new`), tests (`new`).
- **Dependencies:** VRY-001, VRY-002, PRM-040.
- **Acceptance:**
  - [ ] Re-checks on a stated cadence with a stated grace.
  - [ ] Grace mails and banners name the fix and the date.
  - [ ] Recovery in grace pauses nothing and is recorded.
  - [ ] Lapse pauses; re-verifying resumes; both are events.
  - [ ] Removal states the stopping policies and is audited.
- **Test plan:** a grace test; a recovery test; a lapse-resume test; a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no re-check exists.
- **Arabic and RTL:** The banner and mails are translated; dates use the locale's format.
