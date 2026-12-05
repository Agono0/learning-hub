# 09.147 Address range classification

**Status:** reachable - `packages/core/src/share-channels/host-policy.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-host-policy-translated.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading classifyIp and ipv4Reason in packages/core/src/share-channels/host-policy.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1500 Private IPv4 ranges

- **Parent / sub-features:** parent COL-010, children COL-1500.1 to COL-1500.2
- **What it does:** Lists the IPv4 ranges the policy refuses.
- **Rules and edge cases:**
  1. 127.x is loopback and 0.x is unspecified.
  2. 10.x, 172.16 to 172.31 and 192.168.x are private.
  3. 169.254.x is link local and 100.64 to 100.127 is shared address space.
  4. 192.0.0.x, 192.0.2.x, 198.18 and 198.19, 198.51.100.x and 203.0.113.x are reserved.
  5. 224 and above is multicast or reserved.
  6. A test asserts one address per range.
- **Data:** none.
- **API and events:** classifyIp reason.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Ranges exact.
  - [ ] One reason each.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts ipv4Reason has these ranges.
- **Arabic and RTL:** None.

### COL-1501 IPv6 ranges

- **Parent / sub-features:** parent COL-1500, children COL-1501.1 to COL-1501.2
- **What it does:** Lists the IPv6 ranges the policy refuses.
- **Rules and edge cases:**
  1. ::1 is loopback and :: is unspecified.
  2. fc00::/7 is private and fe80::/10 is link local.
  3. fec0::/10 is private and ff00::/8 is multicast or reserved.
  4. 2001:db8::/32 is reserved.
  5. Any other address returns null, meaning public.
  6. A test asserts one address per range.
- **Data:** none.
- **API and events:** classifyIp reason.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] Ranges exact.
  - [ ] Public is null.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts classifyIp has these ranges.
- **Arabic and RTL:** None.

### COL-1502 IPv4 hidden inside IPv6

- **Parent / sub-features:** parent COL-1500, children COL-1502.1 to COL-1502.2
- **What it does:** States how embedded addresses are judged.
- **Rules and edge cases:**
  1. IPv4 mapped (::ffff:a.b.c.d) and compatible forms are judged by the IPv4 table.
  2. IPv4 translated (::ffff:0:a.b.c.d) is judged the same way.
  3. A public embedded address gets the reason ipv4-embedded, which is also refused.
  4. NAT64 (64:ff9b), 6to4 (2002) and Teredo (2001:0) are refused as ipv4-embedded.
  5. So a private address cannot hide in an IPv6 spelling.
  6. A test asserts that ::ffff:127.0.0.1 is refused as loopback.
- **Data:** none.
- **API and events:** classifyIp reason.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] Embedded judged.
  - [ ] Tunnels refused.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts handles these forms.
- **Arabic and RTL:** None.

### COL-1503 Names are not IPs

- **Parent / sub-features:** parent COL-1500, children COL-1503.1 to COL-1503.2
- **What it does:** States the result for a name.
- **Rules and edge cases:**
  1. classifyIp returns not-an-ip for a name.
  2. The caller then applies the name rules.
  3. A malformed IPv6 text with more than one double colon is also not an IP.
  4. A group that is not 1 to 4 hex digits is not an IP.
  5. An IPv4 part above 255 is not an IP.
  6. A test asserts that 999.1.1.1 is not an IP.
- **Data:** none.
- **API and events:** classifyIp.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] Names pass on.
  - [ ] Bad forms pass on.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts parseIpv4 and parseIpv6 return null for these.
- **Arabic and RTL:** None.

### COL-1504 Reusable table

- **Parent / sub-features:** parent COL-1500, children COL-1504.1 to COL-1504.2
- **What it does:** States why classifyIp is exported.
- **Rules and edge cases:**
  1. The table is exported so a runtime with a connect time hook can reuse it.
  2. The file itself does no lookup and no network calls.
  3. A runtime that checks the real address after the lookup closes the rebinding gap.
  4. No such runtime hook was found in the files read.
  5. The gap must be kept in the threat list.
  6. A test documents that a public name is passed.
- **Data:** none.
- **API and events:** exported function.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] Exported.
  - [ ] Gap listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the table is exported; a connect time check is not in the files read.
- **Arabic and RTL:** None.

### COL-1505 Loopback result

- **Parent / sub-features:** parent COL-1500, children COL-1505.1 to COL-1505.2
- **What it does:** States how loopback is treated by the caller.
- **Rules and edge cases:**
  1. classifyIp reports loopback for 127.x and ::1.
  2. checkHostUrl treats loopback specially and refuses it unless allowed.
  3. Any other reason refuses at once with the reason and the word address.
  4. A null result means public and passes the name steps.
  5. So the reason texts are loopback address and similar.
  6. A test asserts the text 10.0.0.1 gives private address.
- **Data:** none.
- **API and events:** verdict reason.
- **UI:** a reason line.
- **Repo placement:** `packages/core/src/share-channels/host-policy.ts`
- **Dependencies:** COL-1500
- **Acceptance:**
  - [ ] Reason texts.
  - [ ] Loopback special.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] host-policy.ts builds the reason as the code followed by address.
- **Arabic and RTL:** Reason is translated.
