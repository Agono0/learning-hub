# 15.14 Invitations and joining

Header: repo read at branch head `0493a2b6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns how a person who is not yet a member gets in: the invite token, accepting it, resending and revoking it, and the optional rule that lets a verified domain join without an invite. Seats and plan counting are `02-entitlements-and-plan-limits.md` (ENT-004); roles are `04-admin-and-workspace-controls.md` (ADX-002); the member list that shows pending invites is ADX-001.

Read in the tree before writing:

- `packages/db/src/schema.ts` has no user, workspace, member or invite table; accounts arrive with the membership layer, so every table here is `[ ]` new with a migration placeholder.
- `packages/core/src/notification-center/` is the delivery path an invite email goes through; it is the only place that knows how to reach a person who has no account.
- `packages/core/src/share-channels/engine.ts` mints `lh2.` tokens with an expiry for share links; an invite token is a different token with a different audience and is not reused from there.
- ADX-001 rule 7 states that a pending invite shows its date and can be resent or revoked, and that revoking frees the seat immediately. This file states the mechanism under that rule.

### INV-001 An invite names one role, expires, and is bound to one address

- **Parent / sub-features:** root of 15.14. Children INV-002 (accepting), INV-003 (resend and revoke), INV-004 (domain join).
- **What it does:** An admin invites an address to a workspace with a named role, and the invite works once, for that address, until it expires.
- **Rules and edge cases:**
  - 1. An invite carries the workspace, the address, the role, the inviter and an expiry date, and all five are shown on the invite row before it is sent.
  - 2. The token is single use: accepting it consumes it, and a second use of the same link reports that it was already used and who joined, without granting anything.
  - 3. The token is bound to the invited address. Opening it while signed in as a different address is refused with the invited address masked, and the page offers to sign in as the invited one.
  - 4. The default expiry is stated in days and the admin can choose a shorter one, up to a stated maximum; an expired invite is not silently renewed.
  - 5. An invite for an address that is already an active member is refused at creation, and the admin sees that the person is already in rather than a generic success.
  - 6. A role of owner cannot be granted by invite; ownership moves through the explicit transfer (ADX-004).
  - 7. The invite email states the workspace name, the inviter, the role, the expiry and what the workspace is, and nothing about the workspace's content.
  - 8. The token appears in no log line, no referrer and no analytics event; the email link is the only copy.
  - 9. A test invites, accepts once, and asserts a second acceptance grants nothing and says why.
  - 10. A test opens a valid token while signed in as a different address and asserts a refusal with the masked address.
  - 11. A test asserts an owner invite is refused and that an already-member invite is refused with the specific reason.
- **Data:** `workspace_invites(id, workspace_id, email, role, token_hash, invited_by, expires_at, accepted_at, accepted_by, accepted_by_actor_id, accepted_member_id, accepted_by_source, revoked_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/workspaces/:id/invites` (`new`). Events `invite.created`, `invite.accepted`, `invite.revoked`.
- **UI:** the invite dialog with role and expiry, and the pending invite rows in the member list (ADX-001).
- **Repo placement:** core `packages/core/src/workspace/invite.ts` (`new`), tests (`new`).
- **Dependencies:** ADX-001, ADX-002, ADX-004, ENT-004, NTF-001.
- **Acceptance:**
  - [ ] The five facts are shown before sending.
  - [ ] The token is single use and consumed on acceptance.
  - [ ] The token is bound to the invited address.
  - [ ] Expiry is stated, chosen within a maximum, and never auto-renewed.
  - [ ] An owner role cannot be invited.
  - [ ] The token appears in no log, referrer or analytics event.
- **Test plan:** a single-use test; an address-mismatch test; an owner-refusal test; an already-member test; a token-leak grep over logs.
- **Sources:** our design; ADX-001 rule 7 is the parent rule.
- **Baseline:** `[ ]` no invite table or account layer exists.
- **Arabic and RTL:** The email is translated and right-aligned; the token stays Latin; the masked address keeps its script.

### INV-002 Accepting an invite works whether or not the person has an account

- **Parent / sub-features:** INV-001. Children INV-002.1 (existing account), INV-002.2 (new account).
- **What it does:** Opening a valid invite leads to a screen that either signs the person in and joins them, or creates their account and joins them, with the same outcome either way.
- **Rules and edge cases:**
  - 1. The accept screen states the workspace, the role and the inviter before the person commits, so joining is never a surprise click.
  - 2. An existing account with the invited address joins on one confirmation, and no new account is created.
  - 3. A new account is created with the invited address as its verified address, and the invite's expiry is paused from the moment the sign-up form is opened until it is completed or abandoned, up to a stated window.
  - 4. The invited address is verified as part of accepting, so an invite cannot be used to claim an address the person does not control.
  - 5. Accepting joins the person with the invited role, and the seat counts from acceptance (ENT-004 rule 4), not from the invite.
  - 6. The person lands in the workspace with the role's default view, not in a generic account screen, and the landing states what they can do.
  - 7. If the workspace was deleted between invite and acceptance, the page says so plainly and creates nothing.
  - 8. If the person is already a member of that workspace under a different address, the page says they are already in and offers no second membership.
  - 9. A test accepts as an existing account and asserts no new account row.
  - 10. A test accepts as a new account and asserts the seat counts from acceptance.
  - 11. A test asserts a deleted workspace between invite and accept creates nothing and says why.
- **Data:** the account and membership tables (`new`); the invite's `accepted_at` and accepted identity. `accepted_by` is the address the invite was issued to, written by the server, never a client string; `accepted_by_actor_id`, `accepted_member_id` and `accepted_by_source` (`verified`, `backfilled` or `unresolved`) record who accepted and how that was established. Rows from before the identity columns that cannot be proved to one member stay `unresolved`.
- **API and events:** `POST /api/invites/:token/accept` (`new`). Events `member.joined`.
- **UI:** the accept screen and the post-join landing.
- **Repo placement:** core `packages/core/src/workspace/accept.ts` (`new`), web routes (`new`), tests (`new`).
- **Dependencies:** INV-001, ENT-004, ADX-002.
- **Acceptance:**
  - [ ] The workspace, role and inviter are stated before committing.
  - [ ] An existing account joins without a second account.
  - [ ] The address is verified as part of accepting.
  - [ ] The seat counts from acceptance.
  - [ ] A deleted workspace creates nothing and says so.
- **Test plan:** an existing-account test; a new-account test; a deleted-workspace test; a duplicate-membership test.
- **Sources:** our design.
- **Baseline:** `[ ]` no account layer exists.
- **Arabic and RTL:** The accept screen is translated and mirrors; the landing keeps the workspace's own direction.

### INV-003 Resend and revoke are bounded, and both are visible

- **Parent / sub-features:** INV-001. Children INV-003.1 (resend), INV-003.2 (revoke).
- **What it does:** An admin can resend an invite a limited number of times, and can revoke it so it stops working immediately and the seat frees at once.
- **Rules and edge cases:**
  - 1. Resend issues a new token and invalidates the old one, so only the newest link works and the two cannot both be used.
  - 2. Resend is rate limited per invite and per workspace, with the limit stated, and the member list shows when the last one went out.
  - 3. Revoke marks the invite revoked, and any link already opened fails with a stated reason rather than a generic error.
  - 4. Revoking frees the seat immediately (ADX-001 rule 7) and the seat count updates on the same screen.
  - 5. Revoking an invite does not remove a person who already accepted it; that is the separate member removal (ADX-003).
  - 6. A resend after the invite expired issues a fresh expiry rather than reviving the old date, and the row shows the new date.
  - 7. Both actions are recorded in the audit log with who did them.
  - 8. A test resends and asserts the old token no longer works and the new one does.
  - 9. A test revokes and asserts an opened link fails and the seat count drops on the same response.
  - 10. A test hits the resend limit and asserts the refusal names the limit.
- **Data:** `invite.resend_count`, `invite.last_sent_at`, `invite.revoked_at` (`new`).
- **API and events:** `POST /api/workspaces/:id/invites/:id/resend` and `/revoke` (`new`). Events `invite.resent`, `invite.revoked`.
- **UI:** the pending invite row's actions and the seat count beside them.
- **Repo placement:** core `packages/core/src/workspace/invite.ts` (`new`), tests (`new`).
- **Dependencies:** INV-001, ADX-001, ADX-003, ENT-004.
- **Acceptance:**
  - [ ] A resend invalidates the previous token.
  - [ ] The resend limit is stated and enforced.
  - [ ] A revoked link fails with a stated reason.
  - [ ] Revoking frees the seat immediately.
  - [ ] Both actions are audited.
- **Test plan:** an old-token-invalid test; a revoke-and-seat test; a resend-limit test; an audit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing to resend or revoke yet.
- **Arabic and RTL:** Dates and counts use the locale's format; the row mirrors.

### INV-004 Domain join is off by default and needs a verified domain

- **Parent / sub-features:** INV-001. Children INV-004.1 (verification), INV-004.2 (join rule).
- **What it does:** An owner can allow people with an address on a verified domain to join without an invite, in a stated default role, and only after the domain is proven to belong to the workspace.
- **Rules and edge cases:**
  - 1. Domain join is off until an owner turns it on, and the switch states the default role it will grant.
  - 2. The domain is verified before the switch can be enabled, by a DNS record or a file served from the domain, and the verification state is shown with its date and method.
  - 3. A public email domain is never accepted as a join domain, and the refusal says why.
  - 4. A person joining by domain confirms the join and sees the role they will get; joining is never silent on first sign-in.
  - 5. A domain-joined member is counted and limited exactly like an invited one (ENT-004), and the seat limit stops the join with a stated reason rather than silently granting.
  - 6. Turning the switch off stops new joins and leaves existing domain-joined members in place, which the confirmation states.
  - 7. Every domain join is recorded in the audit log with the address and the rule that allowed it.
  - 8. A domain that stops verifying is flagged on the admin screen and new joins pause, while existing members stay.
  - 9. A test asserts a public domain is refused and an unverified domain cannot enable the switch.
  - 10. A test asserts a domain join stops at the seat limit with a stated reason.
  - 11. A test asserts turning the switch off leaves existing members and stops new ones.
- **Data:** `workspace_domains(workspace_id, domain, verified_at, method, default_role, join_enabled)` (`new`).
- **API and events:** `POST /api/workspaces/:id/domains` (`new`). Events `domain.verified`, `domain.join_enabled`, `member.joined`.
- **UI:** the domains screen with verification state and the join switch.
- **Repo placement:** core `packages/core/src/workspace/domain-join.ts` (`new`), tests (`new`).
- **Dependencies:** INV-001, INV-002, ENT-004, ADX-005.
- **Acceptance:**
  - [ ] Domain join is off by default.
  - [ ] The domain is verified before the switch can be enabled.
  - [ ] A public domain is refused with a reason.
  - [ ] A join is confirmed by the person and states the role.
  - [ ] The seat limit stops a join with a stated reason.
  - [ ] Turning it off leaves existing members.
  - [ ] Every domain join is audited with the rule that allowed it.
  - [ ] A domain that stops verifying pauses new joins and keeps existing members.
- **Test plan:** a public-domain test; an unverified-switch test; a seat-limit join test; a switch-off test; an audit test.
- **Sources:** our design. Nothing here comes from a vendor's plan comparison.
- **Baseline:** `[ ]` no domain or join concept exists.
- **Arabic and RTL:** Domains are Latin; the screen and its reasons are translated.
