# 21.27 League members and duels

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/leagues/authority.ts` (649 lines, read at lines 39 to 47, 350 to 396 and 534 to 556): `MAX_MEMBERS` 500, `MAX_OPEN_DUELS_PER_MEMBER` 5, `DUEL_LIFETIME_MS` 24 hours, join rejections `already_member`, `blocked`, `league_full`, an empty league always open and its next member becomes founder, duel rejections `self_duel`, `opponent_not_member`, `duel_exists`, `too_many_open_duels`, a duel runtime with open time, expiry and two sides. The leagues engine has bronze to diamond divisions and standings, which exist in the repo. This file states the member and duel rules only, and adds no ranking of learners to any surface.

### SOC-2419 Joining a league

- **Parent / sub-features:** SOC-2301 area 21.
- **What it does:** A join is refused for four named reasons and each is told plainly.
- **Rules and edge cases:**
  - 1. 1. An existing member who joins again is refused with already_member.
  - 2. 2. A blocked handle is refused with blocked and the text does not say who blocked it.
  - 3. 3. A league at 500 members is refused with league_full.
  - 4. 4. An invite only league refuses a join without a valid invite, `[unverified]` code.
  - 5. 5. An empty league is always open and the first member becomes the founder.
  - 6. 6. A refusal is shown in words, never as a code.
  - 7. 7. A refusal changes nothing.
  - 8. 8. A test fills a league to 500 and asserts the 501st gets league_full.
- **Data:** the authority state.
- **API and events:** a join mutation.
- **UI:** a join result line.
- **Repo placement:** `packages/core/src/leagues/authority.ts:393`.
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] The four refusals exist.
  - [ ] Words are shown, not codes.
- **Test plan:** a 501st test; an already-member test; a founder test.
- **Sources:** `packages/core/src/leagues/authority.ts:390` to `:395`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Refusal text is bilingual.

### SOC-2420 Opening a duel

- **Parent / sub-features:** SOC-2419.
- **What it does:** A duel is opened with a member, within limits.
- **Rules and edge cases:**
  - 1. 1. A duel against oneself is refused with self_duel.
  - 2. 2. An opponent who is not a member is refused with opponent_not_member.
  - 3. 3. A duel id that already exists is refused with duel_exists.
  - 4. 4. If either side already has 5 open duels the duel is refused with too_many_open_duels.
  - 5. 5. An opened duel records opening time and an expiry 24 hours later.
  - 6. 6. A duel starts with both sides empty and status open.
  - 7. 7. The prompts are fixed at opening.
  - 8. 8. A test opens six duels for one member and asserts the sixth is refused.
- **Data:** the duel runtime.
- **API and events:** a duel-open mutation.
- **UI:** a new duel form.
- **Repo placement:** `packages/core/src/leagues/authority.ts:534`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] The limit is 5 per side.
  - [ ] Expiry is 24 hours.
- **Test plan:** a sixth-duel test; a self-duel test; an expiry test.
- **Sources:** `packages/core/src/leagues/authority.ts:534` to `:556`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Form and result lines mirror.

### SOC-2421 A duel that expires

- **Parent / sub-features:** SOC-2419.
- **What it does:** An open duel that nobody finishes in 24 hours ends, and the outcome is stated without blame.
- **Rules and edge cases:**
  - 1. 1. A duel past its expiry is no longer open.
  - 2. 2. The expiry is checked from the server time given to the reducer.
  - 3. 3. An expired duel does not count as a loss for a side that never started, `proposal`.
  - 4. 4. Both sides are told once.
  - 5. 5. An expired duel frees a slot for the open duel limit.
  - 6. 6. Time is taken from the authority, not from the device clock.
  - 7. 7. A device with a wrong clock does not extend a duel.
  - 8. 8. A test opens a duel, advances 24 hours and asserts it is closed and the slot is free.
- **Data:** the duel status.
- **API and events:** none new.
- **UI:** an expired notice.
- **Repo placement:** `packages/core/src/leagues/authority.ts`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] Expired duels free a slot.
  - [ ] No blame is shown.
- **Test plan:** an expiry test; a slot test; a clock test.
- **Sources:** `packages/core/src/leagues/authority.ts:43`.
- **Baseline:** `[~]` the lifetime exists, expiry handling is `[unverified]`.
- **Arabic and RTL:** Times use the user's numerals.

### SOC-2422 Blocking in a league

- **Parent / sub-features:** SOC-2419.
- **What it does:** A league keeps a blocked list and a blocked handle cannot join.
- **Rules and edge cases:**
  - 1. 1. The state holds a blocked list.
  - 2. 2. A blocked handle that tries to join is refused with blocked.
  - 3. 3. Blocking a current member removes them, `[unverified]`.
  - 4. 4. The blocked handle sees only that they cannot join.
  - 5. 5. The list is visible to the league owner only.
  - 6. 6. A block can be lifted.
  - 7. 7. A block never reveals the reason to others.
  - 8. 8. A test blocks a handle and asserts the refusal.
- **Data:** `blocked` in the authority state.
- **API and events:** block and unblock mutations `[unverified]`.
- **UI:** a blocked list for the owner.
- **Repo placement:** `packages/core/src/leagues/authority.ts:392`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] Blocked handles cannot join.
  - [ ] The list is owner only.
- **Test plan:** a join-refusal test; a lift test; an owner-only test.
- **Sources:** `packages/core/src/leagues/authority.ts:392`.
- **Baseline:** `[~]` the list is read in the join path, management mutations `[unverified]`.
- **Arabic and RTL:** The owner view mirrors.

### SOC-2423 The founder of an empty league

- **Parent / sub-features:** SOC-2419.
- **What it does:** The first member of an empty league becomes founder and the rule is stated.
- **Rules and edge cases:**
  - 1. 1. An empty league is open even if invite only.
  - 2. 2. The first member becomes founder.
  - 3. 3. The founder's powers are listed in the help `[unverified]`.
  - 4. 4. A founder who leaves is handled by a stated rule, `proposal`: the longest member is promoted.
  - 5. 5. A league never stays without a founder while it has members.
  - 6. 6. The founder is shown by handle only.
  - 7. 7. A founder cannot be removed by another member.
  - 8. 8. A test creates an invite only league and asserts the first join succeeds as founder.
- **Data:** the founder field.
- **API and events:** none new.
- **UI:** a founder badge, a badge in words and not a rank.
- **Repo placement:** `packages/core/src/leagues/authority.ts:396`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] The first member is founder.
  - [ ] A founder leaving promotes someone.
- **Test plan:** a first-join test; a founder-leaves test; a no-removal test.
- **Sources:** `packages/core/src/leagues/authority.ts:395`.
- **Baseline:** `[~]` the rule is stated in a code comment, the leave rule is `[ ]`.
- **Arabic and RTL:** The badge text is bilingual.

### SOC-2424 Division tiers are not a ranking of people

- **Parent / sub-features:** SOC-2419.
- **What it does:** The tier names exist in the engine and the spec limits how they are shown.
- **Rules and edge cases:**
  - 1. 1. The engine has five tiers: bronze, silver, gold, platinum, diamond.
  - 2. 2. A tier is a group a player sits in during a round, not a score.
  - 3. 3. No surface shows a numeric position among all learners.
  - 4. 4. Standings inside a division are visible to its members only, if shown at all, `proposal`.
  - 5. 5. A player can hide their own standing.
  - 6. 6. Tier names are not used on shared recaps.
  - 7. 7. No tier is tied to money or a reward of value.
  - 8. 8. A test lists all screens' fields for a position among all learners and asserts none.
- **Data:** none.
- **API and events:** none.
- **UI:** none, a constraint.
- **Repo placement:** `packages/core/src/leagues/engine.ts:15`.
- **Dependencies:** SOC-2419.
- **Acceptance:**
  - [ ] No global position is shown.
  - [ ] A player can hide standing.
- **Test plan:** a no-global-position test; a hide test; a recap test.
- **Sources:** `packages/core/src/leagues/engine.ts:15` and `:145`.
- **Baseline:** `[~]` standings function exists, so the display rules are `[ ]` and are a spec constraint.
- **Arabic and RTL:** Tier names have Arabic words, a gap.
