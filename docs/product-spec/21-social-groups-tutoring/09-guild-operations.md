# 21.9 Guild operations

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-201..208, SOC-701..708 and SOC-801..808. Grounded in `packages/core/src/guilds/index.ts` (the guild roles, the milestone constants and `calculateDuelRoundScore`) and `packages/core/src/leagues/invites.ts` (invite lifetime, uses, tombstone and digest rules). Guilds are a study group, not an organisation with money: nothing here has a price, a fee or a transfer.

### SOC-901 Creating a guild and what founding costs

- **Parent / sub-features:** area 21 leagues. Children SOC-902 (roles).
- **What it does:** A user can found a guild with a name, a short description and a join rule, and founding is free and limited so the list does not fill with empty shells.
- **Rules and edge cases:**
  - 1. Founding takes a name of 3 to 40 characters, a description of up to 280, a language and a join rule.
  - 2. A user may found at most 2 guilds and be a member of at most 10 (`proposal`), and the limit is stated on the create screen.
  - 3. Founding costs nothing and there is no paid tier, no boost and no purchasable slot.
  - 4. A guild name is not unique, but two guilds cannot have the same name and language together, and the refusal says which name is taken.
  - 5. The founder becomes the owner and is the only member at creation.
  - 6. A guild with no activity for 60 days is marked inactive and hidden from search, and one action revives it.
  - 7. Deleting a guild requires the owner and typing the guild name, and the confirm states that points and milestones are lost.
  - 8. A guild is created in a state where it is not listed until it has 3 members (`proposal`), so a one person guild does not clutter the directory.
- **Data:** `guilds` (`new` or extension of the existing guild record): id, name, description, language, join_rule, owner_id, created_at, inactive_at.
- **API and events:** `POST /api/guilds`, `DELETE /api/guilds/:id`. Events: `guild.created`, `guild.deleted` (`new`).
- **UI:** `apps/web/app/guilds/new/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/guilds/create.ts` (`new`).
- **Dependencies:** SOC-201, SOC-902, SOC-101.
- **Acceptance:**
  - [ ] Founding is free and no paid slot exists.
  - [ ] The per user founding and membership limits are enforced.
  - [ ] A name clash within a language is refused with the name.
  - [ ] A guild is not listed until it has 3 members.
- **Test plan:** unit tests for the limits and the name rule; a test that no price field exists on the guild record; a test that listing requires 3 members.
- **Sources:** our design; the guild roles and constants are read from `packages/core/src/guilds/index.ts`. The no-money rule restates SOC-401.
- **Baseline:** `[~]` guild records and roles exist; founding rules, listing threshold and inactivity are `[ ]`.
- **Arabic and RTL:** The create screen reads right to left; the name field accepts Arabic and counts characters, not bytes; the description keeps direction.

### SOC-902 Guild roles and what each may do

- **Parent / sub-features:** SOC-901. Children SOC-903 (join requests).
- **What it does:** A guild has owner, officer and member, and each role's powers are listed, so a member knows what an officer can do to their membership.
- **Rules and edge cases:**
  - 1. The roles are owner, officer and member, matching the role names in `packages/core/src/guilds/index.ts`.
  - 2. An owner may change roles, remove members, change the join rule and disband; an officer may approve joins and remove messages; a member may post, join events and leave.
  - 3. There is exactly one owner, and transferring ownership is one action that makes the old owner an officer.
  - 4. An officer cannot remove another officer, and only the owner can.
  - 5. Every role change is recorded with actor, target and time, and the target is told in app.
  - 6. A role check runs on the server for every guild action, and hiding a button is never the only guard.
  - 7. A member who is removed keeps their own study records and loses guild points attribution from that point, and the removal message says so.
  - 8. A guild with no owner because the owner deleted their account is offered to the longest serving officer, and if none accepts in 30 days it becomes inactive.
- **Data:** `guild_roles` (`new`): guild_id, user_id, role, granted_by, created_at.
- **API and events:** `POST /api/guilds/:id/roles`, `DELETE /api/guilds/:id/roles/:userId`. Events: `guild.role_changed`, `guild.member_removed` (`new`).
- **UI:** members panel on the guild page.
- **Repo placement:** `packages/core/src/guilds/roles.ts` (`new`, one predicate per action).
- **Dependencies:** SOC-901, SOC-101, SOC-504.
- **Acceptance:**
  - [ ] Each action is refused on the server for the roles that may not do it.
  - [ ] Exactly one owner exists at all times.
  - [ ] An officer cannot remove an officer.
  - [ ] A role change is recorded and the target is told.
- **Test plan:** a matrix test of role against action using the server check; a test that ownership transfer leaves one owner; a test that removal keeps study records.
- **Sources:** the role names are read from `packages/core/src/guilds/index.ts`; the server-side check rule restates LMS-067.
- **Baseline:** `[~]` role names exist; the permissions, the transfer and the orphan rule are `[ ]`.
- **Arabic and RTL:** Role labels are translated; the members panel reads right to left; the transfer confirm is plain text.

### SOC-903 Join requests and approval

- **Parent / sub-features:** SOC-902. Children SOC-904.
- **What it does:** A guild with a by approval join rule queues requests, and an officer answers each with one action, so a request never sits with no state.
- **Rules and edge cases:**
  - 1. A request records the user, the time and an optional line of text, and the requester sees its state at all times.
  - 2. An officer approves or declines, and a decline can carry a reason from a fixed list.
  - 3. A request expires after 14 days (`proposal`) and the requester is told it expired rather than being left pending.
  - 4. A user has at most 3 open requests at once (`proposal`), so one person cannot queue across the directory.
  - 5. An approved member joins with the member role and no points from before joining.
  - 6. A declined user can request again once after 7 days (`proposal`), and a second decline closes that guild to them.
  - 7. The requester's line of text is shown to officers only and is not shown to other members.
  - 8. The queue shows the oldest request first and states how long it has waited.
- **Data:** `guild_requests` (`new`): guild_id, user_id, note, state, created_at, decided_at, decided_by.
- **API and events:** `POST /api/guilds/:id/requests`, `POST /api/guilds/:id/requests/:requestId/decide`. Events: `guild.request_decided` (`new`).
- **UI:** request form on the guild page and a queue for officers.
- **Repo placement:** `packages/core/src/guilds/requests.ts` (`new`).
- **Dependencies:** SOC-901, SOC-902, SOC-802.
- **Acceptance:**
  - [ ] A request expires after 14 days and the requester is told.
  - [ ] At most 3 open requests per user.
  - [ ] A second decline closes that guild to the user.
  - [ ] The note is visible to officers only.
- **Test plan:** fake clock tests for expiry and the re-request window; a test for the open request cap; an access test that a member cannot read another requester's note.
- **Sources:** our design; the invite limits in `packages/core/src/leagues/invites.ts` informed the expiry shape.
- **Baseline:** `[ ]` no request path exists.
- **Arabic and RTL:** The queue reads right to left; the note field accepts Arabic; times use locale digits.

### SOC-904 Guild chat, announcements and the difference

- **Parent / sub-features:** SOC-903. Children SOC-906 (events).
- **What it does:** A guild has a chat and an announcements channel, and an announcement is a message the owner pins so it is not lost in conversation.
- **Rules and edge cases:**
  - 1. Chat messages follow the room message cap of 500 characters (`packages/core/src/online/index.ts`) and pass the same safety filter.
  - 2. An announcement can be posted by the owner or an officer, is pinned to the top and is limited to 5 active at a time (`proposal`).
  - 3. An announcement can be dismissed by a member for themselves, and the dismissal is per member.
  - 4. Chat history is kept for 90 days (`proposal`) and announcements until unpinned.
  - 5. A member can report a message, and the report goes to officers, not to the app's moderators, unless the officer declines to act.
  - 6. An officer may remove a message, and the removal is recorded with the officer and the time and leaves a placeholder line.
  - 7. Messages carry no attachments in the first version, which removes a whole class of abuse and is stated in the UI.
  - 8. Chat notices are batched per SOC-805 and can be muted per guild per SOC-807.
- **Data:** `guild_messages` (`new`): guild_id, author_id, kind (chat, announcement), body, removed_at, removed_by, created_at.
- **API and events:** `POST /api/guilds/:id/messages`, `POST /api/guilds/:id/messages/:messageId/remove`. Events: `guild.message_posted`, `guild.message_removed` (`new`).
- **UI:** guild chat panel and an announcements strip.
- **Repo placement:** `packages/core/src/guilds/messages.ts` (`new`), reusing `filterContentSafety`.
- **Dependencies:** SOC-902, SOC-501, SOC-805, SOC-807.
- **Acceptance:**
  - [ ] The 500 character cap and safety filter apply to guild messages.
  - [ ] At most 5 announcements are pinned.
  - [ ] A dismissal is per member.
  - [ ] A removal leaves a placeholder and is recorded.
- **Test plan:** unit tests for the cap, the pin limit and the dismissal; a test that a blocked message is refused to the sender; a test that removal records the officer.
- **Sources:** the cap and the safety filter are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no guild chat exists.
- **Arabic and RTL:** Messages follow their own direction per line; the panel reads right to left; the placeholder line is translated.

### SOC-905 Guild activity, dormancy and what happens to the points

- **Parent / sub-features:** SOC-904, SOC-705. Children none.
- **What it does:** A guild that goes quiet is marked dormant after a stated time, and its points and milestone stay attached so a revived guild does not start from nothing.
- **Rules and edge cases:**
  - 1. Dormant means no chat message and no recorded guild study for 60 days (`proposal`), and the state is shown on the guild page.
  - 2. A dormant guild is hidden from search and from the directory, and a direct link shows it with the dormant label.
  - 3. Points and milestones are kept through dormancy and are not reset by revival.
  - 4. Revival is one action by the owner or an officer and requires no fee.
  - 5. A dormant guild with fewer than 3 members for 180 days is deleted with a 30 day warning to the owner first.
  - 6. Deletion removes chat, requests and roles and keeps the milestone record anonymised for aggregate counts, matching REL-601.
  - 7. Dormancy is computed by the same job style as the retention job, and the job's run is recorded.
  - 8. The owner is told once when the guild becomes dormant, not repeatedly.
- **Data:** `guilds.dormant_at` (`new` column); `guild_deletions` (`new`): guild_id, warned_at, deleted_at, reason.
- **API and events:** `POST /api/guilds/:id/revive`. Events: `guild.dormant`, `guild.deleted` (`new`).
- **UI:** dormant label on the guild page and a warning banner for the owner.
- **Repo placement:** `packages/core/src/guilds/lifecycle.ts` (`new`), job in `apps/worker/src/guild-lifecycle.ts` (`new`).
- **Dependencies:** SOC-901, SOC-705, REL-601.
- **Acceptance:**
  - [ ] A dormant guild is hidden from search but reachable by link with a label.
  - [ ] Points and milestones survive dormancy.
  - [ ] Deletion requires a 30 day warning first.
  - [ ] The owner is told once, not repeatedly.
- **Test plan:** fake clock tests for the 60 day and 180 day thresholds; a test that points are unchanged across dormancy; a test that only one notice is sent.
- **Sources:** our design; the retention shape follows REL-601 in this spec.
- **Baseline:** `[ ]` no dormancy exists.
- **Arabic and RTL:** The dormant label is translated; the warning banner reads right to left; dates use locale digits.

### SOC-906 Guild events and shared goals

- **Parent / sub-features:** SOC-904, SOC-706. Children SOC-907.
- **What it does:** A guild can schedule a study event and set a shared goal for a period, and both show progress from recorded study only.
- **Rules and edge cases:**
  - 1. An event has a title, a start and end time in the guild's stated zone, and an optional room code to join (SOC-803).
  - 2. An event appears on a member's planner only after they accept it, and declining keeps it off.
  - 3. A shared goal is a review count for a period, and progress is the sum of members' recorded reviews inside the period.
  - 4. Neither an event nor a goal changes a member's personal target, streak or badge.
  - 5. An event with a room code that has expired shows the code as expired rather than failing to open.
  - 6. At most 3 open goals and 5 upcoming events per guild (`proposal`).
  - 7. A goal ends at its period end and reports the total and the member shares, with no ranking by default.
  - 8. Event and goal times use the guild zone, which is set at founding and shown on every event.
- **Data:** `guild_events` (`new`): guild_id, title, starts_at, ends_at, zone, room_code, created_by; `guild_goals` (`new`): guild_id, goal_reviews, starts_on, ends_on, state.
- **API and events:** `POST /api/guilds/:id/events`, `POST /api/guilds/:id/goals`. Events: `guild.event_created`, `guild.goal_ended` (`new`).
- **UI:** events list and goal progress bar on the guild page.
- **Repo placement:** `packages/core/src/guilds/events.ts` (`new`).
- **Dependencies:** SOC-904, SOC-706, SOC-803, CAL-004.
- **Acceptance:**
  - [ ] An event reaches a planner only after acceptance.
  - [ ] Goal progress is the sum of recorded reviews in the period.
  - [ ] Neither changes a personal target, streak or badge.
  - [ ] An expired room code is shown as expired.
- **Test plan:** unit tests for the goal sum and the planner acceptance rule; a test that personal records are untouched; a test for the expired code case.
- **Sources:** our design; the raid model in SOC-706 is reused for the goal shape rather than invented twice.
- **Baseline:** `[ ]` no guild events or goals exist.
- **Arabic and RTL:** The events list reads right to left; the progress bar fills from the trailing side in RTL; times use locale digits and the guild zone label.

### SOC-907 Leaving, removal and appeals

- **Parent / sub-features:** SOC-906, SOC-902. Children SOC-908.
- **What it does:** A member can leave, an officer can remove, and a removed member has one route to ask for a review, so removal is not the end of the conversation.
- **Rules and edge cases:**
  - 1. Leaving is one action and needs no reason; the member's own study records are untouched.
  - 2. A removal carries a reason from a fixed list and the removed member is told it.
  - 3. A removed member can file one appeal within 14 days (`proposal`), which goes to the owner and not to the officer who removed them.
  - 4. The owner decides the appeal with a reason, and a granted appeal restores membership and the role the member had.
  - 5. A member who left can rejoin under the guild's join rule and does not keep their previous role.
  - 6. An appeal does not block the removal while it is pending; the member stays out until it is granted.
  - 7. Every removal and appeal is recorded with times and reasons, and the record is kept for a year.
  - 8. A guild cannot remove a member for reporting a message, and an appeal granted on that ground is recorded as such so a pattern is visible.
- **Data:** `guild_removals` (`new`): guild_id, user_id, reason_code, removed_by, created_at; `guild_appeals` (`new`): removal_id, note, state, decided_by, decided_at.
- **API and events:** `POST /api/guilds/:id/leave`, `POST /api/guilds/:id/removals`, `POST /api/guilds/:id/appeals/:id/decide`. Events: `guild.member_removed`, `guild.appeal_decided` (`new`).
- **UI:** leave action, removal sheet for officers and an appeal form.
- **Repo placement:** `packages/core/src/guilds/membership.ts` (`new`).
- **Dependencies:** SOC-902, SOC-504, SOC-903.
- **Acceptance:**
  - [ ] Leaving needs no reason and keeps study records.
  - [ ] A removal carries a reason and tells the member.
  - [ ] An appeal goes to the owner, not the remover.
  - [ ] A granted appeal restores the previous role.
- **Test plan:** unit tests for the appeal routing and the restore; a test that the removal is recorded; a test that the reporter ground is recorded.
- **Sources:** our design; the appeal idea follows SOC-504 in this folder.
- **Baseline:** `[ ]` no removal or appeal record exists.
- **Arabic and RTL:** Reason labels are translated; the appeal form accepts Arabic; the record times use locale digits.

### SOC-908 What a guild shows to people outside it

- **Parent / sub-features:** SOC-907, SOC-601. Children none.
- **What it does:** A public guild page shows the name, description, language, member count and milestones, and nothing about individual members' study, so joining is not the price of privacy.
- **Rules and edge cases:**
  - 1. The public page shows name, description, language, member count, founding date, milestone and whether it is dormant.
  - 2. It shows no member list, no member names, no study counts per member and no chat.
  - 3. A member's display name appears on the public page only if that member opted in to being listed, and the setting is per guild.
  - 4. The page is readable without signing in, which means it must be safe to be indexed, and it carries no user content beyond the guild's own text.
  - 5. The guild's own description is the only free text on the page and passes the safety filter.
  - 6. A private guild has no public page and returns a not found for anyone outside it, rather than a page that says private.
  - 7. The page states the join rule and, for a by approval guild, offers the request action only to signed in users.
  - 8. Search engines are asked not to index a guild page that is dormant, and the page says the guild is dormant.
- **Data:** none new; reads `guilds` and `guild_roles` counts only.
- **API and events:** `GET /api/public/guilds/:id`. Events: none.
- **UI:** `apps/web/app/guilds/[guildId]/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/guilds/public-view.ts` (`new`, a projection with an allow list of fields).
- **Dependencies:** SOC-901, SOC-601, SOC-605.
- **Acceptance:**
  - [ ] The public projection contains only the listed fields, enforced by a test.
  - [ ] No member names appear unless opted in.
  - [ ] A private guild returns not found, not a private notice.
  - [ ] The description passes the safety filter.
- **Test plan:** a projection test asserting the exact key set; a test that a member list is absent; a test that a private guild returns 404.
- **Sources:** our design; the allow list approach follows SOC-603 in this folder.
- **Baseline:** `[ ]` no public guild page exists.
- **Arabic and RTL:** The public page reads right to left in the guild's language; the description keeps direction; member counts use locale digits.
