# 21.28 Study guilds

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/guilds/index.ts` (re-exported by `guilds.ts`): `guildRoleSchema` leader, officer, member; `guildSchema` with a name of 2 to 30 characters, a tag of 2 to 6, a description up to 200, `totalXp`, `level`, an avatar emoji; `GUILD_LEVEL_MILESTONES` six levels from 0 to 30000 pooled XP with titles and an XP bonus percent (0, 2, 5, 8, 12, 15); `calculateGuildLevel(totalXp)`. The guild is a small group sharing a pooled total, not a ranking. XP is a game number with no money value. The titles and bonus percent exist in the code, and the spec limits how they show.

### SOC-2425 A guild has a name, a tag and roles

- **Parent / sub-features:** SOC-2301 area 21.
- **What it does:** A guild is a small named group with three roles.
- **Rules and edge cases:**
  - 1. 1. The name is 2 to 30 characters and the tag is 2 to 6.
  - 2. 2. The description is up to 200 characters.
  - 3. 3. Roles are leader, officer and member.
  - 4. 4. A guild always has one leader.
  - 5. 5. A name that is an email or phone number shape is refused, `proposal`.
  - 6. 6. Names are not unique, and the tag plus an id tells guilds apart.
  - 7. 7. A guild shows member handles only, never real names.
  - 8. 8. A test creates guilds with names of 1, 2, 30 and 31 characters and asserts the two refusals.
- **Data:** the guild row.
- **API and events:** none new. Events: `guild.created` (`new`).
- **UI:** a guild page.
- **Repo placement:** `packages/core/src/guilds/index.ts:14`.
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] Length limits hold.
  - [ ] One leader always exists.
- **Test plan:** a length test; a leader test; a handle test.
- **Sources:** `packages/core/src/guilds/index.ts:11` and `:14`.
- **Baseline:** `[x]` the schema exists, the leader rule is `[unverified]`.
- **Arabic and RTL:** Names can be Arabic and are shown isolated.

### SOC-2426 Pooled XP and guild level

- **Parent / sub-features:** SOC-2425.
- **What it does:** The guild level follows total pooled XP through six fixed steps.
- **Rules and edge cases:**
  - 1. 1. Levels start at 0, 1000, 3500, 8000, 16000 and 30000 XP.
  - 2. 2. `calculateGuildLevel` returns the highest milestone reached.
  - 3. 3. Exactly at a threshold the new level applies.
  - 4. 4. A negative total gives level 1.
  - 5. 5. The guild page shows the pool total and the next step.
  - 6. 6. The page never shows who gave the most XP.
  - 7. 7. A member who leaves does not take XP out of the pool, `proposal`.
  - 8. 8. A test uses 0, 999, 1000, 3499, 3500 and 30000 and asserts levels 1, 1, 2, 2, 3, 6.
- **Data:** `totalXp` on the guild.
- **API and events:** none.
- **UI:** a level line and a next step.
- **Repo placement:** `packages/core/src/guilds/index.ts:32` and `:44`.
- **Dependencies:** SOC-2425.
- **Acceptance:**
  - [ ] Thresholds are exact.
  - [ ] No per-member ranking is shown.
- **Test plan:** a threshold test; a negative test; a no-ranking test.
- **Sources:** `packages/core/src/guilds/index.ts:32`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** XP numbers use the user's numerals.

### SOC-2427 The XP bonus percent

- **Parent / sub-features:** SOC-2425.
- **What it does:** A guild level carries a bonus percent, and the spec states what it may touch.
- **Rules and edge cases:**
  - 1. 1. Bonuses are 0, 2, 5, 8, 12 and 15 percent by level.
  - 2. 2. A finding: the code names the percent as an XP bonus, and no consumer was found by a search of `packages/core/src` for the field, `[unverified]`.
  - 3. 3. A bonus applies to XP only, never to review scheduling or card intervals.
  - 4. 4. A bonus never affects marks, certificates or course completion.
  - 5. 5. A bonus has no money value.
  - 6. 6. The bonus is shown with what it changes in words.
  - 7. 7. A learner can opt out of bonus XP, `proposal`.
  - 8. 8. A test asserts that scheduling output is identical with and without a guild bonus.
- **Data:** none.
- **API and events:** none.
- **UI:** a bonus line.
- **Repo placement:** `packages/core/src/guilds/index.ts:32`.
- **Dependencies:** SOC-2425.
- **Acceptance:**
  - [ ] Scheduling is unaffected.
  - [ ] The bonus is explained.
- **Test plan:** a scheduling test; a no-money test; an opt-out test.
- **Sources:** `packages/core/src/guilds/index.ts:26` to `:36`.
- **Baseline:** `[~]` the field exists, use is `[unverified]`.
- **Arabic and RTL:** The line is bilingual.

### SOC-2428 Leaving and joining a guild

- **Parent / sub-features:** SOC-2425.
- **What it does:** A learner joins and leaves freely and nothing is lost.
- **Rules and edge cases:**
  - 1. 1. A learner is in at most one guild at a time, `proposal`.
  - 2. 2. Joining needs an invite or the leader's accept, `[unverified]`.
  - 3. 3. Leaving is one action with a one line confirm.
  - 4. 4. Leaving keeps the learner's own XP and badges.
  - 5. 5. A leader who leaves hands over the role first, or the oldest officer is promoted.
  - 6. 6. The guild is told only that a member left, with the handle.
  - 7. 7. A removed member sees a neutral message and no reason.
  - 8. 8. A test leaves as the leader and asserts a new leader exists.
- **Data:** a membership row.
- **API and events:** none new. Events: `guild.left` (`new`).
- **UI:** leave and invite actions.
- **Repo placement:** `packages/core/src/guilds/index.ts`.
- **Dependencies:** SOC-2425.
- **Acceptance:**
  - [ ] Own XP is kept.
  - [ ] A leader always exists.
- **Test plan:** a leave test; a leader-leave test; a removal-message test.
- **Sources:** `packages/core/src/guilds/index.ts:11`.
- **Baseline:** `[ ]` no membership flow read.
- **Arabic and RTL:** Messages are bilingual.

### SOC-2429 What a guild can see of a member

- **Parent / sub-features:** SOC-2425.
- **What it does:** Guild members see a handle and a shared total, and nothing about study content.
- **Rules and edge cases:**
  - 1. 1. Members see handles and roles.
  - 2. 2. Members see pooled XP and the level.
  - 3. 3. Members never see decks, cards, answers, times or locations.
  - 4. 4. Members never see another member's streak or accuracy.
  - 5. 5. A member can hide their handle behind an alias set inside the guild.
  - 6. 6. Officers cannot see more than members.
  - 7. 7. A leader cannot export member data.
  - 8. 8. A test fetches the guild view as an officer and asserts no study field.
- **Data:** none new.
- **API and events:** none.
- **UI:** a members list.
- **Repo placement:** `packages/core/src/guilds/index.ts`.
- **Dependencies:** SOC-2425.
- **Acceptance:**
  - [ ] No study data is visible.
  - [ ] Officers see no more.
- **Test plan:** a field-list test; an alias test; an export test.
- **Sources:** `packages/core/src/guilds/index.ts:14`.
- **Baseline:** `[ ]` no view found, by constraint.
- **Arabic and RTL:** The list mirrors.

### SOC-2430 Guilds without a server

- **Parent / sub-features:** SOC-2425.
- **What it does:** The spec states what runs on the device and what needs a service.
- **Rules and edge cases:**
  - 1. 1. The level and XP math runs on the device.
  - 2. 2. Pooling XP across devices needs an authority such as the league authority, `[unverified]` that guilds use it.
  - 3. 3. A guild that cannot reach its authority shows the last known total with its age.
  - 4. 4. No guild feature needs a paid service.
  - 5. 5. Offline actions queue the way league actions do.
  - 6. 6. A guild never blocks the learner's own study.
  - 7. 7. The totals are eventually the same on every device, with no ranking of devices.
  - 8. 8. A test goes offline and asserts the last total and its age are shown.
- **Data:** a cached total with its time.
- **API and events:** `[unverified]` authority route.
- **UI:** an age line.
- **Repo placement:** `packages/core/src/guilds/index.ts`.
- **Dependencies:** SOC-2425.
- **Acceptance:**
  - [ ] The last total is shown with its age.
  - [ ] Study never blocks.
- **Test plan:** an offline test; an age test; a no-block test.
- **Sources:** `packages/core/src/guilds/index.ts:1`.
- **Baseline:** `[ ]` sync not read.
- **Arabic and RTL:** The age line mirrors.
