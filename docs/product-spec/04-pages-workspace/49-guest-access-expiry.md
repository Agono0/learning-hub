# 04.49 Guest access expiry

Time limited access for guests. Roles are in the permissions surface (04.21); invites are 04.48.

Research: `../research/notion-inventory-04-sharing.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Guest access has no expiry today.

### PGS-590 [ ] Expiry setting

- **Parent / sub-features:** parent PGS-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** A guest grant can have an expiry date and time.
- **Rules and edge cases:**
  1. A guest grant can have an expiry date and time.
  2. Allowed range is 1 hour to 365 days from now.
  3. Default is no expiry, shown as such.
  4. Expiry is stored in UTC and shown in the viewer's timezone.
  5. Changing expiry takes effect within 1 minute.
  6. Expiry can be extended by the grantor or an admin.
  7. Members cannot be given an expiry in this file.
  8. Setting or changing expiry is an audit event.
- **Data:** `page_shares.expires_at`. New migration, number assigned at implementation.
- **API and events:** `PATCH /api/pages/[id]/shares/[shareId]` {expiresAt}.
- **UI:** Date and time picker in the share dialog with quick picks 1 day, 7 days, 30 days.
- **Repo placement:** `packages/core/src/sharing/expiry.ts` (new).
- **Dependencies:** permissions surface (04.21), PGS-540
- **Acceptance:**
  - [ ] An expiry in the past is rejected.
  - [ ] An expiry beyond 365 days is rejected.
  - [ ] Audit event is written on change.
- **Test plan:** expiry unit tests with a fake clock.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar; picker mirrors.

### PGS-591 [ ] Enforcement

- **Parent / sub-features:** parent PGS-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** Expired grants deny read and write at the server.
- **Rules and edge cases:**
  1. Expired grants deny read and write at the server.
  2. Open sessions lose access at the next request.
  3. A guest mid edit gets a save error with an expired message and keeps local text.
  4. Offline edits after expiry are rejected on sync and held for the guest to copy.
  5. Expired grants stay listed as Expired for 30 days.
  6. Public link shares can also expire with the same rules.
  7. Enforcement never deletes content.
  8. Clock skew tolerance is 60 seconds.
- **Data:** none new.
- **API and events:** server middleware on page routes.
- **UI:** expired screen with a request again button.
- **Repo placement:** `packages/core/src/sharing/enforce.ts` (new).
- **Dependencies:** sync surface (04.24)
- **Acceptance:**
  - [ ] Request after expiry returns 403.
  - [ ] Offline edit after expiry is not applied.
  - [ ] Content is intact after expiry.
- **Test plan:** enforcement tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Message is translated.

### PGS-592 [ ] Expiry reminders

- **Parent / sub-features:** parent PGS-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** The grantor is notified 3 days and 1 day before expiry.
- **Rules and edge cases:**
  1. The grantor is notified 3 days and 1 day before expiry.
  2. Guests are notified 1 day before if they have an email.
  3. A notice has an Extend action.
  4. No notice is sent for grants under 2 days long.
  5. Notices respect quiet hours.
  6. Extending cancels pending notices.
  7. A notice names the page by id only in email.
  8. Reminders can be turned off per workspace.
- **Data:** `share_reminders`. New migration, number assigned at implementation.
- **API and events:** job `share.expiry.remind`.
- **UI:** notification row with Extend.
- **Repo placement:** `packages/core/src/sharing/remind.ts` (new).
- **Dependencies:** notifications (04.28)
- **Acceptance:**
  - [ ] Short grants send no reminder.
  - [ ] Extending cancels reminders.
  - [ ] Emails carry no title.
- **Test plan:** reminder tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notices translated.

### PGS-593 [ ] Request access again

- **Parent / sub-features:** parent PGS-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** An expired guest can send a request with a note up to 300 characters.
- **Rules and edge cases:**
  1. An expired guest can send a request with a note up to 300 characters.
  2. One open request per grant.
  3. The grantor approves with a new expiry.
  4. Denial is silent unless a note is added.
  5. Requests expire after 14 days.
  6. Repeat requests are limited to 3 per 30 days.
  7. The request page shows no content from the page.
  8. Requests are audit events.
- **Data:** `share_requests`. New migration, number assigned at implementation.
- **API and events:** `POST /api/shares/[shareId]/request`.
- **UI:** request form on the expired screen.
- **Repo placement:** `packages/core/src/sharing/request.ts` (new).
- **Dependencies:** join requests (PGS-582)
- **Acceptance:**
  - [ ] The page title is not shown to the guest.
  - [ ] A fourth request in 30 days is refused.
  - [ ] Approval sets a new expiry.
- **Test plan:** request tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Form translated.

### PGS-594 [ ] Expiry list for admins

- **Parent / sub-features:** parent PGS-590. Children .1 rules, .2 states, .3 errors.
- **What it does:** Admins see grants expiring in the next 30 days.
- **Rules and edge cases:**
  1. Admins see grants expiring in the next 30 days.
  2. The list shows page id count, grantee and date.
  3. Filter is by grantee, role and days left.
  4. Bulk extend acts on up to 50 grants.
  5. Bulk revoke asks to type the count.
  6. The list loads 50 at a time.
  7. CSV export is available.
  8. Access is audit logged.
- **Data:** none new.
- **API and events:** `GET /api/workspaces/[id]/shares/expiring?days=`.
- **UI:** admin table with bulk bar.
- **Repo placement:** `apps/web/src/components/settings/ExpiringShares.tsx` (new).
- **Dependencies:** audit log (PGS-540)
- **Acceptance:**
  - [ ] The 51st bulk item is refused.
  - [ ] Typed count is required to revoke.
  - [ ] Titles show only for readable pages.
- **Test plan:** table tests.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV has a byte order mark.
