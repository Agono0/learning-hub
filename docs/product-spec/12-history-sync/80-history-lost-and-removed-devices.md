# 12.80 History lost and removed devices

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The server cut off matters more than the local wipe.

### HIS-860 Lost device

- **Parent / sub-features:** parent HIS-001, children HIS-860.1 to HIS-860.2
- **What it does:** Lets a member cut off a device they lost.
- **Rules and edge cases:**
  1. The member sees a list of signed in devices with last seen time.
  2. Sign out of one device ends its session on the server at once.
  3. The device clears local data on its next contact if it is online.
  4. The member can sign out all other devices in one action.
  5. Each sign out is logged.
  6. A test asserts that a signed out session is refused by the server.
- **Data:** device rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `DELETE /api/me/devices/:id`.
- **UI:** a devices list.
- **Repo placement:** `packages/core/src/history/devices.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Server refuses.
  - [ ] Logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No device list exists.
- **Arabic and RTL:** Dates use the locale calendar.

### HIS-861 Local wipe on sign out

- **Parent / sub-features:** parent HIS-860, children HIS-861.1 to HIS-861.2
- **What it does:** States what a remote sign out clears.
- **Rules and edge cases:**
  1. The device removes cached pages, history and the outbox after upload attempt.
  2. An outbox that cannot upload is kept encrypted for 7 days (proposal) and then removed.
  3. Settings that are not personal remain.
  4. The wipe is shown to the member when they next open the app.
  5. A device that never returns keeps its data, which is why the server side cut off matters.
  6. A test asserts that cached pages are removed.
- **Data:** none.
- **API and events:** none.
- **UI:** a wiped notice.
- **Repo placement:** `packages/core/src/history/wipe.ts` (new)
- **Dependencies:** HIS-860, HIS-754
- **Acceptance:**
  - [ ] Pages removed.
  - [ ] Notice shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No wipe exists.
- **Arabic and RTL:** Notice text is translated.

### HIS-862 New device approval

- **Parent / sub-features:** parent HIS-860, children HIS-862.1 to HIS-862.2
- **What it does:** Checks a new device before it syncs.
- **Rules and edge cases:**
  1. A new device sync waits until an existing device or an emailed code approves.
  2. The approval shows device name, place from IP at country level and time.
  3. An approval expires after 10 minutes (proposal).
  4. Three failed codes lock approval for 15 minutes (proposal).
  5. The member is told on all devices.
  6. A test asserts the lock after three failed codes.
- **Data:** none.
- **API and events:** `POST /api/me/devices/:id/approve`.
- **UI:** an approval card.
- **Repo placement:** `packages/core/src/history/device-approve.ts` (new)
- **Dependencies:** HIS-860
- **Acceptance:**
  - [ ] Wait enforced.
  - [ ] Lock holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No device approval exists.
- **Arabic and RTL:** Card text is translated.

### HIS-863 Device names

- **Parent / sub-features:** parent HIS-860, children HIS-863.1 to HIS-863.2
- **What it does:** Makes devices recognizable.
- **Rules and edge cases:**
  1. The default name comes from the browser and system.
  2. A member can rename a device to 1 to 40 characters.
  3. Names are private to the member.
  4. A rename is a plain edit that syncs.
  5. A removed device keeps its name in the log.
  6. A test asserts the 40 character cap.
- **Data:** name column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `PATCH /api/me/devices/:id`.
- **UI:** a name field.
- **Repo placement:** `packages/core/src/history/device-name.ts` (new)
- **Dependencies:** HIS-860
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Private.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No device names exist.
- **Arabic and RTL:** Names take their own direction.

### HIS-864 Session lifetime

- **Parent / sub-features:** parent HIS-860, children HIS-864.1 to HIS-864.2
- **What it does:** Bounds how long a device stays signed in.
- **Rules and edge cases:**
  1. A session lasts 30 days from last use (proposal).
  2. A session of a shared device lasts 12 hours (proposal).
  3. A member marks a device as shared at sign in.
  4. Expiry behaves like a remote sign out.
  5. The member is told 1 day before expiry for normal sessions.
  6. A test asserts the 12 hour shared session.
- **Data:** none.
- **API and events:** none.
- **UI:** a shared device choice.
- **Repo placement:** `packages/core/src/history/session-life.ts` (new)
- **Dependencies:** HIS-860
- **Acceptance:**
  - [ ] Lifetimes hold.
  - [ ] Notice sent.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No session rule exists.
- **Arabic and RTL:** Times use the locale.

### HIS-865 Device history and young mode

- **Parent / sub-features:** parent HIS-860, children HIS-865.1 to HIS-865.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. A parent or teacher linked account can see device names and last seen for a young member.
  2. They cannot see page content.
  3. They can sign out a young member's device.
  4. The young member is told when this happens.
  5. Links between accounts are listed to the young member.
  6. A test asserts that page content is not visible.
- **Data:** none.
- **API and events:** none.
- **UI:** a linked accounts list.
- **Repo placement:** `packages/core/src/history/device-young.ts` (new)
- **Dependencies:** HIS-860
- **Acceptance:**
  - [ ] Scope limited.
  - [ ] Young told.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No linked account view exists.
- **Arabic and RTL:** Text is translated.
