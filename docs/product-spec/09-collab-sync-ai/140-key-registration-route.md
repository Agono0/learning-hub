# 09.140 Key registration route

Repo facts checked at commit 37105ab by reading the register-key route in apps/worker/src/index.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1430 Key registration inputs

- **Parent / sub-features:** parent COL-010, children COL-1430.1 to COL-1430.2
- **What it does:** Pins what the register route needs.
- **Rules and edge cases:**
  1. The route is POST /api/v1/auth/register-key.
  2. pubkey and alias are required; otherwise 400 with pubkey and alias are required.
  3. challenge and signature are also required; otherwise 400 with challenge and signature are required.
  4. The challenge must start with lh-identity:v1:, else 400 with invalid challenge format.
  5. The checks run in that order.
  6. A test asserts the order of the three 400 replies.
- **Data:** none.
- **API and events:** POST /api/v1/auth/register-key.
- **UI:** a register step with a progress state.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Four inputs.
  - [ ] Order fixed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts runs these checks in this order.
- **Arabic and RTL:** Error text is translated.

### COL-1431 Signature check on register

- **Parent / sub-features:** parent COL-1430, children COL-1431.1 to COL-1431.2
- **What it does:** States how the route checks the signature.
- **Rules and edge cases:**
  1. The key is read as base64 SPKI on curve P-256.
  2. The signed text is the challenge, a pipe and the alias.
  3. A bad signature gives 401 with signature verification failed.
  4. A key or signature that cannot be read gives 400 with malformed key or signature.
  5. A signature for another alias fails.
  6. A test asserts that changing one letter of the alias gives 401.
- **Data:** none.
- **API and events:** 401 and 400 replies.
- **UI:** a retry prompt.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1430
- **Acceptance:**
  - [ ] Alias bound.
  - [ ] 401 vs 400.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts verifies with WebCrypto inline.
- **Arabic and RTL:** The alias may be Arabic; it is signed as UTF-8.

### COL-1432 Challenge has no server memory

- **Parent / sub-features:** parent COL-1430, children COL-1432.1 to COL-1432.2
- **What it does:** States a limit of the challenge.
- **Rules and edge cases:**
  1. The route checks only the prefix of the challenge, not its time or a stored value.
  2. A valid signed challenge can be sent again.
  3. A replay can only register the same key and alias, so the harm is small.
  4. A time check on the challenge is proposed.
  5. The challenge holds the user id and a timestamp, but the route does not read them.
  6. A test documents that an old challenge still works.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1430
- **Acceptance:**
  - [ ] Prefix only.
  - [ ] Time check proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts has no time or store check on the challenge.
- **Arabic and RTL:** None.

### COL-1433 Alias cleaning on register

- **Parent / sub-features:** parent COL-1430, children COL-1433.1 to COL-1433.2
- **What it does:** Pins the alias rule at registration.
- **Rules and edge cases:**
  1. The alias is cut to 40 characters first.
  2. The cut text then passes through filterContentSafety.
  3. The signature is checked over the full alias before the cut.
  4. A long alias therefore registers as its first 40 characters.
  5. The reply returns the cleaned alias.
  6. A test asserts a 60 character alias returns 40.
- **Data:** users.alias.
- **API and events:** reply alias.
- **UI:** show the final alias after saving.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1430
- **Acceptance:**
  - [ ] 40 cut.
  - [ ] Cleaned returned.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts slices then filters.
- **Arabic and RTL:** Counts string length.

### COL-1434 Stable user id

- **Parent / sub-features:** parent COL-1430, children COL-1434.1 to COL-1434.2
- **What it does:** States how the user id is chosen.
- **Rules and edge cases:**
  1. A new key gets an id derived from the whole key by deriveUserId.
  2. A key that is already stored keeps its stored id.
  3. The id is read again after the write and that value is returned.
  4. Other rows that point to the id are never moved.
  5. Two keys cannot collide on a short prefix, since the whole key is used.
  6. A test asserts that registering twice returns the same id.
- **Data:** users.id.
- **API and events:** reply userId.
- **UI:** none.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1430
- **Acceptance:**
  - [ ] Id kept.
  - [ ] Whole key used.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts does this; deriveUserId was not read.
- **Arabic and RTL:** None.

### COL-1435 Registering again changes the alias

- **Parent / sub-features:** parent COL-1430, children COL-1435.1 to COL-1435.2
- **What it does:** States what a repeat does.
- **Rules and edge cases:**
  1. The insert is an upsert on the key.
  2. On a repeat the alias is replaced.
  3. The created time is kept from the first time.
  4. Anyone holding the private key can rename the account.
  5. Two keys may hold the same alias, since only the key is unique here.
  6. A test asserts that a second alias replaces the first.
- **Data:** users row.
- **API and events:** reply.
- **UI:** an alias change screen.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1430
- **Acceptance:**
  - [ ] Alias replaced.
  - [ ] Created kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts upserts with ON CONFLICT(pubkey); no alias uniqueness check is in this route.
- **Arabic and RTL:** Alias may be Arabic.
