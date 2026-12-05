# 04.34 Page ownership and transfer

Who owns a page, what ownership means, how it moves when a person leaves, and what an owner can do. PGS-021 owns the permission model; this file owns the owner record and transfer rules.

Research: `../research/notion-inventory-04-sharing.md` (page owner and workspace owner), `../research/anytype-inventory-03-collaboration-sharing.md` (owner role), `../research/appflowy-inventory-07-collaboration-sharing.md` (member removal). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `notes` has no owner column; the single user owns everything. Lane 11 adds the model.

### PGS-450 [ ] Owner record

- **Parent / sub-features:** parent PGS-450. Children .1 creator, .2 owner, .3 display.
- **What it does:** Each page has one owner, set at creation and shown in the info panel.
- **Rules and edge cases:**
  1. The creator is the first owner.
  2. The owner always has full access and cannot be removed without a transfer.
  3. The owner is shown in the info panel and the share dialog first.
  4. A page made from a template has the person who applied it as owner.
  5. A page made by import has the importer as owner.
  6. A page made by an automation has the person who set up the automation as owner and a source label.
  7. A page in a space whose owner role is the space has the space owners as managers but still one person as page owner.
  8. The owner field is a person id, never an email.
- **Data:** `pages.owner_id`. New migration, number assigned at implementation.
- **API and events:** read in page payload.
- **UI:** owner line in info panel.
- **Repo placement:** `packages/core/src/pages/owner.ts` (new).
- **Dependencies:** PGS-021.
- **Acceptance:**
  - [ ] One owner per page.
  - [ ] Owner cannot be removed without transfer.
  - [ ] Import sets the importer.
- **Test plan:** owner assignment tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names isolate bidi.

### PGS-451 [ ] Transfer ownership

- **Parent / sub-features:** parent PGS-450. Children .1 offer, .2 accept, .3 expire.
- **What it does:** An owner can hand a page to someone else, who must accept.
- **Rules and edge cases:**
  1. Transfer is offered to a person with at least edit access, or to a person who gets edit access with the offer.
  2. The recipient is notified and sees accept and decline; nothing changes until accept.
  3. An offer expires after 7 days and the owner is told.
  4. On accept the previous owner keeps full access unless they choose to drop to edit.
  5. Only one open offer exists per page.
  6. The owner can cancel an offer before accept.
  7. Transfer is logged with both people and time.
  8. Transfer of a page with children asks whether to transfer children too, default yes.
- **Data:** `ownership_offers(id, page_id, from_id, to_id, state, expires_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/pages/[id]/transfer`; emits `page.transfer.offered`.
- **UI:** a transfer dialog and notice.
- **Repo placement:** `apps/web/src/components/share/Transfer.tsx` (new).
- **Dependencies:** PGS-450.
- **Acceptance:**
  - [ ] Nothing changes before accept.
  - [ ] Offers expire in 7 days.
  - [ ] One open offer per page.
- **Test plan:** offer lifecycle tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dialog is translated.

### PGS-452 [ ] Person leaves or is removed

- **Parent / sub-features:** parent PGS-450. Children .1 reassign, .2 queue, .3 notice.
- **What it does:** Pages of a departing person move to a new owner by rule.
- **Rules and edge cases:**
  1. On removal an admin picks a new owner for all pages of the person in one step, with a default of the admin.
  2. Pages in a space default to the space owners, and the admin sees the list.
  3. Pages with no available owner stay under the removed person's name as former member until reassigned and are listed in an admin queue.
  4. The queue shows page, space and last edit and has a bulk assign action.
  5. A removed person's private pages are not reassigned unless an admin explicitly takes them, which is logged.
  6. Reassignment does not change any page content or history authorship.
  7. Admins get a count of pages reassigned.
  8. A deleted account leaves its authorship as Someone.
- **Data:** `pages.owner_id` null allowed with `former_owner_name`.
- **API and events:** `POST /api/members/[id]/reassign`; emits `member.pages.reassigned`.
- **UI:** an admin queue.
- **Repo placement:** `apps/web/src/components/settings/Reassign.tsx` (new).
- **Dependencies:** PGS-450, PGS-451.
- **Acceptance:**
  - [ ] Private pages need an explicit take.
  - [ ] History authorship is unchanged.
  - [ ] Queue supports bulk assign.
- **Test plan:** reassign fixtures.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names keep script.

### PGS-453 [ ] What an owner can do that others cannot

- **Parent / sub-features:** parent PGS-450. Children .1 delete, .2 share, .3 lock.
- **What it does:** A short list defines owner only powers.
- **Rules and edge cases:**
  1. Only the owner and space managers can permanently purge the page.
  2. Only the owner can transfer ownership.
  3. Only full access holders can change sharing; the owner is always one.
  4. Only the owner can set legal hold, with admins.
  5. An owner cannot lock out a manager from restore.
  6. An owner can leave the owner role only by transfer.
  7. The list is shown in the share dialog help.
  8. Each power is a named check in code.
- **Data:** none.
- **API and events:** checks in routes.
- **UI:** a help text.
- **Repo placement:** `packages/core/src/pages/owner-powers.ts` (new).
- **Dependencies:** PGS-450.
- **Acceptance:**
  - [ ] Powers are named checks.
  - [ ] Managers can restore.
  - [ ] Help text lists powers.
- **Test plan:** power matrix test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Help text is translated.

### PGS-454 [ ] Ownership in exports and public pages

- **Parent / sub-features:** parent PGS-450. Children .1 export, .2 public, .3 history.
- **What it does:** Owner information is handled with care outside the app.
- **Rules and edge cases:**
  1. Exports include the owner display name only if the option is on.
  2. Public pages never show the owner.
  3. History keeps the owner at each time as part of events.
  4. Share previews never include the owner.
  5. An export for backup includes owner ids for restore mapping.
  6. Restore maps owner ids to the same people or to the restoring admin if missing.
  7. Owner display name changes follow profile changes.
  8. Email addresses are never part of any of these.
- **Data:** none.
- **API and events:** none.
- **UI:** export options.
- **Repo placement:** `packages/core/src/pages/owner-export.ts` (new).
- **Dependencies:** PGS-450.
- **Acceptance:**
  - [ ] Public pages hide owner.
  - [ ] Backups hold ids.
  - [ ] Restore maps missing owners.
- **Test plan:** export tests.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Names isolate bidi.

### PGS-455 [ ] Shared ownership of a space root

- **Parent / sub-features:** parent PGS-450. Children .1 managers, .2 min, .3 recovery.
- **What it does:** Spaces avoid single points of loss.
- **Rules and edge cases:**
  1. Every space needs at least 2 owners when it has more than 5 members, and a warning shows if not.
  2. The workspace owner can always recover a space.
  3. A space with no active owner goes to the workspace owner.
  4. Owner changes in a space are logged.
  5. An admin can claim a space with a reason, logged.
  6. A claim notifies the previous owners.
  7. Claims are limited to workspace admins.
  8. Recovery never reveals private pages of members.
- **Data:** none.
- **API and events:** `POST /api/spaces/[id]/claim`; emits `space.claimed`.
- **UI:** a warning and a claim action.
- **Repo placement:** `apps/web/src/components/spaces/Claim.tsx` (new).
- **Dependencies:** PGS-450, PGS-401.
- **Acceptance:**
  - [ ] Warning at 5 members.
  - [ ] Claims notify owners.
  - [ ] Private pages stay hidden.
- **Test plan:** claim test.
- **Sources:** `../research/anytype-inventory-03-collaboration-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Warning text is translated.
