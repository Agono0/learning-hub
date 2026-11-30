# 09.42 Notifications when a shared page changes

Repo facts checked at commit 37105ab against `apps/web/src/server/handlers/notifications/log/route.ts` and `.../prefs/route.ts` (`queryLimit(url.searchParams, 50, 200)`), `apps/web/public/sw.js` (push handling), COL-090 to COL-099 (event classes, channels, caps, quiet hours, log, push lifecycle, precedence, coalescing, failures, mute), HIS-029 (versions). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A page change can notify watchers, commenters, assignees and the whole workspace. Nothing states which change earns a notification or how several changes in a row are counted. These entries state it, per change kind and per recipient kind.

### COL-450 Which changes notify

- **Parent / sub-features:** parent COL-090, children COL-450.1 to COL-450.3
- **What it does:** Lists the page changes that may notify and the ones that never do.
- **Rules and edge cases:**
  1. Notifying: a new comment, a reply, a mention, a new version saved by another member, a status change, a permission change, a restore.
  2. Never notifying: autosave checkpoints, cursor moves, a rename that only changes case, a title change by the same member within 10 minutes of the last one (proposal).
  3. A version saved by the member themselves never notifies that member.
  4. A permission change notifies only the members whose access changed, not the whole workspace.
  5. A restore notifies members who had the page open in the last 7 days (proposal).
  6. A test asserts each never-notify case and the self-change rule.
- **Data:** none.
- **API and events:** change events carry a `notify_class`; no new table.
- **UI:** none.
- **Repo placement:** `packages/core/src/notifications/page-changes.ts` (new).
- **Dependencies:** COL-090, HIS-029.
- **Acceptance:**
  - [ ] Seven notifying kinds are listed.
  - [ ] Autosave and cursor moves never notify.
  - [ ] Self-changes never notify the author.
  - [ ] A permission change notifies only affected members.
- **Test plan:** unit tests per kind; a self-change test; a permission-change test.
- **Sources:** none external; the 10-minute and 7-day windows are our proposals.
- **Baseline:** [~] Notifications exist for comments and mentions; version and permission changes have no stated class.
- **Arabic and RTL:** Notification text is Arabic-ready; page titles keep their own direction.

### COL-451 Watching a page

- **Parent / sub-features:** parent COL-450, children COL-451.1 to COL-451.2
- **What it does:** States how a member watches a page and what watching covers.
- **Rules and edge cases:**
  1. A member watches a page explicitly, or implicitly by commenting on it or being mentioned in it.
  2. Watching covers the page and its sub-pages, not the whole workspace.
  3. Unwatching stops future notifications and keeps past entries in the log (COL-093).
  4. A member who leaves the workspace stops receiving notifications and the watch row is removed.
  5. Watching a page in a deck watches that slide only.
  6. A test asserts the implicit watch and the removal on leaving.
- **Data:** watch rows (member, page); no new table.
- **API and events:** `POST /api/pages/:id/watch`; no new event.
- **UI:** a watch toggle on the page menu and a watched-pages list.
- **Repo placement:** `packages/core/src/notifications/watch.ts` (new).
- **Dependencies:** COL-450, COL-093, COL-214.
- **Acceptance:**
  - [ ] Explicit and implicit watching both work.
  - [ ] Sub-pages are covered.
  - [ ] Unwatching keeps the log.
  - [ ] Leaving removes the watch.
- **Test plan:** unit tests per rule; a sub-page test; a leaving test.
- **Sources:** none external.
- **Baseline:** [ ] Pages cannot be watched; notifications follow comments only.
- **Arabic and RTL:** The watch toggle label is Arabic-ready.

### COL-452 Several changes in a row

- **Parent / sub-features:** parent COL-450, children COL-452.1 to COL-452.2
- **What it does:** States how repeated changes to one page become one notification.
- **Rules and edge cases:**
  1. Changes to the same page within 10 minutes become one notification naming the count and the last changer (proposal).
  2. A comment and a version change on the same page stay separate, because a member acts on them differently.
  3. Coalescing never merges across pages.
  4. A mention inside a coalesced group is sent immediately and not counted in the group (COL-096).
  5. The group keeps the earliest time as its time and the latest as its update time.
  6. A test asserts the merge window and the mention exception.
- **Data:** none.
- **API and events:** notification grouping keys; no new event.
- **UI:** one row per group with the count.
- **Repo placement:** `packages/core/src/notifications/coalesce-pages.ts` (new).
- **Dependencies:** COL-450, COL-097, COL-096.
- **Acceptance:**
  - [ ] Ten minutes is the merge window.
  - [ ] Comment and version stay separate.
  - [ ] Pages never merge.
  - [ ] A mention is sent immediately.
- **Test plan:** unit tests per rule; a mixed-kind test.
- **Sources:** none external; the 10-minute window is our proposal.
- **Baseline:** [~] Coalescing exists for digests; page changes have no grouping key.
- **Arabic and RTL:** The count sentence uses Western digits.

### COL-453 A shared page on a device with no session

- **Parent / sub-features:** parent COL-450, children COL-453.1 to COL-453.2
- **What it does:** States what a push does when the device's session ended or the account signed out.
- **Rules and edge cases:**
  1. A push for a page the device can no longer open is dropped and counted as dropped (COL-098).
  2. The push subscription is removed when the sign-out completes (COL-094).
  3. A device with notifications off shows the change in the in-app log on next open.
  4. The push body never contains page text, only the page title and the changer's name.
  5. A dropped push is not retried.
  6. A test asserts the dropped count and that the body holds no page text.
- **Data:** none.
- **API and events:** push handler; no new event.
- **UI:** the in-app log row.
- **Repo placement:** `apps/web/src/server/handlers/notifications/push-page.ts` (new).
- **Dependencies:** COL-450, COL-094, COL-098.
- **Acceptance:**
  - [ ] A push to a signed-out device is dropped and counted.
  - [ ] Sign-out removes the subscription.
  - [ ] Notifications off still shows the log row.
  - [ ] The push body holds no page text.
- **Test plan:** unit tests per rule; a body-content test.
- **Sources:** none external.
- **Baseline:** [~] `sw.js` handles pushes; no rule covers a page the device can no longer open.
- **Arabic and RTL:** The push title renders in the device locale with the page title's own direction.

### COL-454 Notifications for a page in a room session

- **Parent / sub-features:** parent COL-450, children COL-454.1 to COL-454.2
- **What it does:** States what happens to page notifications while a live session is running.
- **Rules and edge cases:**
  1. While a member is in a room session on a page, page notifications for that page are suppressed for them.
  2. Suppression ends when the session ends or the member leaves.
  3. A comment posted in the session still appears in the log, without a push.
  4. A member in two sessions on the same page receives nothing for either.
  5. Room capacity and session limits do not change these rules (COL-082).
  6. A test asserts the suppression and the log entry.
- **Data:** none.
- **API and events:** session presence read by the notifier; no new event.
- **UI:** the log row marked as posted in a session.
- **Repo placement:** `packages/core/src/notifications/session-suppress.ts` (new).
- **Dependencies:** COL-450, COL-082, COL-090.
- **Acceptance:**
  - [ ] In-session page notifications are suppressed.
  - [ ] Suppression ends with the session.
  - [ ] Comments still reach the log.
  - [ ] Two sessions behave the same.
- **Test plan:** unit tests per rule; a session-end test.
- **Sources:** none external.
- **Baseline:** [ ] Session presence is not read by the notification path.
- **Arabic and RTL:** The session marker is Arabic-ready.

### COL-455 Changing notification choices for one page

- **Parent / sub-features:** parent COL-450, children COL-455.1 to COL-455.2
- **What it does:** States per-page overrides and how they interact with workspace mute.
- **Rules and edge cases:**
  1. A member can set a page to all changes, mentions only, or off.
  2. A page set to off overrides an implicit watch from commenting.
  3. A workspace mute overrides every per-page choice (COL-099).
  4. A page-level choice is kept when the page moves to another workspace only if the member is still a member of the destination (HIS-310).
  5. The default for a new page is mentions only (proposal).
  6. A test asserts the override order and the move case.
- **Data:** per-page preference rows; no new table.
- **API and events:** `POST /api/pages/:id/notify-prefs`; no new event.
- **UI:** a three-option control on the watch menu.
- **Repo placement:** `packages/core/src/notifications/page-prefs.ts` (new).
- **Dependencies:** COL-450, COL-099, HIS-310.
- **Acceptance:**
  - [ ] Three options per page.
  - [ ] Off beats an implicit watch.
  - [ ] Workspace mute beats every page choice.
  - [ ] A moved page keeps the choice only when membership holds.
- **Test plan:** unit tests per rule; an override-order test.
- **Sources:** none external; the mentions-only default is our proposal.
- **Baseline:** [ ] Notification choices exist per workspace and per event class; no per-page choice exists.
- **Arabic and RTL:** The three option labels are Arabic-ready.
