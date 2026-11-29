# 11.20 Teams inside a workspace

A team is a named group of members used to grant access in one step. These entries cover how a team is created, how it grants, and what happens when it changes.

### PRM-240 A team is a grant subject, not a role

- **Parent / sub-features:** children PRM-241 (grants), PRM-243 (conflicts), PRM-246 (deletion)
- **What it does:** A team carries no role of its own; it is a set of people that a grant can point at, so joining a team never changes what a person can do by itself.
- **Rules and edge cases:**
  - 1. A team has a name, a workspace, members and an owner, and no role field.
  - 2. A grant can name a team as its subject, and the effective access of a person is the union of their direct grants and the grants on teams they belong to.
  - 3. Adding a person to a team gives them whatever the team already has, which the add dialog states with the count of items the team can reach.
  - 4. A team never grants a capability the person's role does not allow, so the role check still runs first (PRM-004).
  - 5. A team is scoped to one workspace and cannot span two, since a cross-workspace team would need a second permission model.
  - 6. Teams are not principals in the audit log; the events name the person and the team as the reason.
- **Data:** `teams` (new): `id`, `workspace_id`, `name`, `owner_id`, `created_at`; `team_members` (new): `team_id`, `person_id`.
- **API and events:** `POST /api/workspaces/:id/teams`; audit `team.created`, `team.member_added`.
- **UI:** A teams page listing members and the items the team can reach.
- **Repo placement:** `packages/core/src/teams/index.ts` (new), `apps/web/src/app/(admin)/teams/` (new).
- **Dependencies:** PRM-008, PRM-004, PRM-007.
- **Acceptance:**
  - [ ] A team has no role.
  - [ ] Access is the union of direct and team grants.
  - [ ] Adding a person shows the reach.
  - [ ] The role check still runs first.
  - [ ] Teams are workspace scoped.
  - [ ] Audit names the person and the team.
- **Test plan:** integration test on the union, manual script (add a person to a team with a grant).
- **Sources:** our design; the group principal in PRM-008 is the actor kind this entry gives a lifecycle to.
- **Baseline:** `[ ]` no teams table.
- **Arabic and RTL:** The reach count uses the Arabic plural form and the team name is as authored.

### PRM-241 Who can create and change a team

- **Parent / sub-features:** children PRM-241.1 (create), PRM-241.2 (manage), PRM-241.3 (owner)
- **What it does:** An admin creates a team and the team has one owner who manages its members, and an admin can take over a team whose owner is gone.
- **Rules and edge cases:**
  - 1. Creation requires the admin role or higher, and the creator becomes the team owner.
  - 2. The team owner can add and remove members, and cannot grant the team access to anything; grants are made by whoever owns the item.
  - 3. An admin can change the team owner, and the change is audited with the previous owner.
  - 4. A team with no owner is flagged on the teams page, and an admin can assign one; nothing else about the team changes meanwhile.
  - 5. A member can leave a team they are in, and leaving removes the access the team gave them at the next request.
  - 6. A guest cannot be a team member, since a team grant would widen a guest beyond their grant scope (PRM-151).
- **Data:** `teams.owner_id`, `team_members`.
- **API and events:** `PATCH /api/teams/:id`, `POST /api/teams/:id/leave`; audit `team.owner_changed`, `team.member_removed`.
- **UI:** The team page with the member list and the owner.
- **Repo placement:** `packages/core/src/teams/index.ts`, `apps/web/src/app/(admin)/teams/`.
- **Dependencies:** PRM-240, PRM-103, PRM-151.
- **Acceptance:**
  - [ ] Creation needs admin.
  - [ ] The owner manages members only.
  - [ ] Owner changes are audited.
  - [ ] Ownerless teams are flagged and fixable.
  - [ ] Leaving takes effect at the next request.
  - [ ] Guests cannot join.
- **Test plan:** integration test per rule, manual script (change a team owner).
- **Sources:** our design.
- **Baseline:** `[ ]` no team ownership.
- **Arabic and RTL:** The ownerless flag is one Arabic word next to the team name.

### PRM-242 Adding many people at once

- **Parent / sub-features:** children PRM-242.1 (input), PRM-242.2 (result), PRM-242.3 (limits)
- **What it does:** A team owner can add people from a pasted list, and the result names who was added, who was already in and who does not exist.
- **Rules and edge cases:**
  - 1. The input accepts one address or handle per line, up to 200 lines per submission.
  - 2. The result has three groups: added, already members, and not found, with counts for each.
  - 3. An address that matches a person outside the workspace is listed as not found, without revealing whether the account exists (PRM-085).
  - 4. The add is a single transaction per person, so a failure on one line does not roll back the others.
  - 5. The submission is rate limited per team per hour (PRM-161) with a limit of 10 submissions.
  - 6. Each added person gets one notification naming the team, and people already in get none.
- **Data:** `team_members`.
- **API and events:** `POST /api/teams/:id/members/bulk`; audit `team.member_added` per person.
- **UI:** The paste area and the three-group result.
- **Repo placement:** `apps/web/src/app/(admin)/teams/`, `packages/core/src/teams/bulk.ts` (new).
- **Dependencies:** PRM-241, PRM-085, PRM-168.
- **Acceptance:**
  - [ ] Up to 200 lines per submission.
  - [ ] Three result groups with counts.
  - [ ] Non-members read as not found.
  - [ ] Per-person transactions.
  - [ ] 10 submissions per hour.
  - [ ] One notification per added person.
- **Test plan:** integration test with a mixed list, manual script (paste 50 lines).
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk add.
- **Arabic and RTL:** The three group headings are Arabic and the entries are as pasted.

### PRM-243 A direct grant and a team grant conflict

- **Parent / sub-features:** children PRM-243.1 (union), PRM-243.2 (deny), PRM-243.3 (display)
- **What it does:** A person with a direct grant and a team grant gets the union, and an explicit deny on either path wins over both.
- **Rules and edge cases:**
  - 1. The union is computed from the person's direct grants and every team grant for teams they belong to.
  - 2. An explicit deny attached to the person wins over a team grant, and an explicit deny attached to a team wins over a direct grant, per PRM-006.
  - 3. The item's share dialog shows both sources for each person: direct, or the team name.
  - 4. Removing a person from a team does not remove their direct grants, and the dialog says which grants survive.
  - 5. A team grant that duplicates a direct grant is shown once, with both sources listed.
  - 6. The effective access panel uses the same resolver as the API, so a displayed value cannot differ from an enforced one.
- **Data:** no new table.
- **API and events:** the resolver returns sources alongside the decision.
- **UI:** The share dialog with a source column.
- **Repo placement:** `packages/core/src/permissions/index.ts`, `apps/web/src/app/(app)/items/[id]/share/`.
- **Dependencies:** PRM-240, PRM-006, PRM-148.
- **Acceptance:**
  - [ ] The union is computed from both paths.
  - [ ] Denies win on either path.
  - [ ] Sources are shown per person.
  - [ ] Removal states which grants survive.
  - [ ] Duplicates show once with both sources.
  - [ ] The panel uses the enforcement resolver.
- **Test plan:** table-driven unit tests over the four combinations, manual script (read the share dialog).
- **Sources:** our design.
- **Baseline:** `[ ]` no team grants.
- **Arabic and RTL:** Source labels are two fixed Arabic words and the team name is as authored.

### PRM-244 Team grants and item moves

- **Parent / sub-features:** children PRM-244.1 (move), PRM-244.2 (widen), PRM-244.3 (check)
- **What it does:** Moving an item into a team-shared parent does not silently give the team access to the moved item beyond what the move dialog states.
- **Rules and edge cases:**
  - 1. The move dialog lists every team and person that will gain access as a result, by name.
  - 2. Confirming the move is what grants access; nothing is granted at the moment the item is dropped.
  - 3. A move that would widen access for more than 20 people or 5 teams requires a second confirmation.
  - 4. The mover must have share rights on the item, since the move is a grant in effect.
  - 5. A move into a parent whose sharing is off grants nobody and the dialog says so.
  - 6. The move writes one audit event per grant created, plus the move event.
- **Data:** no new table.
- **API and events:** the move route computes the delta and requires confirmation; audit `item.moved`, `grant.created`.
- **UI:** The delta list in the move dialog.
- **Repo placement:** `apps/web/src/app/(app)/items/`, `packages/core/src/permissions/move.ts` (new).
- **Dependencies:** PRM-015, PRM-243, PRM-027.
- **Acceptance:**
  - [ ] The delta is listed by name.
  - [ ] Confirmation grants.
  - [ ] Large deltas need a second confirmation.
  - [ ] Share rights are required.
  - [ ] Unshared parents grant nobody and say so.
  - [ ] One audit event per grant.
- **Test plan:** integration test on the delta, manual script (move an item into a team-shared parent).
- **Sources:** our design.
- **Baseline:** `[ ]` moves inherit silently today.
- **Arabic and RTL:** The delta list shows names as authored with Arabic count headings.

### PRM-245 Teams and the member list

- **Parent / sub-features:** children PRM-245.1 (visibility), PRM-245.2 (counts), PRM-245.3 (no export)
- **What it does:** A team's membership is visible to workspace members as a name and a count, and the individual list is visible to the team owner and admins.
- **Rules and edge cases:**
  - 1. Every member sees the team name and the member count in the share dialog and on the teams page.
  - 2. The individual member list is visible to the team owner, workspace admins and owners.
  - 3. A member can see which teams they belong to, in their own profile.
  - 4. A member cannot see which teams another person belongs to, except through an item's source column where the team name appears.
  - 5. The teams page offers no export, since a team list is a small piece of the member directory and the directory export already covers it (PRM-115).
  - 6. A guest sees no team names at all, per PRM-151.
- **Data:** no new table.
- **API and events:** the teams route filters fields by role.
- **UI:** The teams page and the profile section.
- **Repo placement:** `apps/web/src/app/(admin)/teams/`, `apps/web/src/app/(settings)/profile/`.
- **Dependencies:** PRM-240, PRM-115, PRM-151.
- **Acceptance:**
  - [ ] Names and counts are visible to all members.
  - [ ] Member lists are limited to three roles.
  - [ ] A person sees their own teams.
  - [ ] Other people's teams are not listed.
  - [ ] No team export.
  - [ ] Guests see no team names.
- **Test plan:** integration test per role, manual script (read the teams page as a member).
- **Sources:** our design.
- **Baseline:** `[ ]` no teams.
- **Arabic and RTL:** Counts use the Arabic plural form and the profile section heading is one word.

### PRM-246 Deleting a team

- **Parent / sub-features:** children PRM-246.1 (effect), PRM-246.2 (confirm), PRM-246.3 (record)
- **What it does:** Deleting a team removes the access it gave and nothing else, and the confirmation lists what will be lost.
- **Rules and edge cases:**
  - 1. Deletion removes the team, its memberships and its grants, and the item access those grants gave.
  - 2. The confirmation lists the item count the team could reach and the member count.
  - 3. A person who had access only through the team loses it at the next request, and the notice says so.
  - 4. A direct grant held by a former team member survives, and the notice says that too.
  - 5. Deletion is refused while the team is the only source of access for an item whose owner is gone, with a sentence naming the items.
  - 6. The record names the actor, the counts and the time, and it is kept per PRM-116.
- **Data:** `teams`, `team_members`, `grants`.
- **API and events:** `DELETE /api/teams/:id`; audit `team.deleted`.
- **UI:** The confirmation with the two counts.
- **Repo placement:** `packages/core/src/teams/index.ts`, `apps/web/src/app/(admin)/teams/`.
- **Dependencies:** PRM-240, PRM-199, PRM-116.
- **Acceptance:**
  - [ ] Deletion removes the team, memberships and grants.
  - [ ] Two counts are shown.
  - [ ] The notice explains the loss.
  - [ ] Direct grants survive and are stated.
  - [ ] Orphan-risk deletion is refused.
  - [ ] The record is kept per the retention rule.
- **Test plan:** integration test on the refusal case, manual script (delete a team with grants).
- **Sources:** our design.
- **Baseline:** `[ ]` no deletion path.
- **Arabic and RTL:** The refusal sentence names the item count with the Arabic plural form.

### PRM-247 Teams and audit attribution

- **Parent / sub-features:** children PRM-247.1 (actor), PRM-247.2 (reason), PRM-247.3 (filter)
- **What it does:** An action taken because of team membership names the person as the actor and the team as the reason, so the log answers both questions.
- **Rules and edge cases:**
  - 1. The actor is always the person, since a team cannot act.
  - 2. The event carries a `via_team_id` field when the access came only through a team, and omits it when a direct grant also applied.
  - 3. The field is an id, not a name, so a renamed team does not rewrite history.
  - 4. The audit filter accepts a team id and returns the actions taken under it.
  - 5. Deleting a team does not remove the field from old events, and the filter then shows the events with a note that the team is gone.
  - 6. A test asserts that an action by a team member with a direct grant has no `via_team_id`.
- **Data:** `audit_events.via_team_id` (new column), added by a new migration, number assigned at implementation.
- **API and events:** the audit writer sets the field; `GET /api/audit?via_team=`.
- **UI:** The event detail shows the team name with a gone note when deleted.
- **Repo placement:** `packages/core/src/audit/write.ts`, `apps/web/src/app/(admin)/audit/`.
- **Dependencies:** PRM-243, PRM-044, PRM-042.
- **Acceptance:**
  - [ ] The actor is the person.
  - [ ] The field appears only for team-only access.
  - [ ] It stores an id.
  - [ ] The filter accepts a team id.
  - [ ] Old events keep the field after deletion.
  - [ ] The direct-grant test exists.
- **Test plan:** the attribution test in CI, manual script (filter the log by team).
- **Sources:** our design.
- **Baseline:** `[ ]` no team attribution.
- **Arabic and RTL:** The gone note is one Arabic word after the team name.

### PRM-248 A team is not a security boundary

- **Parent / sub-features:** children PRM-248.1 (statement), PRM-248.2 (copy), PRM-248.3 (review)
- **What it does:** The product says plainly that a team groups access and does not isolate anything, so nobody treats team membership as a boundary between groups of people.
- **Rules and edge cases:**
  - 1. Anyone who can read an item can read it regardless of team, so a team is not a wall between departments.
  - 2. The teams page carries one line saying this, in the same words in both languages.
  - 3. A workspace that needs isolation between groups uses separate workspaces, and the line points at that.
  - 4. No copy anywhere says a team is private, closed or isolated.
  - 5. The line is reviewed with ENC-089 style rules for security claims.
  - 6. A support script answer exists for the common question, and it says the same thing.
- **Data:** no table.
- **API and events:** none.
- **UI:** The line on the teams page.
- **Repo placement:** `apps/web/src/app/(admin)/teams/`, `apps/web/src/i18n/`.
- **Dependencies:** PRM-240, PRM-151, PRM-089.
- **Acceptance:**
  - [ ] The line exists in both languages.
  - [ ] It points at separate workspaces.
  - [ ] Four forbidden words are absent from copy.
  - [ ] The review is part of the security copy check.
  - [ ] The support answer matches.
  - [ ] The statement is true of the resolver.
- **Test plan:** catalog grep for the forbidden words, manual script (read the teams page).
- **Sources:** our design.
- **Baseline:** `[ ]` no teams module exists in `packages/core/src/` (verified).
- **Arabic and RTL:** The line is one Arabic sentence kept under 110 characters.

### PRM-249 Removing a team member and their content

- **Parent / sub-features:** children PRM-249.1 (content), PRM-249.2 (grants), PRM-249.3 (notice)
- **What it does:** Removing a person from a team leaves their content and their direct grants alone and only removes what the team gave them.
- **Rules and edge cases:**
  - 1. Content authorship is unchanged and no reassignment happens, since removal from a team is not removal from the workspace.
  - 2. Direct grants survive, and the notice names how many remain.
  - 3. Access that came only through the team ends at the next request.
  - 4. Open editors show a read-only state on the next request rather than a silent failure.
  - 5. The person gets one notice naming the team, and the team owner sees the removal in the team history.
  - 6. A bulk removal from a team sends one notice per person, not one per item.
- **Data:** no new table.
- **API and events:** `DELETE /api/teams/:id/members/:personId`; audit `team.member_removed`.
- **UI:** The team member list with a remove action.
- **Repo placement:** `packages/core/src/teams/index.ts`, `apps/web/src/app/(admin)/teams/`.
- **Dependencies:** PRM-243, PRM-103, PRM-183.
- **Acceptance:**
  - [ ] No reassignment.
  - [ ] Direct grants survive with a count.
  - [ ] Team-only access ends at the next request.
  - [ ] Open editors go read-only.
  - [ ] One notice naming the team.
  - [ ] Bulk removal sends one notice per person.
- **Test plan:** integration test on the open editor case, manual script (remove a member with a direct grant).
- **Sources:** our design.
- **Baseline:** `[ ]` no team removal.
- **Arabic and RTL:** The notice names the team as authored and the count uses the Arabic plural form.
