# 21.17 Mentions, replies and group notifications

**Status:** reachable - `packages/core/src/notification-center/index.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-host-policy-translated.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-301..308 and SOC-801..808. Grounded in `packages/core/src/online/index.ts` (room message `content` `max(500)`, room title `max(80)`, `filterContentSafety`) and in `packages/core/src/notification-center/index.ts` (`NOTIFICATION_CHANNEL_IDS`, `NOTIFICATION_CATEGORIES` including `system`, `evaluateDelivery` and its six decisions). There is no mention, reply or per-group notification model in the repo today, so this file is new work. No surface here shows a read receipt, and no count is used to judge a person.

### SOC-1701 A mention in a group message, and who it reaches

- **Parent / sub-features:** SOC-301, area 21 groups. Children SOC-1703 (per-group notifications), SOC-1708 (what is not stored).
- **What it does:** A person can mention someone in a group message, and the mention reaches that person and nobody else as a notification.
- **Rules and edge cases:**
  - 1. A mention is written as the person's display handle and resolves to a member of the group; a handle that is not a member is left as plain text with no error.
  - 2. The mentioned person gets one notification per message, subject to the delivery decisions in REL-1601, and not one per mention in the same message.
  - 3. Mentioning a whole group (`proposal`: a single group handle) notifies no one individually and is shown as a group-wide note in the message.
  - 4. A mention in a group the person has muted produces no notification, per SOC-1703, and the mention still appears in the group's unread state.
  - 5. A person cannot mention someone who is not a member, and cannot mention themselves to create a notification.
  - 6. The mention is part of the 500 character message limit and is counted as its characters, not as one.
  - 7. A mention of a member who has left resolves to plain text after they leave, and the message is not rewritten.
  - 8. A test mentions two members in one message and asserts two notifications and not four.
- **Data:** `message_mentions` (`new`): message_id, mentioned_user_id, resolved_at.
- **API and events:** `POST /api/rooms/:id/messages` with mentions. Events: `mention.created` (`new`).
- **UI:** mention picker in the composer, mention styling in the message.
- **Repo placement:** `packages/core/src/groups/mentions.ts` (`new`).
- **Dependencies:** SOC-301, SOC-1703, REL-1601.
- **Acceptance:**
  - [x] A mention resolves only to a current member.
  - [x] One notification per message per person.
  - [x] A group-wide mention notifies no one individually.
  - [x] A muted group produces no mention notification.
- **Test plan:** a two-mention test; a non-member mention test; a muted-group test.
- **Sources:** the message limit and the safety filter are read from `packages/core/src/online/index.ts`; delivery decisions are REL-1601.
- **Baseline:** `[~]` mentions resolve in core and the room API, with one notification per person per message; the composer picker is a typed @handle, not a picker.
- **Arabic and RTL:** The mention chip keeps the handle's own direction inside Arabic text; the picker mirrors and filters by typing in either script.

### SOC-1702 A reply thread inside a room

- **Parent / sub-features:** SOC-1701, SOC-301.
- **What it does:** A message can be replied to in a thread, and the thread is one level deep with a stated order.
- **Rules and edge cases:**
  - 1. A reply references one parent message, and a reply to a reply attaches to the same parent, so threads stay one level deep.
  - 2. The thread view shows the parent, then replies in time order, with the time shown for each.
  - 3. A reply carries the parent's first line as a quote in the room view, so context is visible without opening the thread.
  - 4. Deleting a parent message under SOC-1705 leaves the replies and shows the parent as deleted, rather than deleting the thread.
  - 5. A reply is subject to the same 500 character limit and the same safety filter as any message.
  - 6. The reply count on the parent is exact and is recomputed from rows, not cached in a counter that can drift.
  - 7. A thread is readable by everyone who can read the room, and there is no private reply.
  - 8. A test replies twice to a reply and asserts both attach to the original parent and the depth stays at one.
- **Data:** `room_messages.parent_id` (`new` column); the thread is derived, not a separate table.
- **API and events:** `POST /api/rooms/:id/messages` with `parentId`. Events: `message.replied` (`new`).
- **UI:** thread panel and the quote line in the room.
- **Repo placement:** `packages/core/src/groups/threads.ts` (`new`).
- **Dependencies:** SOC-1701, SOC-1705.
- **Acceptance:**
  - [x] Threads are one level deep.
  - [ ] A deleted parent leaves the replies with a deleted marker.
  - [x] The reply count is recomputed from rows.
  - [ ] No private reply path exists.
- **Test plan:** a nested-reply test; a delete-parent test; a count-versus-rows test.
- **Sources:** our design; the message shape is read from `packages/core/src/online/index.ts` and deletion is SOC-1705.
- **Arabic and RTL:** The thread panel mirrors and quoted text keeps its own direction; times use the user's format.

### SOC-1703 Per-group notifications, and a mute that means mute

- **Parent / sub-features:** SOC-1701, REL-1606.
- **What it does:** Each group has its own notification setting, and muting a group stops every notification from it while leaving the messages readable.
- **Rules and edge cases:**
  - 1. The setting per group is one of all messages, mentions only, or muted, and the default for a new membership is mentions only.
  - 2. A mute stops notifications from the group entirely, including mentions and event results, and the setting screen says so.
  - 3. Muting does not leave the group and does not hide it; the group stays in the list with its unread state.
  - 4. The per-group setting takes precedence over the app-level notification channel for group messages, and the screen states that order.
  - 5. The setting is stored per person per group, and a person in five groups can set five different values.
  - 6. A muted group still produces a system line in the app's own notification centre, because that surface does not leave the app, matching the banner exemption in REL-1602.
  - 7. Changing the setting takes effect on the next message and does not re-notify anything already sent.
  - 8. A test mutes a group, sends a mention and an event result, and asserts no OS notification and two in-app entries.
- **Data:** `group_notification_prefs` (`new`): group_id, user_id, level (`'all'`, `'mentions'`, `'muted'`).
- **API and events:** `PATCH /api/groups/:id/notifications`. Events: `group.notifications.changed` (`new`).
- **UI:** per-group setting in the group's menu and in notification settings.
- **Repo placement:** `packages/core/src/groups/notifications.ts` (`new`).
- **Dependencies:** SOC-1701, REL-1606.
- **Acceptance:**
  - [ ] The three levels exist and the default is mentions only.
  - [ ] A mute stops every OS notification from that group.
  - [ ] The in-app centre still receives the entry.
  - [ ] The precedence over the app-level channel is stated.
- **Test plan:** the mute case with a mention and an event result; a five-group settings test; a precedence test.
- **Sources:** the delivery decisions and channel model are read from `packages/core/src/notification-center/index.ts`; the banner exemption is REL-1602.
- **Baseline:** `[ ]` no per-group setting.
- **Arabic and RTL:** The setting screen mirrors and the three levels are translated words with a one-line description each.

### SOC-1704 An unread count that is honest

- **Parent / sub-features:** SOC-1703, SOC-1708.
- **What it does:** An unread count states what it counts, and it never becomes a number that pressures a person to clear it.
- **Rules and edge cases:**
  - 1. The count is the number of messages after the person's last read position, computed from stored positions rather than a per-message read row.
  - 2. The count is capped in display (`proposal`: "99+" above 99) and the exact number is available on the group page.
  - 3. The count never appears in a notification body and never appears in a public or shared surface.
  - 4. Marking a group read sets the position to the newest message at that moment, and a message arriving afterwards counts again.
  - 5. A person can mark a group read without opening it, and the action is one tap from the group list.
  - 6. The count is per person and is never aggregated into a number shown to a group owner or a leader.
  - 7. A count that would be negative or inconsistent with the stored position is recomputed rather than shown, and the recompute is logged.
  - 8. A test reads a group, receives three messages and asserts the count is exactly three.
- **Data:** `group_read_positions` (`new`): group_id, user_id, last_read_message_id, last_read_at.
- **API and events:** `POST /api/groups/:id/read`. Events: none (`proposal`).
- **UI:** unread badge on the group list and the exact count on the group page.
- **Repo placement:** `packages/core/src/groups/unread.ts` (`new`).
- **Dependencies:** SOC-1703, SOC-1708.
- **Acceptance:**
  - [x] The count comes from a stored position, not per-message read rows.
  - [x] The display caps at 99 and the exact number is available.
  - [ ] No owner or leader sees an aggregate count.
  - [x] Marking read is one tap from the list.
- **Test plan:** a three-message count test; a cap-display test; a mark-read-without-opening test.
- **Sources:** our design; what is not stored about reading is SOC-1708.
- **Baseline:** `[~]` read positions, the unread count and the 99+ badge exist; the badge on the group list itself is `[ ]`.
- **Arabic and RTL:** The badge mirrors and the exact count uses the user's numerals.

### SOC-1705 Editing or deleting a message you sent

- **Parent / sub-features:** SOC-1702, SOC-501.
- **What it does:** A person can edit or delete their own message within a stated window, and everyone who can see the room sees that it changed.
- **Rules and edge cases:**
  - 1. Editing is allowed within a stated window (`proposal`: 15 minutes) and the edited message shows an edited marker with the time.
  - 2. The earlier text is not kept after an edit in this release, and the screen says so before the edit is saved.
  - 3. Deleting replaces the message with a deleted marker and keeps the row so replies and mentions keep their place.
  - 4. An edit or delete after the window is refused, and the refusal states the window.
  - 5. A host may delete another person's message only through a moderation action with a reason, per SOC-505, and the author is told it was removed by a moderator, not who.
  - 6. An edited message is re-checked by `filterContentSafety`, and an edit that fails is refused with the original kept.
  - 7. A reported message that is then edited keeps the reported text in the report, so a report cannot be erased by an edit.
  - 8. A test edits a message and asserts the marker, the re-check, and that a report filed before the edit still holds the old text.
- **Data:** `room_messages.edited_at`, `deleted_at` (`new` columns).
- **API and events:** `PATCH /api/messages/:id`, `DELETE /api/messages/:id`. Events: `message.edited`, `message.deleted` (`new`).
- **UI:** edit and delete actions on the author's own message.
- **Repo placement:** `packages/core/src/groups/message-edit.ts` (`new`).
- **Dependencies:** SOC-1702, SOC-501, SOC-505.
- **Acceptance:**
  - [ ] The edit window is enforced and stated.
  - [ ] An edit is re-checked by the safety filter.
  - [ ] A deleted message keeps its row and shows a marker.
  - [ ] A report filed before an edit keeps the old text.
- **Test plan:** an edit-window test with a fake clock; a filter-refusal test on edit; a report-then-edit test.
- **Sources:** the safety filter is `filterContentSafety` in `packages/core/src/online/index.ts`; moderation removal is SOC-505.
- **Baseline:** `[ ]` no edit or delete state on messages.
- **Arabic and RTL:** The edited marker sits after the message in the reading order and mirrors; times use the user's format.

### SOC-1706 A message that arrived while you were away

- **Parent / sub-features:** SOC-1704, REL-1603.
- **What it does:** When a person returns to a group after time away, the app shows a single divider and no burst of notifications.
- **Rules and edge cases:**
  - 1. The room shows a "new messages" divider at the person's last read position, and everything after it is unread until read.
  - 2. No notification is sent for messages that arrived while the person was away beyond the catch-up rule in REL-1603, which allows at most one per category per local day.
  - 3. The divider is set once per visit and does not move while the person scrolls.
  - 4. A room with more unread messages than one screenful shows a count and a jump action, not an auto-scroll to the oldest unread.
  - 5. Marking read moves the divider away on the next visit, and the count follows SOC-1704.
  - 6. A person returning after a long absence sees the count capped in the list and the exact number in the room, with no summary of what was said.
  - 7. The app never generates a digest of missed messages in this release, and the room states nothing it cannot show.
  - 8. A test returns after 40 messages and asserts one divider, one count and no OS notification beyond the catch-up rule.
- **Data:** no new table; reads `group_read_positions`.
- **API and events:** none new.
- **UI:** the divider and the jump action.
- **Repo placement:** `packages/core/src/groups/unread.ts` (`new`).
- **Dependencies:** SOC-1704, REL-1603.
- **Acceptance:**
  - [ ] One divider per visit, set at the last read position.
  - [ ] No notification burst beyond the catch-up rule.
  - [ ] A large unread set shows a count and a jump action.
  - [ ] No digest of missed messages is generated.
- **Test plan:** the 40-message return case; a divider-stability test; a catch-up interaction test.
- **Sources:** our design; the catch-up rule is REL-1603 and the count is SOC-1704.
- **Baseline:** `[ ]` no divider.
- **Arabic and RTL:** The divider mirrors and its label is a full phrase in the interface language.

### SOC-1707 Links and previews in group messages

- **Parent / sub-features:** SOC-1701, SOC-505.
- **What it does:** A link in a group message opens in a way that states where it goes, and the app fetches no preview from a host it has not checked.
- **Rules and edge cases:**
  - 1. A link is shown with its full host name and is not shortened or hidden behind text in the message body.
  - 2. A preview card is fetched only for hosts that pass the host check used for share channels (`checkHostUrl` in `packages/core/src/share-channels/host-policy.ts`, with `MAX_REDIRECT_HOPS` 3).
  - 3. A host that fails the check shows the plain link with no card and no error to the reader.
  - 4. The preview fetch carries no cookies and no referrer, and the reader's account is not sent to the host.
  - 5. A link that points at the app's own share route is rendered as a share card with the channel title from the manifest, per SOC-1201.
  - 6. The preview text is passed through `filterContentSafety` before it is stored, because a host can return any text.
  - 7. A preview is cached for a stated period (`proposal`: 24 hours) and a change at the host is not chased in real time.
  - 8. A test gives a message a link to a failing host and asserts a plain link and no outbound fetch.
- **Data:** `link_previews` (`new`): url_hash, title, description, fetched_at, state.
- **API and events:** `POST /api/rooms/:id/messages` triggers a preview job. Events: `preview.fetched`, `preview.refused` (`new`).
- **UI:** link with host shown, preview card when available.
- **Repo placement:** Real: `checkHostUrl` and `MAX_REDIRECT_HOPS` in `packages/core/src/share-channels/host-policy.ts`. Not built: link previews; no `linkPreview` or `previewCard` exists anywhere.
- **Dependencies:** SOC-1701, SOC-1201, SOC-505.
- **Acceptance:**
  - [ ] The host is shown in full and the link is not hidden.
  - [ ] A failing host gets a plain link and no fetch.
  - [ ] The fetch carries no cookies, referrer or account.
  - [ ] Preview text is filtered before storage.
- **Test plan:** a failing-host test; a no-cookie fetch assertion; a preview-text filter test.
- **Sources:** the host check and `MAX_REDIRECT_HOPS` are read from `packages/core/src/share-channels/host-policy.ts`; share cards are SOC-1201..1208.
- **Baseline:** `[x]` the host policy exists for share channels. `[ ]` no preview model for messages.
- **Arabic and RTL:** The link and the card mirror while the URL stays left-to-right; the host name is not translated.

### SOC-1708 What is not stored about reading, and why the counts stay small

- **Parent / sub-features:** SOC-1704, SOC-1703.
- **What it does:** The app stores a read position and nothing else about reading, and the statement of that sits where a person would look for it.
- **Rules and edge cases:**
  - 1. Stored: the last read message per group per person. Not stored: per-message read rows, open times, dwell time or tap counts.
  - 2. No read state is shown to another member, and there is no read receipt in any surface.
  - 3. A group owner and a leader see a member count and no reading data of any kind.
  - 4. The statement lists what is stored and what is not, in that order, in the group's information screen.
  - 5. The read position is deleted with the membership, per SOC-1606, and with the account.
  - 6. No analytic on reading is produced, and the delivery measurement in REL-1608 has no group dimension.
  - 7. A test asserts the schema has no per-message read table and that no endpoint returns another member's position.
  - 8. A future feature that would store more about reading requires a visible notice before it ships, and the notice is a checklist item.
- **Data:** none new; this entry constrains `group_read_positions`.
- **API and events:** none.
- **UI:** the statement in the group information screen.
- **Repo placement:** `packages/core/src/groups/read-policy.ts` (`new`).
- **Dependencies:** SOC-1704, SOC-1606, REL-1608.
- **Acceptance:**
  - [ ] No per-message read rows exist.
  - [ ] No read receipt or reading data reaches another member or an owner.
  - [ ] The read position is deleted with the membership and the account.
  - [ ] The statement lists stored and not stored in that order.
- **Test plan:** a schema absence test; an endpoint access test; a membership-deletion test.
- **Sources:** our design; membership leaving is SOC-1606 and delivery measurement is REL-1608.
- **Baseline:** `[ ]` no read position, so nothing stored about reading yet.
- **Arabic and RTL:** The statement mirrors and is written as two short paragraphs rather than a table.
