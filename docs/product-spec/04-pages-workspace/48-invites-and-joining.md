# 04.48 Invites and joining a workspace

How people join: invite links, email invites and requests. Roles are PGS-21x; this file owns joining.

Research: `../research/notion-inventory-02-blocks.md`, `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No invite flow exists.

### PGS-580 [ ] Invite link

- **Parent / sub-features:** parent PGS-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** An invite link has a role, an expiry and a use limit.
- **Rules and edge cases:**
  1. An invite link has a role, an expiry and a use limit.
  2. Expiry is 1 to 30 days, default 7.
  3. Use limit is 1 to 100 or unlimited for admins only.
  4. A link can be revoked at once.
  5. A used up or expired link shows a clear message.
  6. Links are unguessable with at least 128 bits.
  7. Links are never shown to non admins.
  8. Creating and revoking are audit events.
- **Data:** none.
- **API and events:** `POST /api/workspaces/[id]/invite-links`, `DELETE .../[linkId]`.
- **UI:** Settings list with role, expiry, uses left and Revoke.
- **Repo placement:** `packages/core/src/workspace/invite-links.ts` (new).
- **Dependencies:** permissions surface (04.21), PGS-540 audit
- **Acceptance:**
  - [ ] Expiry outside 1 to 30 days is rejected.
  - [ ] A revoked link returns the revoked message at once.
  - [ ] Unlimited uses need an admin.
- **Test plan:** link tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-581 [ ] Email invite

- **Parent / sub-features:** parent PGS-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** An invite goes to one address with a role.
- **Rules and edge cases:**
  1. An invite goes to one address with a role.
  2. Up to 50 addresses per batch.
  3. Invalid addresses are listed and skipped.
  4. Resend is limited to once per hour.
  5. Invites expire after 14 days.
  6. A pending list shows status.
  7. Accepting needs sign in with any email, then confirms the invited address.
  8. A declined invite is marked.
- **Data:** none.
- **API and events:** `POST /api/workspaces/[id]/invites` {emails[], role}.
- **UI:** Invite dialog with chips, status list and Resend.
- **Repo placement:** `packages/core/src/workspace/invite-email.ts` (new).
- **Dependencies:** PGS-580, PGS-530 limits
- **Acceptance:**
  - [ ] The 51st address is refused.
  - [ ] Resend within an hour is refused.
  - [ ] An invite older than 14 days shows Expired.
- **Test plan:** email invite tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-582 [ ] Join requests

- **Parent / sub-features:** parent PGS-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** A person can request access with a note up to 300 characters.
- **Rules and edge cases:**
  1. A person can request access with a note up to 300 characters.
  2. Admins approve or deny.
  3. One open request per person per workspace.
  4. Denial can be silent or with a note.
  5. Requests expire after 30 days.
  6. Approval notifies the person.
  7. Repeat denied requests are limited to 3 per 90 days.
  8. Requests are listed to admins only.
- **Data:** none.
- **API and events:** `POST /api/workspaces/[id]/join-requests`, `PATCH .../[id]` approve or deny.
- **UI:** Request form with note; admin queue.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PGS-580, permissions surface (04.21)
- **Acceptance:**
  - [ ] A second open request is refused.
  - [ ] Requests close after 30 days.
  - [ ] A fourth denied request in 90 days is blocked.
- **Test plan:** request tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-583 [ ] Domain based joining

- **Parent / sub-features:** parent PGS-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** An admin can allow auto join for a verified email domain.
- **Rules and edge cases:**
  1. An admin can allow auto join for a verified email domain.
  2. Default is off.
  3. Auto join gives the lowest role.
  4. Verification uses a DNS record.
  5. Only verified emails qualify.
  6. Common free mail domains cannot be claimed.
  7. Turning it off does not remove members.
  8. Changes are audit events.
- **Data:** none.
- **API and events:** `PUT /api/workspaces/[id]/domain-join`; verification record check job.
- **UI:** Settings toggle with DNS instructions and status.
- **Repo placement:** `packages/core/src/workspace/domain-join.ts` (new).
- **Dependencies:** PGS-580, PGS-540
- **Acceptance:**
  - [ ] Free mail domains are refused.
  - [ ] Unverified domains never auto join.
  - [ ] Turning off leaves members in place.
- **Test plan:** domain tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.

### PGS-584 [ ] Leaving and removal

- **Parent / sub-features:** parent PGS-580. Children .1 rules, .2 states, .3 errors.
- **What it does:** A member can leave unless they are the last admin.
- **Rules and edge cases:**
  1. A member can leave unless they are the last admin.
  2. Removal asks to reassign owned pages.
  3. Unassigned pages go to the workspace owner.
  4. Removed members lose access at once.
  5. Their comments stay under their name.
  6. Offline edits made before removal are rejected on sync with a message.
  7. Seats update at once.
  8. Both actions are audit events.
- **Data:** none.
- **API and events:** `POST /api/workspaces/[id]/leave`, `DELETE .../members/[id]` with reassign target.
- **UI:** Confirm dialog with reassign picker.
- **Repo placement:** `packages/core/src/workspace/leave.ts` (new).
- **Dependencies:** ownership transfer (04.34), PGS-530
- **Acceptance:**
  - [ ] The last admin cannot leave.
  - [ ] Unassigned pages go to the workspace owner.
  - [ ] Offline edits after removal are rejected on sync with a message.
- **Test plan:** leave tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
