# 09.143 Raid combat rules

Repo facts checked at commit 37105ab by reading the attack, ping and broadcast code in apps/worker/src/boss-raid.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1460 Attack damage

- **Parent / sub-features:** parent COL-010, children COL-1460.1 to COL-1460.2
- **What it does:** Pins how damage is read from an attack.
- **Rules and edge cases:**
  1. The damage is read as a number.
  2. A missing, zero or non number value becomes 10.
  3. The result is kept between 1 and 100.
  4. A negative number becomes 1.
  5. A decimal is kept as a decimal (no rounding in the code read).
  6. A test asserts 0 gives 10 and 500 gives 100.
- **Data:** none.
- **API and events:** attack frame.
- **UI:** an attack button.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Clamp 1 to 100.
  - [ ] Zero means 10.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts uses Math.min(100, Math.max(1, Number(x) || 10)).
- **Arabic and RTL:** Numbers follow the locale.

### COL-1461 Who may attack

- **Parent / sub-features:** parent COL-1460, children COL-1461.1 to COL-1461.2
- **What it does:** States the attack conditions.
- **Rules and edge cases:**
  1. The socket must belong to a joined member.
  2. The raid status must be fighting.
  3. Otherwise the frame is ignored with no reply.
  4. A member who is not alive is not checked in the code read.
  5. The damage is trusted as sent, up to 100 per frame (proposal: tie it to reviewed cards).
  6. A test asserts that an attack before joining is ignored.
- **Data:** member damageDealt.
- **API and events:** attack frame.
- **UI:** an attack that needs a joined state.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1460
- **Acceptance:**
  - [ ] Joined only.
  - [ ] Trust noted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] boss-raid.ts checks member and status; no link to real card reviews.
- **Arabic and RTL:** None.

### COL-1462 Boss health and victory

- **Parent / sub-features:** parent COL-1460, children COL-1462.1 to COL-1462.2
- **What it does:** States how the fight ends.
- **Rules and edge cases:**
  1. Damage lowers the boss health and adds to the member's total.
  2. The boss health never goes under 0.
  3. At 0 the status becomes victory and a victory line is added to the log.
  4. After victory attacks are ignored.
  5. Nothing in the code lowers the party health or sets defeat.
  6. A test asserts that a final hit sets victory.
- **Data:** bossHp, status.
- **API and events:** state frame.
- **UI:** a victory screen.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1460
- **Acceptance:**
  - [ ] Floor 0.
  - [ ] No defeat path.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts ends in victory; defeat has no code path.
- **Arabic and RTL:** The victory line holds an emoji and English text.

### COL-1463 Combat log

- **Parent / sub-features:** parent COL-1460, children COL-1463.1 to COL-1463.2
- **What it does:** Pins the log rules.
- **Rules and edge cases:**
  1. Each hit adds one line with the alias, the damage and the boss name.
  2. The log keeps the last 25 lines.
  3. New raids start with one welcome line.
  4. Lines are plain text with the alias inside.
  5. The log is saved with the raid.
  6. A test asserts that the 26th line drops the first.
- **Data:** combatLog.
- **API and events:** state frame.
- **UI:** a log list that scrolls.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1460
- **Acceptance:**
  - [ ] 25 lines.
  - [ ] Alias in line.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts slices to the last 25.
- **Arabic and RTL:** Log lines are English; a translated log is a proposal.

### COL-1464 State broadcast

- **Parent / sub-features:** parent COL-1460, children COL-1464.1 to COL-1464.2
- **What it does:** States who hears about changes.
- **Rules and edge cases:**
  1. Every change is saved first and then sent to every open socket.
  2. The message is type state with the whole raid.
  3. A socket that fails to send is skipped.
  4. A ping gets a pong.
  5. Frames of any other type are ignored.
  6. A test asserts that all sockets get the same state.
- **Data:** raid in storage.
- **API and events:** state, pong.
- **UI:** a live health bar.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1460
- **Acceptance:**
  - [ ] Save then send.
  - [ ] Whole state.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts persistAndBroadcast does this.
- **Arabic and RTL:** None.

### COL-1465 Bad frames are silent

- **Parent / sub-features:** parent COL-1460, children COL-1465.1 to COL-1465.2
- **What it does:** States what a broken frame does.
- **Rules and edge cases:**
  1. A frame that is not JSON is ignored with no reply.
  2. A frame with an unknown type is ignored.
  3. Only join refusals send an error frame.
  4. A failed attack is silent.
  5. The client must track its own state from the state frames.
  6. A test asserts that broken JSON keeps the socket open.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** COL-1460
- **Acceptance:**
  - [ ] Silent ignore.
  - [ ] Join errors only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts catches parse errors and ignores them.
- **Arabic and RTL:** None.
