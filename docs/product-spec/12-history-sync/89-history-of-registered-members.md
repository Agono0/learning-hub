# 12.89 History of registered members

Repo facts checked at commit 37105ab by reading apps/worker/src/index.ts (register-key, publish) and apps/worker/src/signed-request.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-950 Registered member row

- **Parent / sub-features:** parent HIS-123, children HIS-950.1 to HIS-950.2
- **What it does:** States what the worker keeps about a member.
- **Rules and edge cases:**
  1. The users row holds id, key, alias and created time.
  2. The key is unique.
  3. The created time is the first registration time.
  4. The row is never deleted by any route.
  5. The private key is never sent.
  6. A test asserts that created time stays after a repeat.
- **Data:** users table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] Four fields.
  - [ ] No delete.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts writes this row; no delete route exists in the routes read.
- **Arabic and RTL:** None.

### HIS-951 Alias history is not kept

- **Parent / sub-features:** parent HIS-950, children HIS-951.1 to HIS-951.2
- **What it does:** States that old aliases are lost.
- **Rules and edge cases:**
  1. A rename overwrites the alias.
  2. No earlier alias is kept.
  3. Library items keep the author text they were published with.
  4. Rankings take the alias sent in each stats sync.
  5. So one member may show under different names in different places.
  6. A test asserts that a library item keeps the old author after a rename.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-950
- **Acceptance:**
  - [ ] Overwrite.
  - [ ] Old items keep name.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the library insert stores the author text; no rename updates it.
- **Arabic and RTL:** Aliases may be Arabic.

### HIS-952 Identity survives a rename

- **Parent / sub-features:** parent HIS-950, children HIS-952.1 to HIS-952.2
- **What it does:** States that the id stays stable.
- **Rules and edge cases:**
  1. The id does not change when the alias changes.
  2. Rankings and other rows point to the id.
  3. A member keeps their history across a rename.
  4. The id is the same on every device that holds the same key.
  5. A restored device with a new key gets a new id.
  6. A test asserts the id is the same after a rename.
- **Data:** users.id.
- **API and events:** reply userId.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-950
- **Acceptance:**
  - [ ] Id stable.
  - [ ] New key new id.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts returns the stored id after the write.
- **Arabic and RTL:** None.

### HIS-953 Same member on two devices

- **Parent / sub-features:** parent HIS-950, children HIS-953.1 to HIS-953.2
- **What it does:** States how two devices behave.
- **Rules and edge cases:**
  1. The key is made per device and stays local.
  2. Two devices have two keys, so two worker identities.
  3. A member's history on the worker is therefore per device.
  4. Linking devices is not built.
  5. The local history merge does not move worker rows.
  6. A test documents two ids for two keys.
- **Data:** none.
- **API and events:** none.
- **UI:** a note that rankings are per device.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-950
- **Acceptance:**
  - [ ] Per device.
  - [ ] No linking.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] identity code keeps keys local; no link route exists.
- **Arabic and RTL:** Note is translated.

### HIS-954 Library items keep a stable id

- **Parent / sub-features:** parent HIS-950, children HIS-954.1 to HIS-954.2
- **What it does:** States how a registered publish id is built.
- **Rules and edge cases:**
  1. The id is item_ plus 32 characters of the request id.
  2. The same signed request gives the same id.
  3. The item stays under the author name at publish time.
  4. A member cannot list their items by id from the worker.
  5. The client must keep its own list (proposal).
  6. A test asserts a repeat publish returns the same id.
- **Data:** community_library.id.
- **API and events:** publish reply.
- **UI:** a my published items list.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** HIS-950
- **Acceptance:**
  - [ ] Same id.
  - [ ] No list route.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts builds the id from requestId; no list route exists.
- **Arabic and RTL:** None.

### HIS-955 No sign out on the worker

- **Parent / sub-features:** parent HIS-950, children HIS-955.1 to HIS-955.2
- **What it does:** States that sessions do not exist.
- **Rules and edge cases:**
  1. Each request is signed alone; there is no session.
  2. So there is no sign out and no session list.
  3. Removing a key from a device stops it from signing.
  4. The worker still holds the old key row.
  5. Revoking a key is not built.
  6. A test documents that no revoke route exists.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** HIS-950
- **Acceptance:**
  - [ ] Stateless.
  - [ ] No revoke.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts checks each request; no revoke route in index.ts.
- **Arabic and RTL:** None.
