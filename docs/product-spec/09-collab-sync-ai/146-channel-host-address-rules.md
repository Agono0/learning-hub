# 09.146 Channel host address rules

**Status:** reachable - `packages/core/src/share-channels/host-policy.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-host-policy-translated.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/host-policy.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1490 Channel host address rules

- **Parent / sub-features:** parent COL-010, children COL-1490.1 to COL-1490.2
- **What it does:** Pins which host addresses a channel may use.
- **Rules and edge cases:**
  1. The address must parse as a URL; otherwise the reason is not a valid URL.
  2. Only https and http are allowed; any other scheme is refused with the scheme named.
  3. A user name or password in the address is refused.
  4. An empty host is refused as missing host.
  5. A trailing dot on the host is dropped before the checks.
  6. A test asserts that an ftp address is refused.
- **Data:** none.
- **API and events:** checkHostUrl verdict.
- **UI:** an address field with a reason line.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Parse first.
  - [ ] Reason given.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts checkHostUrl does these checks in order.
- **Arabic and RTL:** Addresses are Latin; the reason is translated.

### COL-1491 Https is required

- **Parent / sub-features:** parent COL-1490, children COL-1491.1 to COL-1491.2
- **What it does:** States the transport rule.
- **Rules and edge cases:**
  1. Plain http is refused for every host except loopback with the opt in.
  2. The reason is https is required.
  3. The check runs after the host name checks, so a bad host is named first.
  4. The refusal is never retried.
  5. A returned address keeps its original form.
  6. A test asserts that http on a public name is refused.
- **Data:** none.
- **API and events:** verdict.
- **UI:** a note that https is needed.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1490
- **Acceptance:**
  - [ ] Https only.
  - [ ] Name checks first.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts ends with the https check.
- **Arabic and RTL:** Note is translated.

### COL-1492 Names that are not public

- **Parent / sub-features:** parent COL-1490, children COL-1492.1 to COL-1492.2
- **What it does:** Lists host names that are refused.
- **Rules and edge cases:**
  1. A name with no dot is refused as a single label.
  2. A name ending in .local, .internal, .localdomain, .home.arpa or .lan is refused as internal.
  3. localhost and names ending in .localhost count as loopback.
  4. The checks are string level only; they do not look up what a name points to.
  5. A public name that points to a private address is not caught here (the file header says a connect time check is needed).
  6. A test asserts that printer.local is refused.
- **Data:** none.
- **API and events:** verdict.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1490
- **Acceptance:**
  - [ ] Five suffixes.
  - [ ] String only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts has the suffix list; no connect time check was found in this file.
- **Arabic and RTL:** None.

### COL-1493 Loopback only for local work

- **Parent / sub-features:** parent COL-1490, children COL-1493.1 to COL-1493.2
- **What it does:** States the one exception.
- **Rules and edge cases:**
  1. Loopback hosts are refused by default with the reason loopback host.
  2. With allowHttpLoopback they are allowed, and plain http is allowed for them only.
  3. The option never opens LAN or private ranges.
  4. The option is off unless the caller sets it to exactly true.
  5. It is meant for local development and tests.
  6. A test asserts that 192.168.1.5 is refused even with the option.
- **Data:** option flag.
- **API and events:** verdict.
- **UI:** a developer setting (proposal).
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1490
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Loopback only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts and transport.ts read the option this way.
- **Arabic and RTL:** None.

### COL-1494 Odd spellings of an address

- **Parent / sub-features:** parent COL-1490, children COL-1494.1 to COL-1494.2
- **What it does:** States how unusual IP spellings are handled.
- **Rules and edge cases:**
  1. The URL parser first turns decimal, hex, octal and short forms into dotted numbers.
  2. The checks then see the same address the socket would use.
  3. So 2130706433 is read as 127.0.0.1 and refused as loopback.
  4. Brackets around an IPv6 address are removed.
  5. A scope id after a percent sign is ignored for the check.
  6. A test asserts that the decimal spelling of 127.0.0.1 is refused.
- **Data:** none.
- **API and events:** verdict.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1490
- **Acceptance:**
  - [ ] Parser folds.
  - [ ] Brackets stripped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts relies on the URL parser as its comment says.
- **Arabic and RTL:** None.

### COL-1495 Redirect limit

- **Parent / sub-features:** parent COL-1490, children COL-1495.1 to COL-1495.2
- **What it does:** Pins the redirect constant.
- **Rules and edge cases:**
  1. MAX_REDIRECT_HOPS is 3.
  2. Only same origin hops are followed.
  3. Each hop is checked by the host policy again.
  4. A fourth hop is refused as too many redirects.
  5. The constant lives with the host policy so every client shares it.
  6. A test asserts the value 3.
- **Data:** constant.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1490
- **Acceptance:**
  - [ ] Three hops.
  - [ ] Re-checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts exports MAX_REDIRECT_HOPS 3; transport.ts uses it.
- **Arabic and RTL:** None.
