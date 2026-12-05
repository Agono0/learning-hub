# 21.18 Group roles, officers and the limits of delegation

**Status:** reachable - `packages/core/src/guilds/index.ts` exists and the import graph reaches it; `packages/db/tests/guild-leaving-repo.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1601..1708. Grounded in `packages/db/src/schema.ts` (`guildMembers` with `role` typed as `'leader' | 'officer' | 'member'` and `alias`/`xpContributed`/`joinedAt`, `guilds.totalXp` and `guilds_total_xp_idx`), `packages/core/src/guilds/index.ts` (`guildRoleSchema`, milestone thresholds 0/1000/3500/8000/16000/30000 and bonuses 0/2/5/8/12/15%), the invites rules in SOC-1604, the moderation path in SOC-1507 and the leadership transfer in SOC-1606. There is no custom-role table, no per-action permission matrix and no role-scoped audit beyond the moderation log; those absences are stated here rather than invented.

### SOC-1801 Three roles, and the one thing each may do that the one below cannot

- **Parent / sub-features:** SOC-1606, area 21. Children SOC-1802 (promotion), SOC-1803 (officer limits).
- **What it does:** A group has a leader, officers and members, and the difference between them is a short list a member can read before asking for a change.
- **Rules and edge cases:**
  - 1. The roles are exactly `leader`, `officer` and `member`, per `guildRoleSchema`, and no other role value is accepted by the API.
  - 2. A leader may promote, demote, remove, retire the group and change its name and visibility.
  - 3. An officer may remove a message and mute a member for a stated period, per SOC-1803, and may not promote, demote or retire.
  - 4. A member may post, invite under the group's invite rule (SOC-1604) and leave.
  - 5. The role list is shown on the group page in one place, so a member does not have to infer it from what buttons appear.
  - 6. A role is stored on `guildMembers.role`, and a missing role is `member`, matching the column default.
  - 7. A role check happens on the server for every action, and a hidden button is never the only guard.
  - 8. A test calls each of the three actions with each of the three roles and asserts the allowed set matches the list exactly.
- **Data:** no new table; `guildMembers.role` exists.
- **API and events:** role checks on the existing group routes. Events: none.
- **UI:** the role list on the group page.
- **Repo placement:** `packages/core/src/guilds/index.ts` (exists).
- **Dependencies:** SOC-1606, SOC-1604.
- **Acceptance:**
  - [ ] Only the three role values are accepted.
  - [ ] The allowed set per role matches the published list.
  - [ ] Every check is server-side.
  - [ ] A missing role is treated as member.
- **Test plan:** a three-by-three permission test; an invalid-role-value test; a hidden-button-only test that fails.
- **Sources:** `packages/db/src/schema.ts` (`guildMembers.role`), `packages/core/src/guilds/index.ts:11` (`guildRoleSchema`).
- **Baseline:** `[~]` the role values exist; no published permission list.
- **Arabic and RTL:** The role list mirrors and each role's permissions read as short sentences rather than a table of ticks.

### SOC-1802 Promoting and demoting, and the last leader

- **Parent / sub-features:** SOC-1801. Children SOC-1805 (last leader leaving).
- **What it does:** A leader can hand out and take back officer status, and the group can never end up with no leader through a role change.
- **Rules and edge cases:**
  - 1. Promotion to officer is one action by the leader and takes effect immediately.
  - 2. Demotion of an officer is one action by the leader, and the person keeps membership.
  - 3. The last leader cannot demote themselves while no other leader exists, and the refusal names the fix (promote someone first).
  - 4. A group may have more than one leader, and a second leader is created only by promotion of an existing member.
  - 5. A demoted officer's moderation actions stay in the log with their alias and the time, and the log does not rewrite history when a role changes.
  - 6. A promotion is announced to the group in one line, and a demotion is not announced, so a demotion is not a public punishment.
  - 7. A role change is refused when the actor is not a leader, and the refusal does not disclose the target's current role.
  - 8. A test demotes the only leader and asserts the refusal; a test promotes a member and asserts the announce line appears once.
- **Data:** `guildMembers.role` and a role-change log (`new`): group_id, target_id, from_role, to_role, actor_id, at.
- **API and events:** `POST /api/groups/:id/members/:memberId/role`. Events: `group.role.changed` (`new`).
- **UI:** role actions on the member row.
- **Repo placement:** `packages/core/src/guilds/roles.ts` (`new`).
- **Dependencies:** SOC-1801.
- **Acceptance:**
  - [ ] The last leader cannot demote themselves.
  - [ ] A second leader exists only by promotion.
  - [ ] The moderation log keeps the actor's alias after a demotion.
  - [ ] A promotion is announced once and a demotion is not.
- **Test plan:** the last-leader refusal test; the promote-and-announce test; a demotion-log test.
- **Sources:** `packages/db/src/schema.ts` (`guildMembers.role`), SOC-1507 for the log.
- **Baseline:** `[ ]` no role-change log and no last-leader guard.
- **Arabic and RTL:** The announce line and the member row mirror; the refusal reads as a sentence naming the fix.

### SOC-1803 What an officer may remove or mute, and for how long

- **Parent / sub-features:** SOC-1802, SOC-1507.
- **What it does:** An officer can deal with a bad message without being able to remove a person, and the mute has a stated end.
- **Rules and edge cases:**
  - 1. An officer may remove a message in the group and the removal leaves a marker rather than a gap, per SOC-1705.
  - 2. An officer may mute a member for a stated period from a fixed set (`proposal`: 1 hour, 1 day, 7 days), and no permanent mute exists.
  - 3. A mute stops posting in the group and does not stop reading, and the muted person is told the end time.
  - 4. An officer may not remove a member, may not see a member's private messages, and may not read anything the member did not post in the group.
  - 5. An officer's own messages can be removed by another officer or by the leader, so an officer is not exempt from the same rule.
  - 6. Every officer action writes a moderation row with the alias, the action, the period and the time, per SOC-1507.
  - 7. A mute that runs past the group's own end date ends with the group rather than outliving it.
  - 8. A test mutes a member for an hour with a fake clock and asserts posting is refused at 59 minutes and allowed at 61.
- **Data:** a mute record (`new`): group_id, member_id, until, by_id, reason.
- **API and events:** `POST /api/groups/:id/mute`, `DELETE /api/messages/:id`. Events: `group.member.muted` (`new`).
- **UI:** message actions and the mute sheet with the three periods.
- **Repo placement:** `packages/core/src/guilds/roles.ts` (`new`).
- **Dependencies:** SOC-1802, SOC-1705, SOC-1507.
- **Acceptance:**
  - [ ] A removed message leaves a marker.
  - [ ] A mute has one of the three periods and an end time shown to the person.
  - [ ] An officer cannot remove a member or read private messages.
  - [ ] Every action writes a moderation row.
- **Test plan:** the 59-and-61-minute test; a remove-marker test; an officer-removes-member refusal test.
- **Sources:** `packages/db/src/schema.ts` (`guildMembers`), SOC-1507, SOC-1705.
- **Baseline:** `[ ]` no mute record and no officer actions.
- **Arabic and RTL:** The mute sheet and the end time mirror; the period reads in the user's numerals with the zone named.

### SOC-1804 Telling a person their role changed

- **Parent / sub-features:** SOC-1802. Children SOC-1806.
- **What it does:** A person learns about a role change or a mute from the app, in plain words, with what it means for them.
- **Rules and edge cases:**
  - 1. A promotion is told to the person and announced to the group; a demotion is told only to the person.
  - 2. A mute tells the person the end time and what they can still do (read, react where the group allows it).
  - 3. A removal from the group tells the person the reason if one was recorded, and does not invent one when none was.
  - 4. The message names the group and the actor by their group alias, not by an account name the person may not know.
  - 5. A role change notification is not delivered during quiet hours for that group's level, per SOC-1703, and is delivered after.
  - 6. A person can see their own current role and any active mute on the group page without asking.
  - 7. The notification contains no content from the group's messages.
  - 8. A test demotes an officer and asserts exactly one message goes to that person and none to the group.
- **Data:** none.
- **API and events:** the notification path from SOC-1703. Events: `group.role.notified` (`new`).
- **UI:** the notification and the role line on the group page.
- **Repo placement:** `packages/core/src/guilds/roles.ts` (`new`).
- **Dependencies:** SOC-1802, SOC-1803, SOC-1703.
- **Acceptance:**
  - [ ] A demotion reaches only the person.
  - [ ] A mute states the end time and what remains possible.
  - [ ] The actor is named by group alias.
  - [ ] Quiet hours are respected.
- **Test plan:** the demotion-single-message test; a mute-message test; a quiet-hours test.
- **Sources:** `packages/db/src/schema.ts` (`guildMembers.alias`), SOC-1703.
- **Baseline:** `[ ]` no role-change messages.
- **Arabic and RTL:** The message is written in both languages and uses the group alias as it was written, even when it is Latin inside Arabic text.

### SOC-1805 A leader who wants to leave

- **Parent / sub-features:** SOC-1802, SOC-1606.
- **What it does:** The last leader leaving either hands the group to someone or closes it, and the choice is theirs and stated before it happens.
- **Rules and edge cases:**
  - 1. A leader with a co-leader or an officer leaves by promoting one of them, in the same flow, and the group continues.
  - 2. A leader with no one to hand to chooses between closing the group and staying, and closing requires a confirmation that names what happens to members.
  - 3. A closed group stops accepting messages, keeps its history readable to its members for a stated period (`proposal`: 30 days), then becomes unreadable and its rows are deleted per REL-1905.
  - 4. Members are told once, with the date, when a group closes.
  - 5. A group cannot be left leaderless: the leave action is refused while no other leader exists and no close was chosen.
  - 6. A leader leaving does not remove their own messages, which stay attributed to their alias per SOC-1606.
  - 7. A closed group's scores are removed from any leaderboard that shows groups, and no total is kept that carries an account.
  - 8. A test closes a group with three members and asserts messages stop, history reads for 30 days with a fake clock, and members are told once.
- **Data:** `guilds.closed_at` (`new` column), since the table has no closed state today.
- **API and events:** `POST /api/groups/:id/leave`, `POST /api/groups/:id/close`. Events: `group.closed` (`new`).
- **UI:** the leave flow with the two choices.
- **Repo placement:** `leavingState` and `leaveAsLeader` in `packages/db/src/repos/guild-leaving.ts`, with `packages/db/src/migrations/156-guild-leaving.ts`.
- **Dependencies:** SOC-1802, SOC-1606, REL-1905.
- **Acceptance:**
  - [x] A leader hands over in the same flow.
  - [x] Closing names what happens to members and needs a confirmation.
  - [ ] History reads for the stated period, then goes.
  - [x] A leaderless group is impossible.
- **Test plan:** the close-with-three-members test; a leave-refusal test; a leaderboard-removal test.
- **Sources:** `packages/db/src/schema.ts` (`guilds`, `guildMembers`), SOC-1606.
- **Baseline:** `[x]` no closed state and no leave flow.
- **Arabic and RTL:** The confirmation and the notice mirror; the date uses the user's format with the zone named.

### SOC-1806 What a role does not grant

- **Parent / sub-features:** SOC-1803, SOC-1805.
- **What it does:** The file states plainly the things a leader or officer cannot do, so nobody asks for a power the product does not have.
- **Rules and edge cases:**
  - 1. A leader cannot read a member's private messages, private notes, journal or reflection, and no role reaches those.
  - 2. A leader cannot edit another member's XP or contribution, and `guildMembers.xpContributed` changes only through the learner's own activity.
  - 3. A leader cannot see a member's real account identity beyond what the member chose to show in the group.
  - 4. A leader cannot move a member's contribution to another member, and there is no transfer of XP between members.
  - 5. A leader cannot see who read a message, per SOC-1708, because read positions are not stored per message.
  - 6. A leader cannot change the group's milestone thresholds or bonuses, which are fixed values in `packages/core/src/guilds/index.ts`.
  - 7. A leader cannot export another member's data, and the group export contains only group-level content and the aliases as written.
  - 8. A test asserts that no route accepts a role parameter on a member's private records, and a test asserts the milestone values are constants rather than per-group columns.
- **Data:** none.
- **API and events:** none.
- **UI:** the role list states these limits.
- **Repo placement:** `packages/core/src/guilds/index.ts` (exists).
- **Dependencies:** SOC-1801, SOC-1708.
- **Acceptance:**
  - [ ] No role reaches private records.
  - [ ] XP is not editable by a role.
  - [ ] Read positions are not available to a role.
  - [ ] Milestones are constants.
- **Test plan:** a route-parameter test; a constants test; an export-scope test.
- **Sources:** `packages/core/src/guilds/index.ts` (milestones and bonuses), `packages/db/src/schema.ts` (`guildMembers.xpContributed`).
- **Baseline:** `[~]` the schema supports the limits; the limits are not stated in the product.
- **Arabic and RTL:** The limits list mirrors and is written as sentences, not as a table of crosses.

### SOC-1807 What the group record keeps about a role change

- **Parent / sub-features:** SOC-1806, SOC-1507.
- **What it does:** A role change or a moderation action leaves a record a person can be shown later, with a stated retention.
- **Rules and edge cases:**
  - 1. Each entry holds the group, the target alias, the actor alias, the action, the period where relevant, and the time in UTC.
  - 2. The record is readable by the leader and by the person it concerns, and by nobody else in the group.
  - 3. It is kept for a stated period (`proposal`: 180 days) and then deleted, per REL-604.
  - 4. A record is never edited, and a correction is a second entry that references the first.
  - 5. A record carries no message content, only the id of a removed message where relevant.
  - 6. When the group closes, its records are deleted with it, per SOC-1805.
  - 7. A person can get their own record through the export in LMS-136 and through the support path in REL-1507 after leaving the group.
  - 8. A test writes three entries, advances a fake clock 181 days, and asserts all three are gone and the group remains.
- **Data:** the role-change log from SOC-1802, extended with `retained_until`.
- **API and events:** `GET /api/groups/:id/record`. Events: none.
- **UI:** the record view for the leader and for the person concerned.
- **Repo placement:** `packages/core/src/guilds/roles.ts` (`new`).
- **Dependencies:** SOC-1806, SOC-1507, REL-604.
- **Acceptance:**
  - [ ] Each entry has the stated fields.
  - [ ] Only the leader and the person concerned can read it.
  - [ ] Entries expire at the stated period.
  - [ ] Corrections are appended, never edited.
- **Test plan:** the 181-day expiry test; a reader-scope test; an append-correction test.
- **Sources:** SOC-1507 (moderation log), REL-604 (retention).
- **Baseline:** `[ ]` no group record beyond the moderation log.
- **Arabic and RTL:** The record view mirrors; times are shown in the reader's zone with the zone named.

### SOC-1808 The roles this release does not have

- **Parent / sub-features:** SOC-1807.
- **What it does:** The file names what is missing, so a group does not wait for a feature that is not planned here.
- **Rules and edge cases:**
  - 1. There are no custom roles and no role builder, and the three values are the whole set.
  - 2. There is no per-channel or per-room permission; a role applies to the whole group.
  - 3. There is no scheduled or temporary officer role, and a promotion has no end date.
  - 4. There is no role for a tutor inside a group, and tutoring permissions are separate, per SOC-1501.
  - 5. There is no appeal flow for a mute or a removal in this release, and the route to a person is the support path in REL-1507.
  - 6. There is no cross-group role, and being an officer in one group means nothing in another.
  - 7. There is no automatic promotion by contribution, and `xpContributed` never changes a role on its own.
  - 8. A test asserts the role enum has exactly three values and that no route accepts a custom role name.
- **Data:** none.
- **API and events:** none.
- **UI:** the role list states the absences.
- **Repo placement:** `packages/core/src/guilds/index.ts` (exists).
- **Dependencies:** SOC-1807.
- **Acceptance:**
  - [ ] The enum has three values and no route takes a custom name.
  - [ ] A role applies to the whole group.
  - [ ] No temporary role exists.
  - [ ] No automatic promotion exists.
- **Test plan:** an enum-size test; a route-parameter test; an xp-does-not-promote test.
- **Sources:** `packages/core/src/guilds/index.ts:11` (`guildRoleSchema`).
- **Baseline:** `[~]` the enum is three values; the absences are not stated in the product.
- **Arabic and RTL:** The absences list is written in both languages and names the support route in each.
