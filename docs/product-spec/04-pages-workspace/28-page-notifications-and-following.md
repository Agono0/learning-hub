# 04.28 Page notifications and following

**Status:** reachable - `packages/core/src/tasks/mentions.ts` exists and the import graph reaches it; `packages/core/tests/tasks-mentions.test.ts` imports it; not driven in a browser.

How a person is told about a page: following, what triggers a notice, batching, quiet hours and the inbox. Delivery channels are lane 13 and lane 09; this file owns page level rules.

Research: `../research/notion-inventory-04-sharing.md` (updates and notifications), `../research/appflowy-inventory-07-collaboration-sharing.md` (notification inbox), `../research/capacities-inventory-04-ai.md` (digest ideas, behavior only). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No page follow state or notification inbox exists in the repo. Mentions in tasks (`packages/core/src/tasks/mentions.ts`) are a separate config for tasks.

### PGS-390 [ ] Follow and unfollow a page

- **Parent / sub-features:** parent PGS-390. Children .1 auto follow, .2 manual, .3 scope.
- **What it does:** A person follows a page to be told about changes, and the app follows for them in set cases.
- **Rules and edge cases:**
  1. A person auto follows a page they create, comment on, are mentioned in or are assigned in.
  2. A manual follow and unfollow are in the page menu and the follow state shows as a bell glyph.
  3. Following a page does not follow its children unless Include sub pages is chosen.
  4. Unfollow is remembered, so auto follow does not turn it back on.
  5. A person who loses access is unfollowed and not told.
  6. The follow list in settings shows all followed pages with an unfollow action and a count.
  7. A limit of 1000 followed pages applies; at the limit auto follow stops and says so once.
  8. Follow state is per person and never visible to others.
- **Data:** `page_follows(user_id, page_id, include_children, source, muted_at)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/pages/[id]/follow`; emits `page.followed`.
- **UI:** a bell button, a follow list.
- **Repo placement:** `apps/web/src/components/notifications/FollowButton.tsx` (new).
- **Dependencies:** PGS-390.
- **Acceptance:**
  - [ ] Unfollow sticks over auto follow.
  - [ ] The limit is 1000.
  - [ ] Access loss unfollows.
- **Test plan:** auto follow test; sticky unfollow test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Bell glyph and menu mirror.

### PGS-391 [ ] Notification triggers on pages

- **Parent / sub-features:** parent PGS-390. Children .1 kinds, .2 thresholds, .3 self.
- **What it does:** A fixed list says which page events create a notice.
- **Rules and edge cases:**
  1. Kinds are mention, reply, assignment, share, edit on a followed page, publish and access request.
  2. Edits notify at most once per 30 minutes per person per page, with a summary of the count of changes.
  3. A person is never notified of their own action.
  4. A mention and a reply always notify unless the page is muted.
  5. A share notice goes to the person who gained access only.
  6. An access request notice goes to managers only.
  7. An edit by a bot notifies only if the person follows with bots on.
  8. Each kind can be turned off in settings.
- **Data:** `notifications(id, user_id, kind, page_id, payload_json, read_at, created_at)`. New migration, number assigned at implementation.
- **API and events:** server side; emits `notification.created`.
- **UI:** a settings table of kinds.
- **Repo placement:** `packages/core/src/notifications/rules.ts` (new).
- **Dependencies:** PGS-390.
- **Acceptance:**
  - [ ] No self notices.
  - [ ] Edits throttle to 30 minutes.
  - [ ] Each kind can be turned off.
- **Test plan:** rule table test; throttle test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Notice text uses translated templates with positional variables.

### PGS-392 [ ] Notification inbox

- **Parent / sub-features:** parent PGS-390. Children .1 list, .2 read state, .3 actions.
- **What it does:** An inbox lists notices with read and archive states.
- **Rules and edge cases:**
  1. The inbox has Unread, All and Archived tabs with counts.
  2. A notice opens its page at the relevant block or thread.
  3. Mark read happens on open and by an explicit action, and mark all read asks for confirmation with the count.
  4. Archive removes from Unread and All and is reversible from Archived.
  5. Notices are kept 90 days.
  6. The unread count in the sidebar caps at 99+.
  7. Notices group by page with the newest first inside a group.
  8. The inbox is a list with arrow key navigation and an action row on focus.
- **Data:** uses `notifications.read_at`, `archived_at`.
- **API and events:** `GET /api/notifications?tab=`; emits `notification.read`.
- **UI:** an inbox panel.
- **Repo placement:** `apps/web/src/components/notifications/Inbox.tsx` (new).
- **Dependencies:** PGS-390, PGS-391.
- **Acceptance:**
  - [ ] Open marks read.
  - [ ] Mark all read asks.
  - [ ] Retention is 90 days.
- **Test plan:** tab count test; retention test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The list mirrors; counts use the digit setting.

### PGS-393 [ ] Quiet hours and batching

- **Parent / sub-features:** parent PGS-390. Children .1 hours, .2 digest, .3 override.
- **What it does:** Notices can wait during quiet hours and arrive as one digest.
- **Rules and edge cases:**
  1. Quiet hours are a start and end time in the person's timezone, and default to off.
  2. During quiet hours notices are stored and not pushed.
  3. A digest is sent at the end of quiet hours with a count per page.
  4. A direct mention can override quiet hours only if the person turns that on.
  5. A digest never exceeds 20 pages and ends with a link to the inbox.
  6. Timezone changes while traveling are applied from the device timezone, with a setting to pin one timezone.
  7. Digest content never includes private block text.
  8. Batching intervals are 5, 30 or 60 minutes.
- **Data:** `notification_settings(user_id, quiet_start, quiet_end, batch_minutes, mention_override)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/settings/notifications`; emits `notification.settings.changed`.
- **UI:** a settings form.
- **Repo placement:** `apps/web/src/components/settings/NotificationSettings.tsx` (new).
- **Dependencies:** PGS-390 to PGS-392.
- **Acceptance:**
  - [ ] Mention override is off by default.
  - [ ] Digest caps at 20.
  - [ ] Timezone pin works.
- **Test plan:** quiet hours test with a fake clock.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Times use the digit setting and 12 or 24 hour choice from the locale.

### PGS-394 [ ] Mute and snooze a page

- **Parent / sub-features:** parent PGS-390. Children .1 mute, .2 snooze, .3 resume.
- **What it does:** A page can be muted or snoozed for a while.
- **Rules and edge cases:**
  1. Mute stops all notices from the page except direct mentions.
  2. Snooze stops them for 1 hour, until tomorrow 09:00, or until next week at the same time.
  3. A snoozed page resumes on its own and shows one notice when it does, if anything changed.
  4. The bell glyph shows a muted or snoozed state.
  5. A person can mute a whole space from its menu.
  6. Mute does not hide the page from the inbox history.
  7. Snooze times are in the person's timezone.
  8. A page with an open access request cannot be muted by the managers who must decide it, and says why.
- **Data:** uses `page_follows.muted_at`, `snoozed_until`.
- **API and events:** `PUT /api/pages/[id]/mute`; emits `page.muted`.
- **UI:** a mute menu.
- **Repo placement:** `apps/web/src/components/notifications/MuteMenu.tsx` (new).
- **Dependencies:** PGS-390.
- **Acceptance:**
  - [ ] Mentions still notify when muted.
  - [ ] Snooze resumes by itself.
  - [ ] Managers cannot mute pending requests.
- **Test plan:** snooze expiry test; manager test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Menu labels are translated.

### PGS-395 [ ] Reminders on a page

- **Parent / sub-features:** parent PGS-390. Children .1 set, .2 fire, .3 done.
- **What it does:** A person can set a reminder on a page or block that notifies them later.
- **Rules and edge cases:**
  1. A reminder has a date and time, an optional note up to 200 characters, and targets a page or a block.
  2. It fires once at the set time in the person's timezone, and a missed time while offline fires at next start.
  3. Done and snooze choices are on the notice, with snooze for 10 minutes, 1 hour or tomorrow.
  4. A reminder on a block that is deleted still fires and says the block is gone.
  5. A person can have 200 open reminders.
  6. Reminders are private and never shown on the page to others.
  7. Recurring reminders are out of scope here and live in lane 19.
  8. A list of reminders sorts by time and shows overdue ones first.
- **Data:** `reminders(id, user_id, page_id, block_id, at, note, state)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/reminders`; emits `reminder.fired`.
- **UI:** a reminder dialog and list.
- **Repo placement:** `apps/web/src/components/notifications/Reminder.tsx` (new).
- **Dependencies:** PGS-390, PGS-391.
- **Acceptance:**
  - [ ] Missed reminders fire at start.
  - [ ] Deleted blocks still fire.
  - [ ] Limit is 200.
- **Test plan:** fire test with a fake clock; missed test.
- **Sources:** `../research/notion-inventory-04-sharing.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Date input uses the user calendar and digit setting.
