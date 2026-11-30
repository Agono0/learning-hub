# 12.90 History of raid state

Repo facts checked at commit 37105ab by reading apps/worker/src/boss-raid.ts and apps/worker/src/raid-validation.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-960 What a raid remembers

- **Parent / sub-features:** parent HIS-123, children HIS-960.1 to HIS-960.2
- **What it does:** States what the raid object saves.
- **Rules and edge cases:**
  1. The whole raid state is saved under the key raid after every change.
  2. It includes boss health, party health, status and the combat log.
  3. Members are cleared when the object starts again.
  4. So a restart keeps the fight but empties the party.
  5. Each member's damage total is lost with the member list.
  6. A test asserts that members are empty after a restart.
- **Data:** durable storage key raid.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] State saved.
  - [ ] Members cleared.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts stores raid and resets members on boot.
- **Arabic and RTL:** None.

### HIS-961 Default raid

- **Parent / sub-features:** parent HIS-960, children HIS-961.1 to HIS-961.2
- **What it does:** States the state of a new object before init.
- **Rules and edge cases:**
  1. The defaults are chronos, 1,000 boss health, 400 party health, waiting.
  2. The log has one welcome line.
  3. The create route overrides these with the roster numbers doubled and 500 party health.
  4. A raid whose init failed keeps the defaults.
  5. The defaults are not the roster values.
  6. A test asserts the defaults.
- **Data:** default state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** HIS-960
- **Acceptance:**
  - [ ] Defaults fixed.
  - [ ] Init overrides.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts constructor sets these values.
- **Arabic and RTL:** None.

### HIS-962 Init body is strict

- **Parent / sub-features:** parent HIS-960, children HIS-962.1 to HIS-962.2
- **What it does:** Pins what the init call accepts.
- **Rules and edge cases:**
  1. Only the eight keys id, bossKey, bossName, bossHp, bossMaxHp, partyHp, partyMaxHp and status are allowed.
  2. Any extra key fails with invalid_init.
  3. This stops a body from adding members or a log.
  4. Health values are whole numbers; max is 1 to 100,000 and current is 0 up to its max.
  5. The name is 1 to 60 characters, the status one of four values, the boss key a roster key.
  6. A test asserts that an extra members key fails.
- **Data:** none.
- **API and events:** POST /init in the raid object.
- **UI:** none.
- **Repo placement:** `apps/worker/src/raid-validation.ts`
- **Dependencies:** HIS-960
- **Acceptance:**
  - [ ] Strict keys.
  - [ ] Limits exact.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] raid-validation.ts parseRaidInit checks these.
- **Arabic and RTL:** None.

### HIS-963 Init replaces the fight

- **Parent / sub-features:** parent HIS-960, children HIS-963.1 to HIS-963.2
- **What it does:** States what init does to an existing raid.
- **Rules and edge cases:**
  1. A valid init merges the fields over the state and empties the members.
  2. The combat log is not cleared by init.
  3. The new state is saved.
  4. A failed init returns 400 and changes nothing.
  5. The create route makes a new raid per call, so init normally hits a fresh object.
  6. A test asserts that a failed init keeps the old state.
- **Data:** raid in storage.
- **API and events:** POST /init reply.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** HIS-960
- **Acceptance:**
  - [ ] Merge.
  - [ ] Log kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts spreads the parsed value over the state.
- **Arabic and RTL:** None.

### HIS-964 Info read

- **Parent / sub-features:** parent HIS-960, children HIS-964.1 to HIS-964.2
- **What it does:** States the raid info reply.
- **Rules and edge cases:**
  1. A GET ending in /info returns ok true and the raid.
  2. The reply holds the members and the whole log.
  3. No sign in is needed.
  4. The worker's public routes list does not expose this path (only create and ws), so it is internal.
  5. Any other plain request gets 404.
  6. A test asserts the 404.
- **Data:** none.
- **API and events:** GET /info inside the object.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** HIS-960
- **Acceptance:**
  - [ ] Internal.
  - [ ] Else 404.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts has the info branch; index.ts has no public info route for raids.
- **Arabic and RTL:** None.

### HIS-965 Finished raids stay stored

- **Parent / sub-features:** parent HIS-960, children HIS-965.1 to HIS-965.2
- **What it does:** States that finished raids are kept.
- **Rules and edge cases:**
  1. A raid in victory stays in storage.
  2. No cleanup or expiry code exists in the object.
  3. The raid id still opens it.
  4. A new fight needs a new create call.
  5. A cleanup rule is proposed.
  6. A test documents that storage is not cleared on victory.
- **Data:** raid in storage.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/boss-raid.ts`
- **Dependencies:** HIS-960
- **Acceptance:**
  - [ ] Kept.
  - [ ] Cleanup proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] boss-raid.ts has no delete or alarm code.
- **Arabic and RTL:** None.
