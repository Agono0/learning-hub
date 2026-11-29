# 04.59 Devices and sessions

A person sees where they are signed in and can end sessions. Sync status is 04.24.

Research: `../research/appflowy-inventory-11-settings.md`. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No device list exists.

### PGS-690 [ ] Device list

- **Parent / sub-features:** parent PGS-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** The list shows device name, platform, last active time and approximate place.
- **Rules and edge cases:**
  1. The list shows device name, platform, last active time and approximate place.
  2. The current device is marked.
  3. Place is city level only and can be hidden.
  4. Up to 50 sessions are shown.
  5. Sessions idle 90 days are removed.
  6. The list is private to the person.
  7. Names are editable up to 40 characters.
  8. Times use the user zone.
- **Data:** `sessions(id, user_id, name, platform, last_seen_at)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/me/sessions`.
- **UI:** settings list.
- **Repo placement:** `packages/core/src/auth/sessions.ts` (new).
- **Dependencies:** workspace locale (04.54)
- **Acceptance:**
  - [ ] Current device is marked.
  - [ ] 90 day sessions are removed.
  - [ ] Name over 40 is refused.
- **Test plan:** session tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** List mirrors.

### PGS-691 [ ] End a session

- **Parent / sub-features:** parent PGS-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** A person can end any other session.
- **Rules and edge cases:**
  1. A person can end any other session.
  2. Ending signs the device out at its next request within 1 minute.
  3. Unsynced local edits on that device are kept and shown on next sign in.
  4. The current session ends with a normal sign out.
  5. Sign out of all others is one action.
  6. A confirm is needed for that action.
  7. Ending is logged for the person.
  8. A notice goes to the account email.
- **Data:** none new.
- **API and events:** `DELETE /api/me/sessions/[id]`.
- **UI:** row action and bulk button.
- **Repo placement:** `packages/core/src/auth/end-session.ts` (new).
- **Dependencies:** sync surface (04.24)
- **Acceptance:**
  - [ ] Unsynced edits are kept.
  - [ ] Takes effect within 1 minute.
  - [ ] Email notice is sent.
- **Test plan:** end tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages translated.

### PGS-692 [ ] New device notice

- **Parent / sub-features:** parent PGS-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** A new device sign in notifies the person by email and in app.
- **Rules and edge cases:**
  1. A new device sign in notifies the person by email and in app.
  2. The notice names platform and city.
  3. The notice has an End this session action.
  4. No notice for the first device.
  5. Notices are batched within 10 minutes.
  6. Notices cannot be turned off for new platforms.
  7. Place can be hidden in the notice.
  8. Email carries no workspace data.
- **Data:** none new.
- **API and events:** job `session.new.notify`.
- **UI:** notice row.
- **Repo placement:** `packages/core/src/auth/new-device.ts` (new).
- **Dependencies:** notifications (04.28)
- **Acceptance:**
  - [ ] First device sends no notice.
  - [ ] Batch within 10 minutes.
  - [ ] Email has no data.
- **Test plan:** notice tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Email translated.

### PGS-693 [ ] Offline devices and workspace access

- **Parent / sub-features:** parent PGS-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** A device offline for over 30 days must sign in again before syncing.
- **Rules and edge cases:**
  1. A device offline for over 30 days must sign in again before syncing.
  2. Local data on it stays until sign in.
  3. A removed member's device is cut off at the next request.
  4. Local data of a removed member is deleted on next open.
  5. The device list shows a last sync time.
  6. Policy values are labeled proposals.
  7. Cut off shows a clear message.
  8. Local deletion is logged on the device.
- **Data:** none.
- **API and events:** session checks on sync routes.
- **UI:** sync notice.
- **Repo placement:** `packages/core/src/auth/device-policy.ts` (new).
- **Dependencies:** workspace deletion (04.56)
- **Acceptance:**
  - [ ] 30 day rule holds.
  - [ ] Removed member data is deleted.
  - [ ] Message is shown.
- **Test plan:** policy tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Message translated.

### PGS-694 [ ] Session limits

- **Parent / sub-features:** parent PGS-690. Children .1 rules, .2 states, .3 errors.
- **What it does:** Up to 20 active sessions per person.
- **Rules and edge cases:**
  1. Up to 20 active sessions per person.
  2. The oldest idle session is ended when the limit is reached.
  3. A notice names the ended session.
  4. Rate limit for session creation is 10 per hour.
  5. Failed sign ins do not create sessions.
  6. Limits are constants labeled proposals.
  7. Errors name the cause.
  8. The device list shows the cap.
- **Data:** none.
- **API and events:** none.
- **UI:** limit text.
- **Repo placement:** `packages/core/src/auth/session-limits.ts` (new).
- **Dependencies:** limits as constants (PGS-535)
- **Acceptance:**
  - [ ] 21st session ends the oldest.
  - [ ] Rate limit holds.
  - [ ] Notice names it.
- **Test plan:** limit tests.
- **Sources:** `../research/appflowy-inventory-11-settings.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Text translated.
