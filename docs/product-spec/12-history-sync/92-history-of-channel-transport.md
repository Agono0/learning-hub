# 12.92 History of channel transport

**Status:** reachable - `packages/core/src/share-channels/transport.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-transport-limits.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading HttpChannelTransport in packages/core/src/share-channels/transport.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-980 Retry rules for channel pulls

- **Parent / sub-features:** parent HIS-123, children HIS-980.1 to HIS-980.2
- **What it does:** Pins which failures are retried.
- **Rules and edge cases:**
  1. A pull makes up to 3 attempts by default.
  2. Network errors, timeouts and 5xx answers are retried.
  3. A 4xx answer, a bad manifest, a bad checksum, a refused host and a too large body are not retried.
  4. The wait before retry n is 250 ms times 2 to the power n minus 1.
  5. So the waits are 250 ms and 500 ms.
  6. A test asserts that a 404 is tried once.
- **Data:** none.
- **API and events:** TransportError codes.
- **UI:** a retrying state.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] 3 attempts.
  - [ ] Doubling wait.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts isRetryable and the backoff loop exist.
- **Arabic and RTL:** None.

### HIS-981 Time limit on a pull

- **Parent / sub-features:** parent HIS-980, children HIS-981.1 to HIS-981.2
- **What it does:** Pins the time limit.
- **Rules and edge cases:**
  1. Each attempt has 10 seconds by default.
  2. The limit covers both the request and the body read.
  3. A slow host cannot drip bytes forever.
  4. A caller's own abort is passed on and is not turned into a timeout.
  5. A timeout error says the request exceeded the limit.
  6. A test asserts that an outer abort is not reported as a timeout.
- **Data:** none.
- **API and events:** timeout code.
- **UI:** a timed out message.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-980
- **Acceptance:**
  - [ ] 10 seconds.
  - [ ] Body included.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts withTimeout covers fetch and read.
- **Arabic and RTL:** Message is translated.

### HIS-982 Already current

- **Parent / sub-features:** parent HIS-980, children HIS-982.1 to HIS-982.2
- **What it does:** States the no change answer.
- **Rules and edge cases:**
  1. The client may send the checksum of its version in if-none-match.
  2. A 304 answer resolves to null and means nothing new.
  3. No body is read.
  4. Null is not an error.
  5. The member sees nothing changed.
  6. A test asserts that 304 gives null.
- **Data:** none.
- **API and events:** if-none-match header.
- **UI:** an up to date line.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-980
- **Acceptance:**
  - [ ] 304 is null.
  - [ ] No error.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts returns null on 304.
- **Arabic and RTL:** Line is translated.

### HIS-983 What each failure code means

- **Parent / sub-features:** parent HIS-980, children HIS-983.1 to HIS-983.2
- **What it does:** Maps status and failure to codes.
- **Rules and edge cases:**
  1. 401 and 403 become unauthorized and 404 becomes not-found.
  2. Any other non success status becomes http with the status kept.
  3. A bad JSON text or schema failure becomes invalid-manifest.
  4. A failed checksum becomes checksum-mismatch with the bad version numbers.
  5. A body over the cap becomes too-large and a refused host host-refused.
  6. A test asserts one case per code.
- **Data:** none.
- **API and events:** TransportError.
- **UI:** a message per code.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-980
- **Acceptance:**
  - [ ] Nine codes.
  - [ ] Status kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts defines these codes and codeForStatus.
- **Arabic and RTL:** Messages are translated.

### HIS-984 Redirects during a pull

- **Parent / sub-features:** parent HIS-980, children HIS-984.1 to HIS-984.2
- **What it does:** States how a redirect is handled.
- **Rules and edge cases:**
  1. The runtime never follows a redirect on its own.
  2. A same origin redirect on a GET is checked again and followed, up to 3 hops.
  3. A cross origin redirect is refused.
  4. A redirect with no location, an invalid location or on a non GET request is refused.
  5. An opaque redirect is refused since it cannot be checked.
  6. A test asserts that a cross origin hop gives host-refused.
- **Data:** none.
- **API and events:** host-refused code.
- **UI:** a host moved message.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-980
- **Acceptance:**
  - [ ] Same origin only.
  - [ ] Others refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts guardedFetch does this.
- **Arabic and RTL:** Message is translated.

### HIS-985 Publishing checks the manifest first

- **Parent / sub-features:** parent HIS-980, children HIS-985.1 to HIS-985.2
- **What it does:** States what happens before a publish.
- **Rules and edge cases:**
  1. The manifest is parsed and its checksums are checked before any request.
  2. A bad manifest throws and nothing is sent.
  3. The publish uses PUT with the creator's invite secret header when given.
  4. Publishing follows the same retry and host rules as a pull.
  5. Success is accepted true with no other data.
  6. A test asserts that a bad checksum sends no request.
- **Data:** none.
- **API and events:** PUT manifest.
- **UI:** a publish result.
- **Repo placement:** `packages/core/src/share-channels/transport.ts`
- **Dependencies:** HIS-980
- **Acceptance:**
  - [ ] Check first.
  - [ ] Same rules.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] transport.ts publishManifest calls parseManifest first.
- **Arabic and RTL:** None.
