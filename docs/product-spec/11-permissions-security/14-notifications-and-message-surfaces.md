# 11.14 Notifications and message surfaces

A notification is a copy of content that travels further than the page did. These entries set who can send one, what it may contain, and what happens when access changes.

### PRM-180 A notification carries a pointer, not content

- **Parent / sub-features:** children PRM-181 (lock screen), PRM-182 (email), PRM-183 (revoked access)
- **What it does:** In-app and push notifications name the workspace and the actor and say what kind of event happened, without the item title or body unless the recipient can already open it.
- **Rules and edge cases:**
  - 1. A push payload contains: workspace name, actor display name, event kind, and an opaque id that resolves on open.
  - 2. The item title is included only when the recipient currently has read access to that item, checked at send time.
  - 3. A comment body is never included in a push payload, because a payload passes through the platform push service.
  - 4. The in-app list may show the title, since it is rendered after an authenticated read.
  - 5. A notification about an item the recipient cannot open says only that there is an update in a workspace they belong to.
  - 6. The payload shape is one schema with an `includes_title` boolean, so a client never has to guess what it has.
- **Data:** `notifications` (new): `id`, `person_id`, `workspace_id`, `kind`, `item_id`, `actor_id`, `includes_title`, `created_at`, `read_at`.
- **API and events:** `GET /api/notifications`; the push sender builds the payload from the same row.
- **UI:** The in-app list with titles; the push with a generic line when access is missing.
- **Repo placement:** `packages/core/src/notifications/payload.ts` (new), `apps/web/src/app/(app)/notifications/`.
- **Dependencies:** PRM-063, PRM-038, PRM-034.
- **Acceptance:**
  - [ ] The payload has the five fields and no body.
  - [ ] Titles are access-checked at send time.
  - [ ] Missing access produces a generic line.
  - [ ] One schema with the boolean.
- **Test plan:** unit test on payload building for both access states, manual script (receive a push for an item then lose access).
- **Sources:** our design.
- **Baseline:** `[ ]` notifications include the title unconditionally today.
- **Arabic and RTL:** The generic line is Arabic and short enough for a collapsed push banner.

### PRM-181 Lock screen previews

- **Parent / sub-features:** children PRM-181.1 (default), PRM-181.2 (scope), PRM-181.3 (change)
- **What it does:** Push notifications hide their content on a locked device by default, and the setting that shows content is per device.
- **Rules and edge cases:**
  - 1. The default is hidden content: the push shows the app name and "New activity" and nothing else.
  - 2. The setting to show content is per device and per install, and is offered during setup (ENC-105 area) with one line.
  - 3. Turning content on does not change what the payload contains (PRM-180); it changes only what the device displays.
  - 4. A workspace can require hidden previews for its members, and the requirement overrides the device setting, with the reason shown.
  - 5. A person who sets hidden previews on one device keeps their choice on the others until changed there.
  - 6. The setting is stored locally and is not synced, so a lost device does not inherit a permissive choice.
- **Data:** local device setting only.
- **API and events:** none.
- **UI:** A toggle in device notification settings with the workspace requirement shown when it applies.
- **Repo placement:** mobile notification handler (existing), `apps/web/src/app/(settings)/notifications/`.
- **Dependencies:** PRM-180, PRM-112, PRM-063.
- **Acceptance:**
  - [ ] Hidden is the default.
  - [ ] The setting is per device and local.
  - [ ] A workspace requirement overrides it and is explained.
  - [ ] The setting is not synced.
- **Test plan:** manual script on two devices, integration test on the workspace requirement.
- **Sources:** our design.
- **Baseline:** `[ ]` previews show content by default.
- **Arabic and RTL:** The hidden preview line is one Arabic word plus the app name, and the app name stays in its own script.

### PRM-182 Email notifications

- **Parent / sub-features:** children PRM-182.1 (content), PRM-182.2 (opt-in), PRM-182.3 (links)
- **What it does:** Email notifications are opt-in, carry no item content, and their links resolve only for the signed-in recipient.
- **Rules and edge cases:**
  - 1. Email is off by default for mentions and comments; the person turns it on per kind.
  - 2. An email names the workspace, the actor and the event kind, and links to the item.
  - 3. The link is a plain URL with no token that grants access; opening it requires a signed-in session with access.
  - 4. An email never contains a comment body, an attachment or a title the recipient cannot see.
  - 5. Every email has a one-click unsubscribe that applies to that kind only and does not affect other kinds.
  - 6. A person who unsubscribes from all email kinds still receives account security emails, which are separate and are listed on the settings page as such.
- **Data:** `notification_prefs` (new): `person_id`, `kind`, `channel`, `enabled`.
- **API and events:** `PATCH /api/notifications/prefs`; the unsubscribe link carries a signed token scoped to one kind.
- **UI:** A matrix of kinds by channel on the settings page.
- **Repo placement:** `apps/web/src/app/(settings)/notifications/`, `packages/core/src/notifications/email.ts` (new).
- **Dependencies:** PRM-180, PRM-012, PRM-057.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] No content in the email.
  - [ ] Links grant nothing.
  - [ ] Unsubscribe is per kind.
  - [ ] Security emails are separate and listed.
- **Test plan:** integration test on the unsubscribe token scope, manual script (open a link while signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no notification preferences table.
- **Arabic and RTL:** Emails are sent in Arabic by default for an Arabic interface, with the workspace and actor names as authored.

### PRM-183 Notification when access is revoked

- **Parent / sub-features:** children PRM-183.1 (which events), PRM-183.2 (content), PRM-183.3 (timing)
- **What it does:** Losing access to something produces one notification that says access ended, without saying what the item contained.
- **Rules and edge cases:**
  - 1. Events that notify: grant revoked, role lowered, removed from a workspace, workspace deleted, guest removed.
  - 2. The notification names the workspace and the item title only when the person had access and the title is not itself restricted by policy.
  - 3. It never includes the reason another person gave, because that reason may be about the recipient and is not the sender's to publish.
  - 4. It is sent once per event, and a bulk removal sends one summary with a count rather than one per item.
  - 5. The notification is delivered after the access change commits, so it can never arrive while access is still live.
  - 6. The in-app list keeps the notification for 30 days, and the record of the access change lives in the audit log.
- **Data:** `notifications`, `audit_events` (existing).
- **API and events:** emitted by the membership and grant handlers.
- **UI:** The in-app list entry.
- **Repo placement:** `packages/core/src/notifications/access.ts` (new), `apps/web/src/app/(app)/notifications/`.
- **Dependencies:** PRM-180, PRM-104, PRM-017, PRM-042.
- **Acceptance:**
  - [ ] Five events notify.
  - [ ] Titles only when allowed.
  - [ ] No reasons from another person.
  - [ ] Bulk removal sends a summary.
  - [ ] Delivery follows the commit.
- **Test plan:** integration test for the bulk case, manual script (revoke a grant and read the notification).
- **Sources:** our design.
- **Baseline:** `[ ]` revocation sends nothing.
- **Arabic and RTL:** The summary uses a count with the Arabic plural form for the number.

### PRM-184 Who may mention whom

- **Parent / sub-features:** children PRM-184.1 (scope), PRM-184.2 (outsider), PRM-184.3 (rate)
- **What it does:** A mention can only notify someone who can already open the page, and a mention of anyone else stays as plain text with no notification.
- **Rules and edge cases:**
  - 1. The mention picker lists people with access to the current page, including guests granted it.
  - 2. Typing an address of someone without access creates plain text, and the editor shows one line explaining why no notification was sent.
  - 3. A mention never grants access, and the page's share dialog is the only path that does.
  - 4. Mentions are rate limited per person per hour (PRM-161) so a mention cannot be used to flood someone.
  - 5. A mention of a deactivated person creates plain text and no notification.
  - 6. A mention inside a comment on a page the person cannot open is stripped to plain text at save time, so an edited share cannot revive it.
- **Data:** no new table; mention resolution reads `grants`.
- **API and events:** the mention resolver returns `{person_id, notifies: boolean}` per mention.
- **UI:** The picker and the one-line explanation.
- **Repo placement:** `apps/web/src/components/editor/mentions/`, `packages/core/src/notifications/mentions.ts` (new).
- **Dependencies:** PRM-180, PRM-151, PRM-108.
- **Acceptance:**
  - [ ] Only people with access are listed.
  - [ ] Outsiders become plain text with an explanation.
  - [ ] Mentions never grant.
  - [ ] Rate limited.
  - [ ] Deactivated people are not notified.
  - [ ] Saving strips non-notifying mentions.
- **Test plan:** unit tests on the resolver, manual script (mention an outsider and check their inbox).
- **Sources:** our design.
- **Baseline:** `[ ]` mentions notify any address typed.
- **Arabic and RTL:** The explanation is one Arabic sentence and appears under the editor line, not as a toast.

### PRM-185 Notification records and retention

- **Parent / sub-features:** children PRM-185.1 (what is kept), PRM-185.2 (deletion), PRM-185.3 (export)
- **What it does:** The notification list is a convenience record with a short life, and it is not treated as a log of record.
- **Rules and edge cases:**
  - 1. Records are kept 30 days in the app and then deleted by a daily job, regardless of read state.
  - 2. A person can clear their own list at any time, which deletes the rows.
  - 3. Clearing the list does not delete audit events, which are the record of what happened (PRM-040).
  - 4. Notification records are included in a personal data export as ids, kinds and times, without any content the person could no longer access.
  - 5. Deleting the account deletes the rows with the account, since they belong to the person and not to the workspace.
  - 6. A workspace owner cannot read another person's notification list, only the audit events about that person.
- **Data:** `notifications`.
- **API and events:** `DELETE /api/notifications`; the daily job deletes by `created_at`.
- **UI:** A clear-all action with a confirm.
- **Repo placement:** `apps/web/src/app/(app)/notifications/`, `packages/core/src/notifications/retention.ts` (new).
- **Dependencies:** PRM-183, PRM-040, PRM-055.
- **Acceptance:**
  - [ ] 30 day retention regardless of read state.
  - [ ] A person can clear their list.
  - [ ] Clearing leaves audit events.
  - [ ] Exports contain ids and times only.
  - [ ] Owners cannot read another person's list.
- **Test plan:** integration test on the retention job, manual script (clear and check the audit log is intact).
- **Sources:** our design.
- **Baseline:** `[ ]` no retention job.
- **Arabic and RTL:** The clear-all confirm is one Arabic sentence with a destructive action label.

### PRM-186 A notification never crosses workspaces

- **Parent / sub-features:** children PRM-186.1 (scoping), PRM-186.2 (actor), PRM-186.3 (switch)
- **What it does:** A notification belongs to one workspace, and its payload cannot name an item or a person from another workspace.
- **Rules and edge cases:**
  - 1. Every notification row carries one workspace id, and a null workspace is allowed only for account-level security events.
  - 2. The actor's display name is resolved inside that workspace, so a person's name in another workspace does not leak here.
  - 3. Opening a notification switches the active workspace to its own before the item loads.
  - 4. A person who left the workspace keeps the old notifications but opening one shows the generic line, since access is gone.
  - 5. A digest email groups by workspace with a separate heading each, and never mixes items across headings.
  - 6. The rule is tested by asserting that the payload builder refuses a mixed input.
- **Data:** `notifications.workspace_id`.
- **API and events:** the payload builder takes exactly one workspace id.
- **UI:** Workspace headings in the in-app list and in digests.
- **Repo placement:** `packages/core/src/notifications/payload.ts`, `apps/web/src/app/(app)/notifications/`.
- **Dependencies:** PRM-180, PRM-155, PRM-182.
- **Acceptance:**
  - [ ] One workspace per row, null only for account events.
  - [ ] Actor names resolve per workspace.
  - [ ] Opening switches workspace first.
  - [ ] Left workspaces show the generic line.
  - [ ] Digests group by workspace.
- **Test plan:** unit test on the builder refusing mixed input, manual script (open a notification after leaving).
- **Sources:** our design.
- **Baseline:** `[ ]` notifications have no workspace column.
- **Arabic and RTL:** The digest heading is the workspace name as authored, with Arabic labels above it.

### PRM-187 A person can turn notifications off

- **Parent / sub-features:** children PRM-187.1 (kinds), PRM-187.2 (forced), PRM-187.3 (safety)
- **What it does:** Every non-security notification kind can be turned off by the person, and a workspace cannot force a kind on except for the two safety kinds listed here.
- **Rules and edge cases:**
  - 1. Turn-off is per kind and per channel, and the default for a new kind is on for in-app and off for email.
  - 2. A workspace can force in-app notifications for access changes and for policy changes, because those are the two kinds a person needs to see to understand their own situation.
  - 3. A forced kind cannot be turned off, and the settings row shows who forced it and why in one line.
  - 4. Security emails (sign-in, password change, deletion) cannot be turned off and are not in the same matrix.
  - 5. Turning off in-app for a kind still records the event in the audit log where the event is auditable.
  - 6. The preference table is read at send time, not cached, so a change takes effect on the next notification.
- **Data:** `notification_prefs`.
- **API and events:** `PATCH /api/notifications/prefs` refuses a disabled forced kind with a typed error.
- **UI:** The matrix with locked rows for forced kinds.
- **Repo placement:** `apps/web/src/app/(settings)/notifications/`, `packages/core/src/notifications/prefs.ts` (new).
- **Dependencies:** PRM-182, PRM-121, PRM-120.
- **Acceptance:**
  - [ ] Every non-security kind can be turned off.
  - [ ] Only two kinds can be forced.
  - [ ] Forced rows say who and why.
  - [ ] Security emails are separate.
  - [ ] Preferences are read at send time.
- **Test plan:** integration test on a forced kind, manual script (turn off a kind and confirm no notification arrives).
- **Sources:** our design.
- **Baseline:** `[ ]` no preferences.
- **Arabic and RTL:** The locked-row line is Arabic and names the workspace, which may be in Latin script.

### PRM-188 Digest timing and quiet hours

- **Parent / sub-features:** children PRM-188.1 (window), PRM-188.2 (quiet hours), PRM-188.3 (timezone)
- **What it does:** Email digests go out at a time the person chose in their own timezone, and quiet hours suppress push delivery except for the two forced kinds.
- **Rules and edge cases:**
  - 1. The default digest time is 08:00 local, and the person can pick any hour.
  - 2. Quiet hours default to 22:00 to 07:00 local and can be changed or turned off.
  - 3. During quiet hours a push is held and delivered at the end of the window, unless it is an access change or a policy change, which are delivered immediately.
  - 4. The timezone comes from the device on each change and is stored with the preference; a device that reports no timezone falls back to the last stored value.
  - 5. A held push whose item was deleted before delivery is dropped rather than delivered.
  - 6. Quiet hours apply to push only; in-app notifications always appear.
- **Data:** `notification_prefs` gains `digest_hour`, `quiet_start`, `quiet_end`, `timezone`.
- **API and events:** a scheduler reads the preferences each hour.
- **UI:** Time pickers with the current timezone shown.
- **Repo placement:** `packages/core/src/notifications/schedule.ts` (new), `apps/web/src/app/(settings)/notifications/`.
- **Dependencies:** PRM-182, PRM-187, PRM-180.
- **Acceptance:**
  - [ ] Digest default 08:00 local.
  - [ ] Quiet hours 22:00 to 07:00 by default.
  - [ ] Two kinds bypass quiet hours.
  - [ ] Timezone is stored and has a fallback.
  - [ ] Deleted items drop their held push.
- **Test plan:** unit tests on the window math across a daylight saving change, manual script (set quiet hours and trigger a push).
- **Sources:** our design.
- **Baseline:** `[ ]` no scheduling.
- **Arabic and RTL:** Times are shown in the app's digit style with the day period word in Arabic.

### PRM-189 Notification delivery failures are visible

- **Parent / sub-features:** children PRM-189.1 (signals), PRM-189.2 (retry), PRM-189.3 (user view)
- **What it does:** A push endpoint that stops accepting deliveries is reported to the person, who can then fix or remove the device, rather than silently receiving nothing.
- **Rules and edge cases:**
  - 1. A push endpoint that returns a permanent failure is removed from the device list and the person gets an in-app line saying that device stopped receiving notifications.
  - 2. A transient failure is retried up to three times over 10 minutes and then counted, not removed.
  - 3. The device list shows the last successful delivery time per device.
  - 4. A person with no working device sees a settings hint that notifications will only appear in the app.
  - 5. Email bounces are recorded and shown on the settings page, and three consecutive bounces stop email for that address with a line explaining how to fix it.
  - 6. Delivery failures never change the notification row's read state.
- **Data:** `push_endpoints` (per PRM-063), `notification_delivery` (new): `notification_id`, `channel`, `outcome`, `attempts`.
- **API and events:** the delivery worker writes outcomes; `GET /api/notifications/delivery` returns the person's own devices.
- **UI:** The device list with last delivery times and the settings hint.
- **Repo placement:** `packages/core/src/notifications/delivery.ts` (new), `apps/web/src/app/(settings)/devices/`.
- **Dependencies:** PRM-063, PRM-180, PRM-182.
- **Acceptance:**
  - [ ] Permanent failures remove the endpoint with a notice.
  - [ ] Transient failures retry three times over 10 minutes.
  - [ ] Last delivery time per device is shown.
  - [ ] Three email bounces stop email with a fix line.
  - [ ] Read state is untouched.
- **Test plan:** integration test with a failing endpoint fixture, manual script (read the device list after a failure).
- **Sources:** our design.
- **Baseline:** `[ ]` no delivery tracking.
- **Arabic and RTL:** The device list shows the device name as reported, which is often Latin, inside an Arabic row.
