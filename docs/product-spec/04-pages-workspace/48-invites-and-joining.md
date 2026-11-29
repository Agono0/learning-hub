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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/invite-links.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] An invite link has a role, an expiry and a use limit is tested.
  - [ ] Expiry is 1 to 30 days, default 7 is tested.
  - [ ] Limits are constants.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/invite-email.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] An invite goes to one address with a role is tested.
  - [ ] Up to 50 addresses per batch is tested.
  - [ ] Limits are constants.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/join-requests.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] A person can request access with a note up to 300 characters is tested.
  - [ ] Admins approve or deny is tested.
  - [ ] Limits are constants.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/domain-join.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] An admin can allow auto join for a verified email domain is tested.
  - [ ] Default is off is tested.
  - [ ] Limits are constants.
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
- **API and events:** not yet designed; route names are assigned at implementation.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/core/src/workspace/leave.ts` (new).
- **Dependencies:** PGS-001
- **Acceptance:**
  - [ ] A member can leave unless they are the last admin is tested.
  - [ ] Removal asks to reassign owned pages is tested.
  - [ ] Limits are constants.
- **Test plan:** leave tests.
- **Sources:** `../research/notion-inventory-02-blocks.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Labels are translated and layout mirrors.
