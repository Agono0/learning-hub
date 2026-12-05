# 21.16 Invites, joining and leaving a group

**Status:** reachable - `packages/core/src/groups/invites.ts` exists and the import graph reaches it; `packages/core/tests/groups-invites.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-101..108 and SOC-801..808. Grounded in `packages/core/src/leagues/invites.ts`, which is the existing invite precedent: a lifetime between 60 seconds and 7 days, at most 20 uses per invite, at most 5 active invites, a 7 day tombstone after revocation, at most 1000 stored, and a digest stored instead of the raw code. Also grounded in the guild roles `leader`, `officer` and `member` (`packages/db/src/schema.ts` line 1753) and the share channel visibility values `'link'` and `'invite'` (line 2451). Group membership has no invite row of its own today, so the model here is new work built on the league precedent.

### SOC-1601 An invite with a stated lifetime and use limit

- **Parent / sub-features:** SOC-103, area 21 groups. Children SOC-1602 (active list), SOC-1603 (revocation).
- **What it does:** A group invite is a link with a lifetime and a use limit, and both are shown to the person creating it and to the person using it.
- **Rules and edge cases:**
  - 1. The lifetime follows the league precedent: at least 60 seconds and at most 7 days, with the chosen value shown before the invite is created.
  - 2. The use limit is set per invite and defaults to 1, and a limit above 20 is refused with the bound named, matching the league rule.
  - 3. The invite screen states the lifetime, the use limit, the group name and the role a joiner will get.
  - 4. The code is stored as a digest, as the league invites do, so a database read cannot reconstruct a working link.
  - 5. An expired invite returns a neutral not-found page and never a message about expiry to a stranger.
  - 6. An invite that has reached its use limit behaves the same as an expired one from the joiner's side.
  - 7. The person creating the invite sees the remaining uses and the expiry time in one line.
  - 8. A test creates an invite with a 60 second lifetime and asserts it fails at 61 seconds.
- **Data:** `group_invites` (`new`): id, group_id, code_digest, role, max_uses, used_count, expires_at, created_by, created_at, revoked_at.
- **API and events:** `POST /api/groups/:id/invites`. Events: `group.invite.created` (`new`).
- **UI:** invite sheet with lifetime, use limit and the one-line summary.
- **Repo placement:** `packages/core/src/groups/invites.ts` (`new`).
- **Dependencies:** SOC-103, SOC-105.
- **Acceptance:**
  - [ ] The lifetime is bounded between 60 seconds and 7 days.
  - [ ] A use limit above 20 is refused with the bound named.
  - [ ] The code is stored as a digest only.
  - [ ] An expired invite returns not-found.
- **Test plan:** a fake clock test at 60 and 61 seconds; a use-limit test; a test that the raw code is not in the row.
- **Sources:** the lifetime, use limit, tombstone and digest rules are read from `packages/core/src/leagues/invites.ts`; group roles are from `packages/db/src/schema.ts` line 1753.
- **Baseline:** `[~]` league invites already implement these bounds. `[ ]` no group invite model.
- **Arabic and RTL:** The invite sheet mirrors; the code field stays left-to-right and the expiry uses the creator's date format.

### SOC-1602 Five active invites, and the list the owner sees

- **Parent / sub-features:** SOC-1601, SOC-1603.
- **What it does:** A group may have at most five live invites, and the owner sees each one with its uses and expiry so an old link can be found and revoked.
- **Rules and edge cases:**
  - 1. The active-invite bound is 5, matching the league precedent, and creating a sixth is refused with the bound and the list named.
  - 2. The list shows each invite's creation time, expiry, uses so far and the role it grants, and no code after creation.
  - 3. The full code is shown once, at creation, and never again; the list offers "create a new invite" instead of "show code".
  - 4. A revoked or expired invite stays in the list for 7 days as a tombstone, as the league invites do, so an owner can tell a link existed.
  - 5. The list is readable by the group leader and officers, and not by a member.
  - 6. At most 1000 invites are stored per group including tombstones, matching the league bound, and the oldest tombstone is dropped first.
  - 7. The list states when an invite was last used, to the minute, and not who used it.
  - 8. A test creates six invites and asserts the sixth is refused and the list holds five.
- **Data:** the `group_invites` rows from SOC-1601.
- **API and events:** `GET /api/groups/:id/invites`, `DELETE /api/groups/:id/invites/:inviteId`. Events: `group.invite.revoked` (`new`).
- **UI:** invite list with uses, expiry and a revoke action.
- **Repo placement:** `packages/core/src/groups/invites.ts` (`new`).
- **Dependencies:** SOC-1601, SOC-1603, SOC-105.
- **Acceptance:**
  - [ ] A sixth active invite is refused with the bound named.
  - [ ] A code is shown only at creation.
  - [ ] Tombstones stay for 7 days and are capped at 1000.
  - [ ] A member cannot read the invite list.
- **Test plan:** the six-invite case; a tombstone-window test with a fake clock; a role access test.
- **Sources:** the bounds and the tombstone behaviour are read from `packages/core/src/leagues/invites.ts`; group roles are SOC-105.
- **Baseline:** `[~]` the league invite bounds exist as precedent. `[ ]` no group invite list.
- **Arabic and RTL:** The list mirrors; times use the owner's format and the role names are translated.

### SOC-1603 Revoking an invite, and the tombstone that keeps the link dead

- **Parent / sub-features:** SOC-1602, SOC-1601.
- **What it does:** Revoking an invite kills the link immediately and leaves a tombstone so the same code is never accepted again.
- **Rules and edge cases:**
  - 1. Revocation sets a time and keeps the row, so the digest stays reserved and the code cannot be reissued.
  - 2. A revoked code returns not-found on the join page, with no hint that a group exists.
  - 3. Revocation takes effect on the next request; a join already completed is not undone.
  - 4. A revoked invite cannot be reactivated, and the owner creates a new one with a new code.
  - 5. The tombstone is kept for 7 days, matching the league rule, and then deleted.
  - 6. Revoking one invite does not touch the others, and a test asserts the other four still work.
  - 7. Deleting the group revokes every invite for it in the same action.
  - 8. The revoke action records who revoked it and when, and the record is visible to the leader and officers.
- **Data:** `group_invites.revoked_at`, `revoked_by` (`new` columns).
- **API and events:** `DELETE /api/groups/:id/invites/:inviteId`. Events: `group.invite.revoked` (`new`).
- **UI:** revoke action with a single confirmation line.
- **Repo placement:** `packages/core/src/groups/invites.ts` (`new`).
- **Dependencies:** SOC-1602, SOC-1601.
- **Acceptance:**
  - [ ] A revoked code returns not-found.
  - [ ] A revoked code cannot be reissued.
  - [ ] Other invites keep working.
  - [ ] Group deletion revokes every invite in the same action.
- **Test plan:** a revoke-then-join test; a reissue-refusal test; a sibling-invite test.
- **Sources:** the 7 day tombstone and digest-only storage are read from `packages/core/src/leagues/invites.ts`.
- **Baseline:** `[~]` the league tombstone exists as precedent. `[ ]` no group revocation.
- **Arabic and RTL:** The confirmation line mirrors and the action sits on the reading side.

### SOC-1604 Joining by code, and the code alphabet

- **Parent / sub-features:** SOC-1601, SOC-803.
- **What it does:** A person can join a group by typing a short code, and the code alphabet avoids characters that get confused when read aloud or copied by hand.
- **Rules and edge cases:**
  - 1. The code alphabet omits look-alike characters, following the room code alphabet in `packages/core/src/online/index.ts`, which excludes `0`, `1`, `I`, `L` and `O`.
  - 2. The code length is stated on the join screen and in the invite (`proposal`: 8 characters).
  - 3. Input is case-insensitive and spaces are trimmed, so a pasted code with a trailing space still works.
  - 4. A wrong code returns not-found with no suggestion and no partial match.
  - 5. Repeated wrong entries are rate limited per account and per address, and the limit is stated after it is hit.
  - 6. A valid code joins the person with the role the invite grants, and the role is shown before the join is confirmed.
  - 7. A person already in the group sees that they are already a member instead of an error.
  - 8. A test types each alphabet character and asserts none of the excluded five is accepted.
- **Data:** no new table; joins read `group_invites` and write a membership row.
- **API and events:** `POST /api/groups/join`. Events: `group.joined` (`new`).
- **UI:** join screen with the code field and the role line.
- **Repo placement:** `INVITE_ALPHABET` and the invite state machine in `packages/core/src/groups/invites.ts` (digest-only storage, lifetime bounds).
- **Dependencies:** SOC-1601, SOC-803.
- **Acceptance:**
  - [ ] The alphabet excludes the five look-alike characters.
  - [ ] Input is case-insensitive and trimmed.
  - [ ] A wrong code returns not-found with no suggestion.
  - [ ] The granted role is shown before the join is confirmed.
- **Test plan:** an alphabet test over all characters; a whitespace and case test; a rate limit test.
- **Sources:** the code alphabet is read from `packages/core/src/online/index.ts`; the join rules are our design.
- **Baseline:** `[x]` the room code alphabet exists as precedent. `[ ]` no group join by code.
- **Arabic and RTL:** The code field stays left-to-right inside a mirrored screen; the role line is translated.

### SOC-1605 A join request that needs approval

- **Parent / sub-features:** SOC-1604, SOC-105.
- **What it does:** A group can require approval, and a pending request states what the person will see while they wait.
- **Rules and edge cases:**
  - 1. A group sets approval on or off, and the setting is stated on the invite and the join screen.
  - 2. A pending request gives the person a page that says it is waiting and who decides, and nothing about the group's content.
  - 3. An approver sees the requester's display name, the invite used and the request time, and no other personal data.
  - 4. A request is decided by the leader or an officer, and the decision records who decided and when.
  - 5. A declined request tells the person plainly and does not state a reason unless the approver chose to give one.
  - 6. A request that is never decided expires after a stated period (`proposal`: 14 days) and the person is told.
  - 7. A person with a pending request cannot send a second one to the same group, and the screen says the first is pending.
  - 8. An approved request joins with the role the invite grants, and the approval is not a second role decision.
- **Data:** `group_join_requests` (`new`): id, group_id, user_id, invite_id, state, requested_at, decided_at, decided_by.
- **API and events:** `POST /api/groups/:id/requests`, `POST /api/groups/:id/requests/:requestId/decide`. Events: `group.request.filed`, `group.request.decided` (`new`).
- **UI:** pending page for the requester, request list for approvers.
- **Repo placement:** `packages/core/src/groups/requests.ts` (`new`).
- **Dependencies:** SOC-1604, SOC-105.
- **Acceptance:**
  - [ ] A pending page shows no group content.
  - [ ] A decision records who decided and when.
  - [ ] An undecided request expires and the person is told.
  - [ ] A second request to the same group is refused.
- **Test plan:** a pending-content test; an expiry test with a fake clock; a duplicate-request test.
- **Sources:** our design; group roles are SOC-105 and the invite role is SOC-1601.
- **Baseline:** `[ ]` no join request model.
- **Arabic and RTL:** The pending page and the request list mirror; the display name keeps its own direction.

### SOC-1606 Leaving a group, and what happens to shared work

- **Parent / sub-features:** SOC-105, SOC-1207.
- **What it does:** A person can leave a group at any time, and the app states what they lose access to and what stays theirs.
- **Rules and edge cases:**
  - 1. Leaving removes access to the group's rooms, decks, events and plan shares on the next request.
  - 2. Content the person authored and shared to the group stays in the group, and the screen says so before leaving.
  - 3. A copy the person made for themselves stays theirs, per the copy rule in SOC-1207.
  - 4. Points and badges already earned are unaffected, because they never depended on membership.
  - 5. A leader cannot leave while they are the only leader; the screen asks them to name a successor first.
  - 6. Leaving is one action with a line listing what stays and what goes, and no confirmation dialog beyond it.
  - 7. A person can rejoin only through a new invite or approval, and the group does not remember a previous membership for that purpose.
  - 8. A test asserts that leaving removes access to a group deck but leaves the person's own copy readable.
- **Data:** `group_members.left_at` (`new` column).
- **API and events:** `POST /api/groups/:id/leave`. Events: `group.left` (`new`).
- **UI:** leave action with the stays and goes list.
- **Repo placement:** `packages/core/src/groups/membership.ts` (`new`).
- **Dependencies:** SOC-105, SOC-1207.
- **Acceptance:**
  - [ ] Leaving ends access on the next request.
  - [ ] Authored and shared content stays in the group.
  - [ ] A personal copy stays readable.
  - [ ] The only leader cannot leave without naming a successor.
- **Test plan:** an access-after-leave test; a copy-survives test; a sole-leader test.
- **Sources:** our design; shared decks and copying are SOC-1201..1208 and roles are SOC-105.
- **Baseline:** `[ ]` no leave state.
- **Arabic and RTL:** The stays and goes list mirrors and reads as sentences, not as two unlabelled columns.

### SOC-1607 A group that is full, and the waiting list

- **Parent / sub-features:** SOC-1604, SOC-1605.
- **What it does:** A group can set a member limit, and a person arriving at a full group joins a waiting list rather than being refused with nothing.
- **Rules and edge cases:**
  - 1. The member limit is set per group and is optional; a group with no limit says so.
  - 2. A join at the limit puts the person on a waiting list with their position, and the position is a count of people ahead.
  - 3. A freed place is offered to the first person on the list for a stated window (`proposal`: 48 hours), and the place is released if the offer is not taken.
  - 4. The waiting list is visible to the leader and officers as a count, and to each person as their own position.
  - 5. A person can leave the waiting list in one action and is not notified again for that group.
  - 6. Raising the limit admits people from the list in order, up to the new limit, and the leader is told how many were admitted.
  - 7. A person on the waiting list sees no group content.
  - 8. A test fills a group to its limit and asserts the next join returns a position rather than an error.
- **Data:** `group_waitlist` (`new`): group_id, user_id, joined_at, position, offered_at.
- **API and events:** `POST /api/groups/join` returns joined or queued. Events: `group.waitlisted`, `group.place.offered` (`new`).
- **UI:** position state on the join screen, count in the member list for leaders.
- **Repo placement:** `packages/core/src/groups/waitlist.ts` (`new`).
- **Dependencies:** SOC-1604, SOC-1605.
- **Acceptance:**
  - [ ] A join at the limit returns a position, not an error.
  - [ ] A freed place is offered in order with a stated window.
  - [ ] A waiting person sees no group content.
  - [ ] Raising the limit admits in order and reports the count.
- **Test plan:** a full-group test; an offer-window test with a fake clock; a raise-limit test.
- **Sources:** our design; the waiting pattern follows the room queue in SOC-1301.
- **Baseline:** `[ ]` no member limit and no waitlist.
- **Arabic and RTL:** The position is rendered as a sentence in the user's language and the join screen mirrors.

### SOC-1608 What a new member can see on the first day

- **Parent / sub-features:** SOC-1604, SOC-1605.
- **What it does:** A new member sees a short, accurate statement of what the group contains and what is expected, and no history they did not ask for.
- **Rules and edge cases:**
  - 1. The first screen lists the group's rooms, decks, events and plan shares that are open to members, with counts.
  - 2. It states the group's rules as the leader wrote them, and states plainly when no rules are written.
  - 3. It does not show past messages, past event results or other members' contributions from before the join.
  - 4. It shows the member list with display names and roles, and no contact details.
  - 5. It states what the member's own role allows, in the same words the rights list uses.
  - 6. It offers one action to mute the group's notifications, so joining does not start a stream of alerts.
  - 7. It states that leaving is always available and where the control is.
  - 8. A test asserts the first screen contains no message history for a group with existing messages.
- **Data:** no new table.
- **API and events:** `GET /api/groups/:id/welcome`. No event (`proposal`).
- **UI:** welcome screen shown once after joining.
- **Repo placement:** `packages/core/src/groups/welcome.ts` (`new`).
- **Dependencies:** SOC-1604, SOC-1605, SOC-1606.
- **Acceptance:**
  - [ ] The welcome screen lists open resources with counts.
  - [ ] No pre-join history is shown.
  - [ ] The role rights are stated in the same words as the rights list.
  - [ ] Muting notifications is one action from the screen.
- **Test plan:** a no-history payload test; a rights-words consistency test; a mute-action test.
- **Sources:** our design; roles and rights are SOC-105 and leaving is SOC-1606.
- **Baseline:** `[ ]` no welcome screen.
- **Arabic and RTL:** The welcome screen mirrors; counts use the user's numerals and the rules text keeps its own paragraphs' direction.
