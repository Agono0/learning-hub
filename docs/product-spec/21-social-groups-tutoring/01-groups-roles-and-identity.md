# 21.1 Groups, roles and identity

**Status:** reachable - `apps/web/app/leagues/page.tsx` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. This is a new folder. ID prefix: `SOC`, chosen here because LANES.md names no prefix for area 21; sub-ranges are 1xx groups and identity, 2xx leagues and competition, 3xx rooms and accountability, 4xx tutoring and peer help, 5xx moderation and safety, 6xx profiles and privacy. Every export and constant named below was read in the tree. Research references are idea-level only, no code copied.

### SOC-101 The group as the base social unit

- **Parent / sub-features:** area 21 groups. Children SOC-102 (guild identity), SOC-103 (invites), SOC-105 (roles).
- **What it does:** A group is a small set of people studying together, with a name, an optional topic, a roster with roles and a shared space for chat and shared decks. A guild is a group that also pools study XP and levels up. One model carries both, so a study group can become a guild without a migration of its people.
- **Rules and edge cases:**
  - 1. A group has an id, a name of 2 to 30 characters, a tag of 2 to 6 characters and an optional description of up to 200 characters, matching the guild shape already in `packages/core/src/guilds/index.ts`.
  - 2. The tag is unique among groups and is compared after upper-casing and stripping spaces, so `study` and `STUDY` cannot both exist.
  - 3. Membership has exactly one role per person: leader, officer or member (`guildRoleSchema`).
  - 4. A group always has at least one leader. Removing the last leader is refused with an offer to transfer first.
  - 5. Capacity is a soft limit set by the leader (`proposal`, default 30, maximum 200). Joining at capacity is refused with the number, not queued silently.
  - 6. A group with one member is valid and shows an invite action instead of an empty roster.
  - 7. Deleting a group keeps shared items that were copied out of it, and deletes shared items that only existed inside it, after listing both counts.
  - 8. A person may be in up to 20 groups (`proposal`), and the join action refuses the 21st with the limit named.
- **Data:** `groups` (`new`): id, name, tag, description, avatarEmoji, capacity, visibility, createdAt, archivedAt. `group_members` (`new`): groupId, userId, role, joinedAt. Migration 040 or later in `packages/db/src/migrations/`.
- **API and events:** `POST /api/groups`, `GET /api/groups/:id`, `DELETE /api/groups/:id`. Events: group.created, group.deleted, member.joined.
- **UI:** group page with roster, shared space and settings tab, and a groups list beside the existing leagues page `apps/web/app/leagues/page.tsx` (exists).
- **Repo placement:** `packages/core/src/groups/model.ts` (`new`), repo `packages/db/src/repos/groups.ts` (`new`), handlers under `apps/web/src/server/handlers/groups` (`new`).
- **Dependencies:** area 11 permissions for the role matrix, SOC-105.
- **Acceptance:**
  - [ ] Two groups cannot share a tag under case and space folding.
  - [ ] Removing the only leader is refused and offers transfer.
  - [ ] Joining at capacity is refused with the capacity number.
  - [ ] Deleting a group reports both shared-item counts before the delete.
- **Test plan:** db tests for the tag unique index and the role constraint; handler tests for capacity and last-leader; UI test for the one-member state.
- **Sources:** our design; the guild shape, roles and name lengths are verified in `packages/core/src/guilds/index.ts`. Community grouping is compared with `../23-brainstorm-original-ideas/original-idea-11-rooms-social.md` (our own idea file, not a vendor source).
- **Baseline:** `[~]` guild shape and role enum exist in `packages/core/src/guilds/index.ts`; there is no group table, roster or membership storage.
- **Arabic and RTL:** Names and tags render with `dir=auto`. The tag is displayed in a monospace chip that stays LTR even inside Arabic layout, because tags are matched as literal text.

### SOC-102 Guild identity, pooled XP and level milestones

- **Parent / sub-features:** SOC-101. Children SOC-106 (transfer).
- **What it does:** A guild pools the study XP of its members into one total, and that total sets the guild level and its small XP bonus. The level title and the next milestone are visible on the guild page, and nothing about the level changes a member's own progress records.
- **Rules and edge cases:**
  - 1. Guild XP is the sum of member XP earned while in the guild. XP earned before joining is not imported, so joining a strong guild cannot inflate its level.
  - 2. Levels come from the existing milestone table: 0, 1000, 3500, 8000, 16000 and 30000 XP for levels 1 to 6, with titles Novice Clan through Grand Order and bonuses of 0, 2, 5, 8, 12 and 15 percent.
  - 3. A member who leaves takes their future XP with them. The guild total drops by the XP that member contributed, and the level recomputes.
  - 4. The bonus applies to XP awarded for study activity, never to grades, scores or review scheduling.
  - 5. The guild page shows current XP, the next threshold and the exact XP needed, with no rounding that hides the gap.
  - 6. A guild at the top level shows no next threshold and states that the ceiling is reached.
  - 7. Level changes are recorded with a timestamp so a member who was away can see when it happened.
  - 8. Guild XP is never spent. It is a total, not a balance, so no purchase or boost can be bought with it.
- **Data:** `groups.totalXp`, `groups.level`, and `guild_xp_events` (`new`): id, groupId, userId, xp, reason, at. Migration 040 or later.
- **API and events:** `GET /api/groups/:id/xp`, `POST /api/groups/:id/xp` (internal, from the XP award path). Events: guild.level-up, guild.xp-changed.
- **UI:** guild header with level title, XP bar and next milestone, plus a level-up notice on the group page.
- **Repo placement:** `packages/core/src/guilds/index.ts` (`calculateGuildLevel`, `GUILD_LEVEL_MILESTONES`, exist), `packages/core/src/xp.ts` (exists: `xpForLevel`, `levelFromXp`, `XP_REWARDS`), handler under `apps/web/src/server/handlers/groups` (`new`).
- **Dependencies:** SOC-101, area 8 XP.
- **Acceptance:**
  - [ ] Joining a guild with 9000 personal XP does not change the guild total.
  - [ ] A member leaving lowers the total by exactly the XP they contributed.
  - [ ] A guild at 30000 XP shows level 6 and no next threshold.
  - [ ] The bonus never changes a card's due date or a course score.
- **Test plan:** unit tests over the milestone boundaries and a leave fixture; handler test for the contribution ledger; UI test for the level-up notice.
- **Sources:** our design; milestone values and `calculateGuildLevel` verified in the repo. Gamified group progression is compared at idea level with `../research/habitica-inventory-g1.md` (AGPL product, ideas only, docs only, nothing executed).
- **Baseline:** `[~]` the milestone table and level calculation exist in `packages/core/src/guilds/index.ts`; there is no guild record, no ledger and no leave adjustment.
- **Arabic and RTL:** Level titles are translated strings stored in the catalog, not built by appending words. The XP bar fills from the leading side and the numbers use locale digits.

### SOC-103 Invite codes, join requests and expiry

- **Parent / sub-features:** SOC-101. Children SOC-105 (roles).
- **What it does:** A member invites people with a code or a link, or a group accepts join requests. The stored form of a code is a digest, so the database never holds a usable code, and every invite has an expiry, a use limit and a revocation action.
- **Rules and edge cases:**
  - 1. A code is generated by the inviter and only its SHA-256 digest is stored, the model already used for league invites in `packages/core/src/leagues/invites.ts`.
  - 2. Expiry is between 60 seconds and 7 days (`INVITE_MIN_TTL_MS`, `INVITE_MAX_TTL_MS`).
  - 3. A code has at most 20 uses (`INVITE_MAX_USES`), and each member may hold at most 5 active invites (`MAX_ACTIVE_INVITES_PER_MEMBER`).
  - 4. A spent or revoked code is kept as a tombstone for 7 days (`INVITE_TOMBSTONE_MS`) so a stale link says expired instead of unknown.
  - 5. Stored invites are capped at 1000 (`MAX_STORED_INVITES`), and creating one past the cap prunes the oldest spent invite first.
  - 6. A code is a bearer secret: whoever has it can join until it expires, is revoked or is used up. The join screen says this in one sentence.
  - 7. A join request is a separate path with no code. The requester sees pending, accepted or declined, and a declined request cannot be re-sent for 24 hours (`proposal`).
  - 8. An invite for a group that was deleted resolves to not found, and the invite row is pruned on the next read.
- **Data:** `group_invites` (`new`): id, groupId, createdBy, digest, expiresAt, maxUses, uses, revokedAt, createdAt. `group_join_requests` (`new`): id, groupId, userId, state, at.
- **API and events:** `POST /api/groups/:id/invites`, `POST /api/groups/join` (code), `POST /api/groups/:id/requests`, `POST /api/groups/:id/requests/:id/decide`. Events: invite.created, invite.revoked, member.joined, request.declined.
- **UI:** invite dialog with the code, a copy link, expiry choice and use limit; a requests tab for leaders and officers.
- **Repo placement:** `packages/core/src/groups/invites.ts` (`new`), modelled on `packages/core/src/leagues/invites.ts` (exists), handler under `apps/web/src/server/handlers/groups` (`new`).
- **Dependencies:** SOC-101, SOC-105, area 11.
- **Acceptance:**
  - [ ] No plaintext code is stored anywhere in the database.
  - [ ] A code past its expiry is refused with an expired message, not an unknown one.
  - [ ] A 21st use is refused and the code is marked spent.
  - [ ] A declined request cannot be re-sent inside 24 hours.
  - [ ] Creating an invite at the stored cap prunes a spent invite and succeeds.
- **Test plan:** unit tests for digest handling, expiry and use counting; db test proving no plaintext column; handler tests for the request states.
- **Sources:** our design; all invite constants verified in `packages/core/src/leagues/invites.ts`. The bearer-secret wording is the model's own stated privacy note, restated.
- **Baseline:** `[~]` invite digests, TTLs and caps exist for leagues in `packages/core/src/leagues/invites.ts`, marked as inactive groundwork there; nothing for groups.
- **Arabic and RTL:** The code is shown in a monospace LTR field and is copyable with one action. The share text is a translated sentence with the link as the only Latin run.

### SOC-104 Group visibility and discovery

- **Parent / sub-features:** SOC-101. Children SOC-103.
- **What it does:** A group is private, unlisted or listed. Private groups are invisible unless you have a code. Unlisted groups are reachable by link. Listed groups appear in discovery with name, tag, topic and member count, and never with member names.
- **Rules and edge cases:**
  - 1. Visibility is one of private, unlisted, listed, and the default is private.
  - 2. Discovery search matches name, tag and topic, with Arabic folding per ARB-001, and never searches chat content.
  - 3. Discovery shows member count, not member names, until a person joins.
  - 4. A listed group with capacity reached still appears and shows full, with a join action that explains the refusal.
  - 5. Changing visibility from listed to private removes it from discovery within the same request, with no cache window longer than 60 seconds (`proposal`).
  - 6. A group with fewer than 3 members (`proposal`) is not listed in discovery even when set to listed, so a fresh group is not exposed before its owner chose to.
  - 7. Discovery is paginated at 20 groups and the count is the total.
  - 8. A blocked person's group never appears to the blocker in discovery (SOC-505).
- **Data:** `groups.visibility`, `groups.capacity`, member count derived. No new table.
- **API and events:** `GET /api/groups/discover?q=&page=`, `PATCH /api/groups/:id` for visibility. Event: group.visibility-changed.
- **UI:** discovery tab on the groups page and a visibility control in group settings with a one-line effect sentence.
- **Repo placement:** `packages/core/src/groups/discovery.ts` (`new`), page under `apps/web/app/leagues` (exists) or a new `apps/web/app/groups` (`new`).
- **Dependencies:** SOC-101, ARB-001, SOC-505.
- **Acceptance:**
  - [ ] A private group is absent from discovery and from search.
  - [ ] Discovery never returns member names.
  - [ ] A group with 2 members set to listed is still not discovered.
  - [ ] Switching to private removes the group on the next request.
- **Test plan:** unit tests for the visibility filter and the member floor; handler test for the cache window; UI test for the full state.
- **Sources:** our design. Community browsing is compared with `../research/wonderspace-inventory-06-accounts-community.md` (public site, thin pages, unverified detail where noted).
- **Baseline:** `[ ]` no group record and no discovery.
- **Arabic and RTL:** Discovery cards use `dir=auto` for name and topic; member counts use the correct Arabic plural category.

### SOC-105 Who can do what inside a group

- **Parent / sub-features:** SOC-101. Children SOC-106.
- **What it does:** Three roles and a fixed permission list decide what each person can do. The list is shown in settings as a table, and every refused action names the permission it needed.
- **Rules and edge cases:**
  - 1. Leader: edit group, delete group, change roles, remove anyone, create invites, decide requests, post announcements.
  - 2. Officer: create invites, decide requests, remove members, post announcements, pin items. Cannot change roles or delete the group.
  - 3. Member: post in chat, share a deck to the group, leave.
  - 4. Permissions are checked on the server for every route, and the client hides an action only after the server rule exists.
  - 5. A role change takes effect on the next request, not on the next sign-in.
  - 6. An officer cannot remove another officer. The leader can, and the action lists what the removed officer loses.
  - 7. A member cannot pin, edit or delete another person's shared item, only their own.
  - 8. Every refusal returns a code plus the permission name, so the UI can say which rule applied rather than a generic error.
- **Data:** `group_members.role`; the permission matrix as a constant in core (`proposal`).
- **API and events:** enforced in handlers under `apps/web/src/server/handlers/groups` (`new`). Events: role.changed, member.removed.
- **UI:** roles table in group settings; disabled actions carry a tooltip naming the required role.
- **Repo placement:** `packages/core/src/groups/permissions.ts` (`new`), beside `packages/core/src/permissions/index.ts` (exists, OS capability catalog only, no roles).
- **Dependencies:** SOC-101, area 11 permissions.
- **Acceptance:**
  - [ ] An officer changing a role receives a refusal naming the leader permission.
  - [ ] A member deleting another member's shared item is refused.
  - [ ] A role change applies on the next request.
  - [ ] An officer cannot remove another officer.
- **Test plan:** table tests over role and action pairs, one row per pair; handler tests for three representative refusals; UI test for the tooltip.
- **Sources:** our design; the existing permissions module is a capability catalog and has no roles, so this is new.
- **Baseline:** `[ ]` no group roles. `packages/core/src/permissions/index.ts` holds OS capabilities only.
- **Arabic and RTL:** Role names are translated; the permissions table mirrors column order and keeps permission codes LTR.

### SOC-106 Leaving, removal and ownership transfer

- **Parent / sub-features:** SOC-101, SOC-105. Related SOC-102.
- **What it does:** People leave or are removed, and a leader can hand the group to someone else. Each path states what happens to shared items, contributions and pending invites.
- **Rules and edge cases:**
  - 1. Leaving as a member removes the roster row immediately and keeps their chat messages attributed to a former member.
  - 2. Leaving as the last leader is refused and offers transfer (SOC-101 rule 4).
  - 3. Transfer requires the target to accept. Until acceptance the current leader keeps the role and the transfer shows as pending.
  - 4. A pending transfer expires after 7 days (`proposal`) and notifies the leader once.
  - 5. Removal by a leader or officer keeps the removed person's shared items unless the remover chooses to return them, and the choice is explicit.
  - 6. Invites created by the removed person stay valid unless the remover revokes them in the same action.
  - 7. A removed person cannot rejoin through an old code until a leader approves, and the request screen says why.
  - 8. Guild XP contributed by the removed person is subtracted per SOC-102 rule 3, and the level is recomputed in the same transaction.
- **Data:** `group_transfers` (`new`): id, groupId, fromUserId, toUserId, state, expiresAt. `group_members.removedAt`, `removedBy`. Migration 040 or later.
- **API and events:** `POST /api/groups/:id/leave`, `POST /api/groups/:id/remove`, `POST /api/groups/:id/transfer`, `POST /api/groups/:id/transfer/accept`. Events: member.left, member.removed, transfer.requested, transfer.accepted.
- **UI:** leave and remove actions with a confirmation that lists consequences, and a transfer card on the roster.
- **Repo placement:** `packages/core/src/groups/transfer.ts` (`new`), modelled on `packages/core/src/leagues/transfer.ts` (exists), handler under `apps/web/src/server/handlers/groups` (`new`).
- **Dependencies:** SOC-101, SOC-102, SOC-105, SOC-103.
- **Acceptance:**
  - [ ] Transfer does nothing until the target accepts.
  - [ ] A pending transfer expires after 7 days with one notice.
  - [ ] Removal keeps shared items unless the remover chose to return them.
  - [ ] Removing a member lowers guild XP in the same transaction.
- **Test plan:** handler tests for the transfer states; db test for the transactional XP change; UI test for the consequence list.
- **Sources:** our design; `packages/core/src/leagues/transfer.ts` exists and is the pattern, not the code.
- **Baseline:** `[~]` a transfer module exists for leagues; nothing for groups.
- **Arabic and RTL:** Confirmation lists use per-item `dir=auto`; the transfer card keeps the two names separated by a neutral arrow that mirrors in RTL.

### SOC-107 Group chat and announcements

- **Parent / sub-features:** SOC-101.
- **What it does:** A group has one chat and a separate announcements channel that only leaders and officers can post to. Messages are short, editable for a few minutes, and reported with one action.
- **Rules and edge cases:**
  - 1. A chat message is 1 to 500 characters, the same limit as room messages in `packages/core/src/online/index.ts` (`roomMessageSchema`).
  - 2. An announcement is 1 to 1000 characters and is pinned by default; a group keeps at most 10 announcements and the oldest unpinned one drops first.
  - 3. A message can be edited by its author for 15 minutes (`proposal`), and the edit shows an edited mark with no history exposed to others.
  - 4. Deleting a message leaves a tombstone line for others and removes the text, so a conversation still reads in order.
  - 5. Chat is plain text with links detected and no rich embeds, so no third-party content is rendered inside the app.
  - 6. Messages are stored locally first and sent when online, with a pending mark and a retry that never duplicates (client message id).
  - 7. The unread count is per group and resets when the group is opened, not when the app is opened.
  - 8. Chat content is never included in group discovery, search results or exports of the group's shared decks.
- **Data:** `group_messages` (`new`): id, groupId, authorId, kind (chat or announcement), body, clientId, createdAt, editedAt, deletedAt, pinned. Migration 040 or later.
- **API and events:** `GET /api/groups/:id/messages?before=`, `POST /api/groups/:id/messages`, `PATCH /api/groups/:id/messages/:id`, `DELETE /api/groups/:id/messages/:id`. Events: message.posted, message.edited, message.deleted.
- **UI:** chat panel on the group page with an announcements tab, and an unread badge in the group list.
- **Repo placement:** `packages/core/src/groups/chat.ts` (`new`), page under `apps/web/app/groups` (`new`), reuse of the room chat schema in `packages/core/src/online/index.ts` (exists).
- **Dependencies:** SOC-101, SOC-105, area 12 offline sync.
- **Acceptance:**
  - [ ] A 501 character message is refused with the limit.
  - [ ] Editing after 15 minutes is refused and the original stands.
  - [ ] A deleted message shows a tombstone and no text.
  - [ ] A retried send with the same client id does not duplicate.
  - [ ] Chat text never appears in discovery or in deck exports.
- **Test plan:** handler tests for the length, edit window and delete; offline test for the retry id; search test proving exclusion.
- **Sources:** our design; the 500 character limit is verified in `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no group chat. Room messages exist as state in the online module.
- **Arabic and RTL:** Messages render with `dir=auto` per message and align to the leading side; link previews are plain text, so no LTR widget sits inside Arabic text.

### SOC-108 Shared group goal and weekly commitment

- **Parent / sub-features:** SOC-101, SOC-102.
- **What it does:** A group sets one shared goal for the week, such as 40 hours of study or 2000 reviews, and the group page shows progress toward it and who contributed what. The goal is opt-in and never becomes a personal target.
- **Rules and edge cases:**
  - 1. A group has at most one active shared goal, chosen by the leader or an officer.
  - 2. Goal kinds are study minutes, reviews and lessons completed (`proposal`), and the unit is part of the goal so the number is never ambiguous.
  - 3. Contributions come from members' own tracked activity in the goal window. Nothing is entered by hand.
  - 4. A member can opt out of contributing to the goal display while staying in the group, and the roster then shows them as not participating.
  - 5. The goal window is the group's week, which follows the group's own week start setting, not each member's.
  - 6. Reaching the goal writes one celebration entry in the group chat and nothing else. No streak is broken by a missed group goal.
  - 7. A goal can be edited until the window starts. After it starts, only cancelling is offered, and cancelling keeps the partial progress visible.
  - 8. A group goal never changes a member's personal plan or daily target (PLN-130).
- **Data:** `group_goals` (`new`): id, groupId, kind, target, startsOn, endsOn, createdBy, cancelledAt. `group_goal_optouts` (`new`): groupId, userId.
- **API and events:** `POST /api/groups/:id/goals`, `PATCH /api/groups/:id/goals/:id`, `POST /api/groups/:id/goals/:id/optout`. Events: goal.created, goal.reached, goal.cancelled.
- **UI:** goal card on the group page with a bar, contributor list and an opt-out control in membership settings.
- **Repo placement:** `packages/core/src/groups/goals.ts` (`new`), page under `apps/web/app/groups` (`new`).
- **Dependencies:** SOC-101, PLN-113 time tracking, CAL-001 week start.
- **Acceptance:**
  - [ ] Editing a goal after its window starts is refused and cancel is offered.
  - [ ] An opted-out member is absent from the contributor list and their minutes are not counted.
  - [ ] The goal window follows the group week start, not the viewer's.
  - [ ] A missed group goal changes no personal streak.
- **Test plan:** unit tests for the window and week start; handler tests for edit and opt-out; UI test for the reached state.
- **Sources:** our design. Group accountability is compared at idea level with `../23-brainstorm-original-ideas/original-idea-11-rooms-social.md` (our own idea file).
- **Baseline:** `[ ]` no group goals.
- **Arabic and RTL:** The bar fills from the leading side; the contributor list shows counts with correct Arabic plurals; the goal unit word is part of the translated sentence.
