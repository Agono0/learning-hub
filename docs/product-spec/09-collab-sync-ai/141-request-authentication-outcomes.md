# 09.141 Request authentication outcomes

Repo facts checked at commit 37105ab by reading apps/worker/src/signed-request.ts (authenticateRequest, lookupRegistered). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1440 Anonymous by default

- **Parent / sub-features:** parent COL-010, children COL-1440.1 to COL-1440.2
- **What it does:** States when a caller is anonymous.
- **Rules and edge cases:**
  1. A request with none of the three headers x-lh-key, x-lh-ts and x-lh-sig is anonymous.
  2. Anonymous callers are allowed on routes that accept them.
  3. The label is neutral.
  4. An anonymous caller gets no verified mark and the author Anonymous on publish.
  5. A caller may not mix: a partial set of headers is refused.
  6. A test asserts that no headers gives anonymous.
- **Data:** none.
- **API and events:** Principal kind anonymous.
- **UI:** none.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] No headers.
  - [ ] Neutral.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts returns anonymous with no headers.
- **Arabic and RTL:** None.

### COL-1441 No downgrade on bad credentials

- **Parent / sub-features:** parent COL-1440, children COL-1441.1 to COL-1441.2
- **What it does:** States that a bad credential is never treated as anonymous.
- **Rules and edge cases:**
  1. If any header is present, all three must be valid.
  2. A missing, malformed, stale or wrong signature gives 401 with invalid credentials.
  3. The text is the same for each cause.
  4. The key must be at most 512 characters and the signature at most 256.
  5. key and signature must be base64 and the time 1 to 15 digits.
  6. A test asserts that a lone key header gives 401.
- **Data:** none.
- **API and events:** 401 invalid credentials.
- **UI:** a sign in again prompt.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-1440
- **Acceptance:**
  - [ ] No downgrade.
  - [ ] Same text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts checks these in order.
- **Arabic and RTL:** Prompt is translated.

### COL-1442 Clock window in the check

- **Parent / sub-features:** parent COL-1440, children COL-1442.1 to COL-1442.2
- **What it does:** States how the time check applies.
- **Rules and edge cases:**
  1. The time must be within 5 minutes of the worker clock either way.
  2. A time outside gives 401 invalid credentials.
  3. The check runs before the host and signature work.
  4. The same constant is used by the member's device code.
  5. A device clock error looks like any other bad credential.
  6. A test asserts a time 6 minutes old gives 401.
- **Data:** none.
- **API and events:** 401.
- **UI:** a clock hint (proposal).
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-1441
- **Acceptance:**
  - [ ] 5 minutes.
  - [ ] Early check.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts uses SIGNED_REQUEST_WINDOW_MS.
- **Arabic and RTL:** Hint is translated.

### COL-1443 Host must be configured

- **Parent / sub-features:** parent COL-1440, children COL-1443.1 to COL-1443.2
- **What it does:** States the fail closed rule.
- **Rules and edge cases:**
  1. The worker needs EXPECTED_HOST set.
  2. Without it a credentialed request gets 503 with verified requests are not configured.
  3. The Host header of the request is never trusted as the audience.
  4. Anonymous requests still work.
  5. The host in the signed text is the configured one.
  6. A test asserts the 503 with no setting.
- **Data:** none.
- **API and events:** 503.
- **UI:** a service not ready message.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-1440
- **Acceptance:**
  - [ ] Fail closed.
  - [ ] Header ignored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts returns 503 when EXPECTED_HOST is empty.
- **Arabic and RTL:** Message is translated.

### COL-1444 Valid key but not registered

- **Parent / sub-features:** parent COL-1440, children COL-1444.1 to COL-1444.2
- **What it does:** States the register first rule.
- **Rules and edge cases:**
  1. A valid signature from an unknown key gives 403 with register your key first.
  2. A signature proves a key, not an identity.
  3. The id and alias come from the stored row, never from the request.
  4. With no database the reply is 503 identity store unavailable.
  5. The member must call the register route first.
  6. A test asserts the 403.
- **Data:** users row.
- **API and events:** 403 and 503.
- **UI:** a register first prompt.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-1440
- **Acceptance:**
  - [ ] 403 unknown key.
  - [ ] Identity from store.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts looks the key up in users.
- **Arabic and RTL:** Prompt is translated.

### COL-1445 Request id

- **Parent / sub-features:** parent COL-1440, children COL-1445.1 to COL-1445.2
- **What it does:** States what requestId is.
- **Rules and edge cases:**
  1. requestId is the SHA-256 of the signed text, a pipe and the key.
  2. It does not depend on how the signature is encoded.
  3. The same signed request gives the same requestId.
  4. Publish uses it to make a stable item id.
  5. A different body gives a different id.
  6. A test asserts that two encodings of one signature give one id.
- **Data:** none.
- **API and events:** principal.requestId.
- **UI:** none.
- **Repo placement:** `apps/worker/src/signed-request.ts`
- **Dependencies:** COL-1440
- **Acceptance:**
  - [ ] Stable.
  - [ ] Body bound.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] signed-request.ts computes it with digestHex.
- **Arabic and RTL:** None.
