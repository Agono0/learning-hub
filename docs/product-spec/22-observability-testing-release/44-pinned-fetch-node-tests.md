# 22.44 Pinned fetch node tests

**Status:** reachable - `apps/web/src/server/pinned-fetch-node.ts` exists and the import graph reaches it; `apps/web/tests/pinned-fetch-node.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/pinned-fetch-node.test.ts` (187 lines, fully read). The code under test (`apps/web/src/server/pinned-fetch-node.ts`, `bounded-fetch.ts`) was not read and the tests were not run, so each entry states what the test asserts. No earlier release entry covers outbound fetch safety, so the parents REL-2202 and REL-2203 are the nearest fits and are marked loose. The tests use a loopback server and a stub resolver, and no external network. Findings: only methods other than GET are tested as refused with POST; the redirect case checks the status and location only; IPv4 mapped IPv6 and link local metadata addresses are in the private list tests.

### REL-2728 Private address classifier tests

- **Parent / sub-features:** REL-2202
- **What it does:** Tests list the addresses that count as private and public.
- **Rules and edge cases:**
  - 1. Private: loopback 127.0.0.1, 10.0.0.1, 192.168.5.5, link local 169.254.1.1, IPv6 loopback, a unique local fd12 address, a link local fe80 address and two IPv4 mapped forms of loopback and 10.0.0.1.
  - 2. Public: 8.8.8.8, 93.184.216.34, an IPv6 address in 2606:4700 and a mapped form of 8.8.8.8.
  - 3. The mapped forms are written both in dotted and in hex shape.
  - 4. Other ranges such as 172.16 to 172.31 and 100.64 are not tested, a gap.
  - 5. The metadata address 169.254.169.254 is tested in the lookup test, not here.
  - 6. Each address is one test case.
  - 7. The function takes a string only.
  - 8. A proposal adds the 172.16 range, 100.64, 0.0.0.0 and the multicast ranges.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:52` to `:67`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:52` to `:67`
- **Baseline:** `[x]` tests exist, other ranges `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2729 Pinned lookup tests

- **Parent / sub-features:** REL-2202
- **What it does:** Tests show a lookup returns public answers in order and refuses any private one.
- **Rules and edge cases:**
  - 1. With two public answers, the all form returns both in order and the single form returns the first with its family.
  - 2. A list with one public and one bad answer is refused, for six bad addresses: loopback, IPv6 loopback, a mapped loopback, the metadata address, a unique local address and 10.9.9.9.
  - 3. The error message must say private or local.
  - 4. One bad answer refuses the whole list, even when a public answer comes first.
  - 5. An empty answer list is refused with an error.
  - 6. The resolver and the allow rule are injected, so the test needs no network.
  - 7. The allow rule can be turned off for the loopback stand-in server only.
  - 8. A proposal tests a resolver that throws.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:40` to `:50` and `:69` to `:103`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:40` to `:50` and `:69` to `:103`
- **Baseline:** `[x]` tests exist, resolver error `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2730 Connect time pinning tests

- **Parent / sub-features:** REL-2202
- **What it does:** Tests show the connection goes to the resolved address with the original host name.
- **Rules and edge cases:**
  - 1. A request to a made up name connects to the loopback stand-in through the stub resolver.
  - 2. The server sees the original name and port in the Host header and the path with its query.
  - 3. By default a name that resolves to loopback is refused with the private or local message.
  - 4. The refused case sends no request to the server.
  - 5. A private address written as an IP literal is refused with no request and no name lookup.
  - 6. The allow rule is overridden only in the stand-in cases.
  - 7. The check happens at connect time, so a second lookup cannot swap the address, an inference the title makes.
  - 8. A proposal tests a resolver that answers differently on a second call.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:105` to `:129`
- **Dependencies:** REL-2202
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:105` to `:129`
- **Baseline:** `[x]` tests exist, answer swap `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2731 Redirect and decompression tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show redirects are not followed and compressed bodies are streamed.
- **Rules and edge cases:**
  - 1. A 302 reply is returned as is with its location header, not followed.
  - 2. The location points to an outside host, so following it would skip the pin, the reason for the rule.
  - 3. A gzip reply of a tiny body inflates to 100000 characters.
  - 4. The caller reads the inflated text in full.
  - 5. Deflate and brotli are not tested, a gap.
  - 6. A redirect loop is not possible because none is followed.
  - 7. The stand-in server counts each request it sees.
  - 8. A proposal tests a reply with a bad gzip body.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:16` to `:34` and `:131` to `:141`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:16` to `:34` and `:131` to `:141`
- **Baseline:** `[x]` tests exist, other encodings `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2732 Method and abort tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show only simple reads are allowed and an aborted call fails.
- **Rules and edge cases:**
  - 1. A POST call throws a type error.
  - 2. A call with a signal that is already aborted rejects.
  - 3. Both calls use the stand-in resolver.
  - 4. Only POST is tried, so PUT, DELETE and others are untested, a gap.
  - 5. The abort test does not check that no request reached the server, a gap.
  - 6. The type error shows the refusal is a rule, not a network fault.
  - 7. The default method is a plain read.
  - 8. A proposal tests each method and asserts the server count stays zero.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:143` to `:152`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:143` to `:152`
- **Baseline:** `[x]` tests exist, other methods `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2733 Byte cap and no fallback tests

- **Parent / sub-features:** REL-2203
- **What it does:** Tests show the size cap counts inflated bytes and a pinned failure never uses the plain fetch.
- **Rules and edge cases:**
  - 1. A body of 100 kB inflated from a small gzip file exceeds a cap of 10 kB and fails with the code too-large.
  - 2. The call allows plain http only because the stand-in is not secure.
  - 3. A resolver that gives a private address makes the bounded fetch fail with an error.
  - 4. In that case the global fetch is never called, shown by a flag on a replaced global.
  - 5. The global fetch is restored in a finally block.
  - 6. The pinned fetch is set before each case and cleared after all cases.
  - 7. The cap and the time limit are options on the call, set to 10000 bytes and 3000 ms.
  - 8. A proposal tests the exact cap and one byte over.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/pinned-fetch-node.test.ts`:`:154` to `:186`
- **Dependencies:** REL-2203
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/pinned-fetch-node.test.ts`:`:154` to `:186`
- **Baseline:** `[x]` tests exist, exact cap `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
