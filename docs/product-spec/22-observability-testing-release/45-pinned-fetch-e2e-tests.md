# 22.45 Pinned fetch end to end tests

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/pinned-fetch-e2e.test.ts` (274 lines, fully read). The code under test (`pinned-fetch-node.ts`, `bounded-fetch.ts`) was not read and the tests were not run, so each entry states what the test asserts. Parents REL-2202 and REL-2203 are the nearest fits, as in 22.44. The test opens sockets only to a loopback listener in the test process and makes a throwaway certificate with openssl at run time, so the machine running it needs openssl, a finding for the test environment. Timing assertions of 2 and 3 seconds can flake on a slow machine.

### REL-2734 Local fixtures for the end to end test

- **Parent / sub-features:** REL-2202
- **What it does:** The test builds its own servers and certificate and touches no outside host.
- **Rules and edge cases:**
  - 1. Name resolution is always a stub.
  - 2. An http server on loopback serves redirect, hang, stall, bad gzip and gzip bomb paths.
  - 3. A tls server on loopback uses a certificate made in a temp folder by openssl, valid for two days for the name pinned.test.
  - 4. The tls server records each name sent for SNI.
  - 5. The allow rule accepts loopback and refuses other private ranges, so 10.x stays refused.
  - 6. Sockets are tracked and destroyed after the run and the temp folder is deleted.
  - 7. The run needs the openssl command, a finding for CI images.
  - 8. A proposal skips the tls cases with a clear message when openssl is missing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:1` to `:120`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:1` to `:120`
- **Baseline:** `[x]` fixtures exist, openssl guard `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2735 Certificate and name checks

- **Parent / sub-features:** REL-2202
- **What it does:** Tests show the certificate is checked against the URL name and the name is sent as SNI.
- **Rules and edge cases:**
  - 1. A valid request to pinned.test returns the body, shows SNI equal to the name, shows the host header with port and path, and resolves the name once.
  - 2. A certificate for another name is refused with the alt name error and no request reaches the server.
  - 3. An untrusted certificate is refused even for the right name, with no request.
  - 4. The trusted certificate is passed as an option only in the first two cases.
  - 5. The connection goes to the pinned address while the name stays the original, the point of the test.
  - 6. Only one bad certificate shape is tried, a gap.
  - 7. Expired certificates are not tested, a gap.
  - 8. A proposal adds an expired and a self signed case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:122` to `:152`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:122` to `:152`
- **Baseline:** `[x]` tests exist, expired `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2736 Redirect hop tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show each redirect hop is resolved and checked on its own.
- **Rules and edge cases:**
  - 1. A redirect from a.test to b.test makes two lookups in order and two requests with their own host headers.
  - 2. The final body is returned.
  - 3. A redirect to a name that resolves to 10.0.0.5 fails with the code blocked.
  - 4. In that case the second lookup happens and no second request is made.
  - 5. The first request is the only one the server sees.
  - 6. The redirect target is chosen by the remote server, so each hop must be checked, the reason for the test.
  - 7. A hop limit is not tested, a gap.
  - 8. A proposal tests a chain longer than the limit.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:154` to `:184`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:154` to `:184`
- **Baseline:** `[x]` tests exist, hop limit `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2737 Mixed and mapped answers

- **Parent / sub-features:** REL-2202
- **What it does:** Tests show a name with any private answer is refused before a request.
- **Rules and edge cases:**
  - 1. A name with a loopback answer and a mapped 10.0.0.1 answer is refused.
  - 2. A name with only a mapped loopback answer is refused.
  - 3. The server sees no new request in either case.
  - 4. The allow rule accepts loopback, so the mapped 10.0.0.1 is what blocks the first name.
  - 5. The cast to never in the test hides a type mismatch for the fixture, a note.
  - 6. Answers are tried as a whole list.
  - 7. The error message is not asserted.
  - 8. A proposal asserts the error text names no host.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:186` to `:195`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:186` to `:195`
- **Baseline:** `[x]` tests exist. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2738 Abort and timeout tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show a timeout stops work and closes the socket at each stage.
- **Rules and edge cases:**
  - 1. A name lookup that never answers ends with the code timeout in under two seconds and opens no request.
  - 2. A server that never answers makes a timeout at 100 ms and the server sees the socket close.
  - 3. A server that sends a header and a little body then stalls makes a timeout at 150 ms and the socket closes.
  - 4. The close is checked after a 50 ms wait.
  - 5. The limits are time bound, so a slow machine could fail the two second bound, a finding.
  - 6. The timeout code is the same at all three stages.
  - 7. The hang and stall paths are served by the same local server.
  - 8. A proposal uses fake timers where the code allows.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:198` to `:244`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:198` to `:244`
- **Baseline:** `[x]` tests exist, timing `[~]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2739 Corrupt and bomb body tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show a broken gzip body and a compression bomb end safely.
- **Rules and edge cases:**
  - 1. A body marked gzip but holding plain text fails with a network error.
  - 2. The error is the bounded fetch error type and its message holds neither the host nor the path.
  - 3. A gzip body of about 20 kB on the wire that inflates to 20 MB fails with too large at a cap of 4096 bytes.
  - 4. The bomb case ends in under three seconds and the socket closes.
  - 5. The cap counts inflated bytes, shown also in 22.44.
  - 6. Error text leaks no URL, a rule for logs.
  - 7. Deflate and brotli bombs are not tested, a gap.
  - 8. A proposal adds both encodings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:246` to `:273`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-e2e.test.ts`:`:246` to `:273`
- **Baseline:** `[x]` tests exist, other encodings `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
