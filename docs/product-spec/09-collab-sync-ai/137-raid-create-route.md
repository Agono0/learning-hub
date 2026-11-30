# 09.137 Raid create route

Repo facts checked at commit 37105ab by reading apps/worker/src/index.ts (raids/create, raids/:id/ws). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1400 Creating a boss raid

- **Parent / sub-features:** parent COL-010, children COL-1400.1 to COL-1400.2
- **What it does:** Pins what the raid create route does.
- **Rules and edge cases:**
  1. The route is POST /api/v1/raids/create.
  2. If the worker has no raid binding, the reply is 503 with Boss raids are not enabled on this worker.
  3. The body is read as JSON; an unreadable body is treated as empty.
  4. The raid id is raid_ plus the time and four random characters.
  5. The reply holds ok true, the raid id and the raid's own init data.
  6. A test asserts the 503 when off.
- **Data:** Raid state is created in the raid object.
- **API and events:** POST /api/v1/raids/create.
- **UI:** a start raid button.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Id returned.
  - [ ] 503 when off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts handles this route as described.
- **Arabic and RTL:** The id is not translated.

### COL-1401 Boss choice

- **Parent / sub-features:** parent COL-1400, children COL-1401.1 to COL-1401.2
- **What it does:** Pins the bossKey rule.
- **Rules and edge cases:**
  1. A missing bossKey becomes chronos.
  2. A given bossKey must be an own key of the boss roster.
  3. An unknown key gives 400 with Unknown bossKey.
  4. A non text key such as a number is also unknown.
  5. Inherited names such as constructor are refused, since the check uses own keys.
  6. A test asserts that constructor gives 400.
- **Data:** none.
- **API and events:** bossKey in the body.
- **UI:** a boss picker.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Default chronos.
  - [ ] Own keys only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts uses isOwnBossKey and the default.
- **Arabic and RTL:** Boss names are translated by the client.

### COL-1402 Raid strength at creation

- **Parent / sub-features:** parent COL-1400, children COL-1402.1 to COL-1402.2
- **What it does:** Pins the starting numbers.
- **Rules and edge cases:**
  1. The boss health is twice the roster's maximum for that boss.
  2. The party health is 500 and its maximum 500.
  3. The status is waiting.
  4. The boss name and key come from the roster, not from the request.
  5. A client cannot set the health.
  6. A test asserts that a body with bossHp is ignored.
- **Data:** initial raid state.
- **API and events:** init call.
- **UI:** a health bar at full.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Doubled.
  - [ ] Client ignored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts builds the init body from the roster.
- **Arabic and RTL:** Numbers follow the locale.

### COL-1403 Raid id shape in routes

- **Parent / sub-features:** parent COL-1400, children COL-1403.1 to COL-1403.2
- **What it does:** Pins which ids the raid ws route accepts.
- **Rules and edge cases:**
  1. The ws route accepts letters, digits, underscore and hyphen.
  2. Any other character falls to 404.
  3. The id selects the raid by name.
  4. The id has little randomness (time plus four characters), so guessing is possible (proposal: longer ids).
  5. The same id reaches the same raid.
  6. A test asserts a path with a dot returns 404.
- **Data:** none.
- **API and events:** /api/v1/raids/:id/ws.
- **UI:** a share link with the id.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Pattern exact.
  - [ ] Guess risk noted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts pattern is as stated; random part length is 4.
- **Arabic and RTL:** None.

### COL-1404 Raid create needs no sign in

- **Parent / sub-features:** parent COL-1400, children COL-1404.1 to COL-1404.2
- **What it does:** States who may create a raid.
- **Rules and edge cases:**
  1. The route does not call authenticateRequest in the code read.
  2. Any caller can create a raid.
  3. Each raid makes a new object, so abuse costs storage.
  4. A rate limit is proposed.
  5. The library routes in the same file are separate.
  6. A test asserts the current open behavior so a change is noticed.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Open today.
  - [ ] Limit proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the create branch has no auth call; the global rules were not read.
- **Arabic and RTL:** None.

### COL-1405 Raid and room are separate

- **Parent / sub-features:** parent COL-1400, children COL-1405.1 to COL-1405.2
- **What it does:** States that the two features do not share state.
- **Rules and edge cases:**
  1. Rooms use the STUDY_ROOM binding and raids the BOSS_RAID binding.
  2. A worker may enable one and not the other.
  3. Each has its own 503 text.
  4. A raid id cannot open a room.
  5. A room code cannot open a raid.
  6. A test asserts that a room code on the raid route returns 404 or an empty raid.
- **Data:** none.
- **API and events:** none.
- **UI:** two separate entry points.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1400
- **Acceptance:**
  - [ ] Separate bindings.
  - [ ] Own texts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts checks each binding apart.
- **Arabic and RTL:** Texts are translated by the client.
