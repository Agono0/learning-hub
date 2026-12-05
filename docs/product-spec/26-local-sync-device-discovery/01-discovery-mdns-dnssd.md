# 26. Local sync: discovery over mDNS and DNS-SD

**Status:** reachable - `apps/web/app/nearby/page.tsx` exists and the import graph reaches it; `packages/core/tests/discovery-probe-announce.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/local-discovery-sync-08.md` (RFC 6762 and RFC 6763 sourced; platform docs summarized). No discovery or transport code exists in the repo today (search for bluetooth, wifi direct, mDNS, zeroconf, webrtc, nearby across `apps` and `packages` found no implementation). Every entry here is new design unless its Baseline line says otherwise. Protocol behavior is sourced from the RFCs; our timers, names and limits are proposals and are marked `proposal`.

### DISC-001 Local discovery service model

- **Parent / sub-features:** DISC-000 local sync and discovery. Children: DISC-002 probing, DISC-003 conflict resolution, DISC-004 announcing, DISC-007 naming, DISC-010 Nearby sheet.
- **What it does:** Each device running the app advertises itself on the local network as a sync peer and browses for other peers, with no server and no internet connection. Discovery produces a list of candidate peers; pairing and sync are separate later steps.
- **Rules and edge cases:**
  1. Discovery works with no internet route and no account sign-in.
  2. Advertising and browsing are independent switches: a device can be visible, be scanning, both, or neither.
  3. Default after install is scanning on, advertising off, so a new device never announces itself before the user asks.
  4. Discovery never runs on a cellular or VPN interface; only broadcast-capable interfaces (Wi-Fi, Ethernet) qualify, matching the Apple local-network definition in the research.
  5. A peer entry is a candidate only: nothing syncs until pairing (DISC-040) completes.
  6. The advertised record carries no note content, no titles and no user data beyond the instance name and the TXT keys in DISC-008.
- **Data:** `discovered_peers` table (`new`, migration 040 or later): `id`, `instance_name`, `service_type`, `transport`, `host`, `port`, `txt` JSON, `first_seen`, `last_seen`, `state` one of `found|resolved|lost`.
- **API and events:** `DiscoveryController.start(serviceType)` and `.stop()` (`new`); event stream emits `found`, `resolved`, `lost`, `failed(code)`.
- **UI:** Nearby sheet with states Idle, Scanning, Peer found, Empty (no peers after a full scan window), Error, Denied (permission missing).
- **Repo placement:** `packages/core/src/discovery/index.ts` (`new`), platform bridges under `apps/web/src/platform/` (`new` files), tests `packages/core/tests/discovery.test.ts` (`new`).
- **Dependencies:** DISC-007 naming, DISC-040 pairing, LSYN-001 merge transport.
- **Acceptance:**
  - [ ] A scan with no peers ends in the Empty state, not a spinner without end.
  - [ ] Advertising is off by default on a fresh install.
  - [ ] No packet leaves a cellular or VPN interface.
  - [ ] The advertised record contains no user content fields.
- **Test plan:** Unit tests on the state machine; two-device manual script on one Wi-Fi network; packet capture check that advertisements carry only the allowed fields.
- **Sources:** `../research/local-discovery-sync-08.md` sections 1, 3, 4 and 12 (RFC 6762, RFC 6763, design proposal; verified fetch, 2026-11-29).
- **Baseline:** [ ] No discovery code exists (repo search, commit 37105ab).
- **Arabic and RTL:** Instance names may be Arabic; see DISC-007 for the octet budget. The Nearby sheet mirrors in RTL.

### DISC-002 mDNS responder startup probing

- **Parent / sub-features:** DISC-001.
- **What it does:** Before advertising, the device probes the network for its chosen instance name so two devices never claim the same name. Probing runs on startup, on wake from sleep and on any network change event.
- **Rules and edge cases:**
  1. Probe with qtype ANY (255) for the desired name, so one question covers all record types (RFC 6762 section 8.1).
  2. Wait a random delay uniform in 0 to 250 ms before the first probe.
  3. Send three probes, 250 ms apart; if no conflicting response arrives within 250 ms after the third, the name is free (about 750 ms total).
  4. The prober must not consult its own cache; only live conflicting responses count.
  5. Probes are sent as QU questions with the unicast-response bit set, so a defending host can answer by unicast at once.
  6. A host defending its name answers a probe immediately, without the usual random response delay.
  7. Probing re-runs in full on wake from sleep and on a link-change event, not only at app start.
- **Data:** Probing state per advertised record: `probing`, `announced`, `conflicted` (`new`, held in memory, not persisted).
- **API and events:** Internal: `ProbeRunner.run(name)` resolving to `unique` or `conflict` (`new`).
- **UI:** No direct UI; a conflict surfaces through DISC-003 rename notice.
- **Repo placement:** `packages/core/src/discovery/probe.ts` (`new`).
- **Dependencies:** DISC-001, DISC-003.
- **Acceptance:**
  - [ ] Three probes go out 250 ms apart after an initial random delay under 250 ms.
  - [ ] A conflicting response at any point resets the record to probing.
  - [ ] Cached records never answer a probe.
  - [ ] Wake-from-sleep triggers a fresh probe cycle.
- **Test plan:** Unit tests with a fake clock and scripted responses; integration test with two responder instances on one interface.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.1 (RFC 6762 section 8.1, verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior; names are compared as octets after NFC normalization (DISC-007).

### DISC-003 Name conflict resolution and automatic rename

- **Parent / sub-features:** DISC-002.
- **What it does:** When two devices claim the same instance name, probing decides the winner. The loser stops using the name, picks a new one programmatically, probes again and persists the result.
- **Rules and edge cases:**
  1. A conflict is a response with the same name, record type and class but different rdata; identical rdata from another host is never a conflict (proxies are allowed).
  2. Any conflicting record in any section of any response counts, solicited or not.
  3. The loser must immediately return to probing state and stop using the name.
  4. Rename order (proposal): append ` (2)`, then ` (3)`, incrementing until unique, matching the documented recovery pattern; the suffix is ASCII so Arabic base names stay intact.
  5. The chosen name persists across restarts and power cycles, so a renamed device keeps its identity.
  6. The user sees a one-line notice: the old name, the new name, and that nothing was lost.
  7. The logical peer id does not change on rename: `PeerIdentity` keeps `device_id` stable and records `name_conflict_suffix` (proposal in research section 12).
- **Data:** `peer_identity` table (`new`): `device_id`, `display_name`, `name_conflict_suffix`, `updated_at`.
- **API and events:** Emits `renamed(oldName, newName)` on the discovery event stream.
- **UI:** Toast plus an entry in the Nearby sheet showing the granted name.
- **Repo placement:** `packages/core/src/discovery/naming.ts` (`new`).
- **Dependencies:** DISC-002.
- **Acceptance:**
  - [ ] A forced collision renames the second device and the new name survives restart.
  - [ ] The winner keeps its name without interruption.
  - [ ] `device_id` is unchanged across the rename.
- **Test plan:** Unit tests on suffix increment and persistence; manual two-device collision script. Acceptance item 2 of the research proposal (rename persists across restart) is adopted, unexecuted.
- **Sources:** `../research/local-discovery-sync-08.md` sections 3.2 and 12 (RFC 6762 section 9; verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic base names are valid; the suffix is appended after the Arabic text and does not break NFC normalization.

### DISC-004 Announcing and goodbye packets

- **Parent / sub-features:** DISC-002.
- **What it does:** After probing succeeds, the device announces its records unsolicited. On clean shutdown it sends a goodbye packet so peers drop it within about a second instead of waiting for cache expiry.
- **Rules and edge cases:**
  1. Announcing sends unsolicited responses for the verified unique records.
  2. On clean shutdown, send the same records with TTL 0 (goodbye).
  3. Receivers of a goodbye do not delete at once: they set TTL 1 and delete one second later, so a cooperating responder has one second to rescue the record.
  4. Unique records carry the cache-flush bit, so stale duplicates older than one second are flushed.
  5. An unclean exit (crash, battery pull) sends no goodbye; peers rely on TTL expiry (DISC-005).
- **Data:** None new; uses the probing state from DISC-002.
- **API and events:** Emits `lost(instanceName)` locally when a goodbye for a known peer arrives and its one-second grace passes.
- **UI:** Peer rows leave the Nearby sheet within about a second of a clean peer shutdown.
- **Repo placement:** `packages/core/src/discovery/announce.ts` (`new`).
- **Dependencies:** DISC-002, DISC-005.
- **Acceptance:**
  - [ ] A clean peer shutdown removes the peer row within two seconds.
  - [ ] An unclean shutdown removes the row only after cache expiry.
  - [ ] Goodbye processing waits the one-second rescue window before deleting.
- **Test plan:** Unit tests on the goodbye grace timer; manual kill-versus-quit script on two devices.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.3 (RFC 6762 section 10, verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-005 Query cache TTL and refresh

- **Parent / sub-features:** DISC-001.
- **What it does:** Browsing devices cache discovered records with bounded lifetimes and re-query before expiry, balancing freshness against multicast traffic.
- **Rules and edge cases:**
  1. Records whose name is a host name, or whose rdata contains a host name (A, AAAA, SRV, reverse PTR), use a TTL of 120 seconds.
  2. All other records use a TTL of 75 minutes (4500 seconds).
  3. An active browser re-queries when a cached record reaches 80 percent of its TTL, about once per 60 minutes at the 75-minute TTL.
  4. Stale data may persist a little over an hour in the worst case; the UI never presents a cached peer as currently reachable without a fresh resolve.
  5. `last_seen` on a peer row is updated only by a live response, never by cache reads.
- **Data:** `discovered_peers.last_seen` (epoch ms), `state` transitions to `lost` on expiry or goodbye.
- **API and events:** Emits `lost(instanceName)` on TTL expiry.
- **UI:** Peer rows show last-seen as relative time; a stale row is visually marked before it is removed.
- **Repo placement:** `packages/core/src/discovery/cache.ts` (`new`).
- **Dependencies:** DISC-001, DISC-004.
- **Acceptance:**
  - [ ] Host-tied records expire after 120 seconds without refresh.
  - [ ] Refresh queries fire at 80 percent of TTL.
  - [ ] The UI distinguishes live peers from cached-but-unverified peers.
- **Test plan:** Unit tests with a fake clock; assert refresh timing and `last_seen` updates.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.3 (RFC 6762 section 10, verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Relative time strings are localized and use Arabic numerals when the locale calls for them (see area 13).

### DISC-006 Response rules and known-answer suppression

- **Parent / sub-features:** DISC-001.
- **What it does:** Responders answer only for records they own, and suppress answers the querier already has, keeping multicast chatter low on busy networks.
- **Rules and edge cases:**
  1. A responder never puts cached records in its responses; only the authoritative source answers for a record.
  2. Matching follows DNS rules: name match, record type match unless the query type is ANY, class match unless the query class is ANY.
  3. Responses never contain questions; questions inside a received response are ignored.
  4. For shared records, absence is inferred from silence; error responses such as NXDOMAIN are never sent on the multicast channel.
  5. Known-answer suppression: do not answer when the query already carries the answer with a TTL at least half of the true value; if the supplied TTL is below half, answer so the cache refreshes before expiry.
  6. A lost packet reads as not there for shared records, so browsing treats silence as absence, never as an error.
- **Data:** None new.
- **API and events:** None new; behavior is inside the responder.
- **UI:** None.
- **Repo placement:** `packages/core/src/discovery/responder.ts` (`new`).
- **Dependencies:** DISC-001.
- **Acceptance:**
  - [ ] A query carrying a fresh known answer gets no duplicate reply.
  - [ ] A query with a stale (under half TTL) known answer gets a reply.
  - [ ] No error response is ever multicast.
- **Test plan:** Unit tests over scripted query and response sequences.
- **Sources:** `../research/local-discovery-sync-08.md` section 3.4 (RFC 6762 sections 6 and 7, verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** No direction-specific behavior.

### DISC-007 DNS-SD service instance naming

- **Parent / sub-features:** DISC-001.
- **What it does:** Each device advertises one service instance name of the form `<Instance>.<Service>.<Domain>`. The instance part is user-facing, editable and safe for Arabic.
- **Rules and edge cases:**
  1. The instance name must not contain ASCII control characters 0x00 to 0x1F or 0x7F; spaces, case, punctuation and non-Roman text are all allowed.
  2. The instance name is stored as one DNS label of canonical precomposed UTF-8 (NFC).
  3. The label limit is 63 octets: about 15 characters worst case, up to 21 BMP characters, about 31 Arabic characters at 2 octets each (computed from the octet cap, not a stated figure).
  4. Proposal: cap editable names at 30 characters and validate by encoded UTF-8 octet length, never by character count.
  5. The default name is short and descriptive (device owner-chosen label or device model), never a MAC address, serial number or hex string.
  6. The name is user-configurable but works with no configuration.
  7. Punycode and other ASCII-compatible encodings are never used on the wire (RFC 6762 Appendix F).
  8. The service part is `_learninghub-sync._tcp` (proposal) and the domain is `local.` for link-local mDNS.
- **Data:** `peer_identity.display_name` validated on save; rejected over-length input shows the octet budget.
- **API and events:** Validation error `name_too_long` carries the octet count and the limit.
- **UI:** Settings field with live character and octet counters; Nearby sheet rows show the name verbatim.
- **Repo placement:** `packages/core/src/discovery/naming.ts` (`new`), validation tests `packages/core/tests/discovery-naming.test.ts` (`new`).
- **Dependencies:** DISC-001, DISC-003.
- **Acceptance:**
  - [ ] A 30-character Arabic instance name registers and appears intact on a second device (adopts research acceptance item 1, unexecuted).
  - [ ] A name that exceeds 63 octets is rejected before publish with the budget shown.
  - [ ] The same Arabic word in two byte forms normalizes to one name (NFC).
  - [ ] The default name contains no MAC or serial string.
- **Test plan:** Unit tests on NFC normalization and octet counting; two-device manual script with an Arabic name.
- **Sources:** `../research/local-discovery-sync-08.md` sections 4.1, 3.5 and 9 (RFC 6763 name grammar, RFC 6762 Appendix F; verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic names are fully supported within the octet budget; display follows the name's own direction inside an RTL-mirrored row.

### DISC-008 DNS-SD TXT record metadata

- **Parent / sub-features:** DISC-001.
- **What it does:** The advertised TXT record carries the small amount of metadata a peer needs before pairing: protocol version and capability flags. It never carries content or personal data.
- **Rules and edge cases:**
  1. TXT entries are `key=value` strings; the key is everything before the first `=`, and later `=` characters belong to the value.
  2. Unknown keys must be silently ignored, so older and newer app versions interoperate.
  3. Keep the total TXT size under 400 bytes so it fits a 512-byte DNS message; over 1300 bytes is never sent (hard guidance).
  4. Some hardware caps TXT at 256 bytes (documented chipset behavior), so the required key set fits in 200 bytes.
  5. Proposed keys and nothing else: `v` (protocol version), `caps` (comma list such as `lan,ble`), `did` (opaque stable device id hash, not a raw serial).
  6. A TXT payload over the publish cap is rejected locally before advertising; the app never relies on the network to truncate.
  7. Schema drift is invisible on the wire (unknown keys ignored), so version negotiation uses the explicit `v` key, not key presence.
- **Data:** TXT map stored on `discovered_peers.txt` JSON after resolve.
- **API and events:** Validation error `txt_too_large` with the byte count.
- **UI:** None direct; version mismatch surfaces as a peer row badge.
- **Repo placement:** `packages/core/src/discovery/txt.ts` (`new`).
- **Dependencies:** DISC-001.
- **Acceptance:**
  - [ ] A 390-byte TXT payload survives a round trip; 1400 bytes is rejected before publish (adopts research acceptance item 4, unexecuted).
  - [ ] An unknown key from a newer peer is ignored without error.
  - [ ] The published TXT never contains a name, email or content field.
- **Test plan:** Unit tests on parsing, size caps and unknown-key tolerance.
- **Sources:** `../research/local-discovery-sync-08.md` section 4.2 (RFC 6763 TXT rules; verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Keys and values are ASCII; no direction-specific behavior.

### DISC-009 Service types, subtypes and SRV selection

- **Parent / sub-features:** DISC-001.
- **What it does:** The app registers one primary service type and uses subtypes to narrow browsing, so a scan can filter to, for example, only devices that host a shared study group.
- **Rules and edge cases:**
  1. The service type follows `_<service>._tcp` syntax; new types should be reserved through IANA, which keeps the authoritative list.
  2. Subtypes narrow browsing without changing the instance name: a query for `_group._sub._learninghub-sync._tcp.local.` returns only group hosts.
  3. Clients honor SRV priority and weight: lower priority wins; equal priority is chosen randomly in proportion to weight.
  4. Where no preference exists, priority and weight are both zero.
  5. The port is never hardcoded: the listener binds port 0 and publishes the granted port, and clients read it from the SRV record at resolve time.
- **Data:** `discovered_peers.port`, `host` filled at resolve time.
- **API and events:** `resolve` is an explicit second step after `found`, emitting `resolved` with host and port or `failed(code)`.
- **UI:** Filter chips on the Nearby sheet map to subtypes.
- **Repo placement:** `packages/core/src/discovery/browse.ts` (`new`).
- **Dependencies:** DISC-001, DISC-007.
- **Acceptance:**
  - [ ] A subtype query returns only matching peers.
  - [ ] A peer advertising port 0 behavior is connectable through its published port.
  - [ ] Equal-priority peers are spread by weight over repeated resolves.
- **Test plan:** Unit tests on SRV selection; integration test with multi-instance advertisements.
- **Sources:** `../research/local-discovery-sync-08.md` sections 4.3 and 5.1 (RFC 6763 SRV and subtypes; Android NSD port rule; verified).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Subtype and service names are ASCII; no direction-specific behavior.

### DISC-010 Nearby sheet discovery states

- **Parent / sub-features:** DISC-001.
- **What it does:** The Nearby sheet is the single screen where the user sees scanning state, found peers, failures and permission problems, and starts pairing.
- **Rules and edge cases:**
  1. States: Idle, Scanning, Peer found, Empty, Error (with the platform failure code), Denied (permission missing, with a path to system settings).
  2. A peer row shows instance name, transport badge (Wi-Fi or Bluetooth), last-seen relative time and protocol version badge when it mismatches.
  3. Denying the platform local-network permission lands the sheet in the Denied state with an explanation and a button that opens system settings, never an empty list (adopts research acceptance item 5, unexecuted).
  4. Rows leave within about two seconds of a peer goodbye; stale rows are marked before removal.
  5. The sheet never shows a spinner for more than one scan window (proposal: 10 seconds) without moving to Empty or Error.
  6. Pull to refresh restarts discovery; it never stacks a second discovery session on a running one.
- **Data:** Reads `discovered_peers`; no new fields.
- **API and events:** Subscribes to the discovery event stream (found, resolved, lost, failed).
- **UI:** Nearby sheet as above; empty art plus a one-line explanation per state.
- **Repo placement:** `apps/web/app/nearby/page.tsx` (`new`), components `apps/web/src/components/nearby/` (`new`), state hook reading `packages/core/src/discovery/` (`new`).
- **Dependencies:** DISC-001, DISC-004, DISC-008, platform permission entries (PLAT-004, PLAT-020, PLAT-041, PLAT-060).
- **Acceptance:**
  - [ ] Every state above is reachable and renders in a storybook or test page.
  - [ ] The Denied state offers the settings path on each platform.
  - [ ] No duplicate discovery session after repeated refreshes.
- **Test plan:** UI state tests; manual two-device walkthrough including permission denial.
- **Sources:** `../research/local-discovery-sync-08.md` sections 8, 10 and 12 (Apple denial behavior, failure catalogue, proposed screen; verified and proposal parts marked).
- **Baseline:** [ ] New.
- **Arabic and RTL:** The sheet mirrors in RTL; transport badges stay LTR icons with localized labels.
