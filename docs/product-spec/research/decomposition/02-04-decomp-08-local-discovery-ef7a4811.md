> Bro decomposition batch 1, stable-parent replacement (841 raw set). Raw lines only, no feature credit. Data only.

# Decomposition 04 — chunk 08 (local discovery: mDNS, DNS-SD, NSD, Wi-Fi Direct, BLE, Apple LAN privacy)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/08-local-discovery-sync-81335fc0.md` (386 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Licence gaps ride on the rows: RFC rows hold only the per-document IETF notice (Legal Provisions page unretrieved) [U]; Android rows hold the Google for Developers site-policies page (CC BY 4.0 / Apache 2.0 for code) but the per-page licence of each Android page is unresolved [U]; Apple rows are summarized only, no reuse clause observed, license unknown [U]; Bluetooth SIG terms restrict non-member use to evaluation and no SIG spec text was read [U].

Parent-ID scheme: every bullet carries `[<parent-row-id>]` as its first token. That ID links the bullet to its row's Class, Artifact+URL+Retrieved, Access disposition and Acceptance-check block, which are stated once per row. Grouped per-block metadata is valid only through that link; a bullet is never read without its row context. Audit bullets carry `[AUDIT]`.

### D-08-F1 — mDNS startup probing (RFC 6762 §8.1)

Class: SOURCED
Artifact: 08 §3.1 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29 (01:43–01:44 EET)
Access: RFC per-document notice only; Legal Provisions unretrieved [U]
Acceptance check (proposed, unexecuted): a forced name collision renames the second instance and the granted name persists across restart.

- [D-08-F1] (SOURCED) st: a responder MUST probe then announce at startup, wake from sleep, link change, or any relevant connectivity change
- [D-08-F1] (SOURCED) b: probe with the desired name and class (usually 1) and qtype ANY (255); multiple questions may share one probe message
- [D-08-F1] (SOURCED) f: first probe after a random delay uniform in 0–250 ms; second and third probes 250 ms apart
- [D-08-F1] (SOURCED) f: success when no conflicting response arrives by 250 ms after the third probe (750 ms total from first probe)
- [D-08-F1] (SOURCED) b: probes SHOULD be QU questions (unicast-response bit) so a defender can answer immediately
- [D-08-F1] (SOURCED) b: the prober MUST NOT consult its cache; only live conflicting responses count
- [D-08-F1] (SOURCED) b: a defender SHOULD respond immediately, exempt from the usual random-delay rule
- [D-08-F1] (SOURCED) b: probing is the one documented exception to the ≥1 s apart / doubling repetition rule

### D-08-F2 — mDNS conflict resolution (RFC 6762 §9)

Class: SOURCED
Artifact: 08 §3.2 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): after losing a conflict, the device stops using the name, picks a new one, probes, and informs the user or log.

- [D-08-F2] (SOURCED) f: conflict defined as same name+rrtype+rrclass with inconsistent rdata; identical rdata is never a conflict
- [D-08-F2] (SOURCED) b: any conflicting record in any section of any received response counts, solicited or not
- [D-08-F2] (SOURCED) st: the responder MUST immediately reset the conflicted record to probing state; the loser MUST stop using the name and reconfigure
- [D-08-F2] (SOURCED) st: a host not requiring uniqueness never perceives the conflict; the uniqueness-requiring host resolves it alone
- [D-08-F2] (SOURCED) b: recommended recovery order: rename programmatically (append model or increment a number) → re-probe until unique → persist the new name → inform the user or operator
- [D-08-F2] (SOURCED) b: headless informing may be a log line, SNMP trap or nothing

### D-08-F3 — mDNS cache and TTL fields (RFC 6762 §10)

Class: SOURCED
Artifact: 08 §3.3 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): a clean shutdown removes the peer from other devices' lists within about one second via the goodbye path.

- [D-08-F3] (SOURCED) f: TTL SHOULD be 120 s for host-name records (A, AAAA, HINFO) and records whose rdata contains a host name (SRV, reverse PTR)
- [D-08-F3] (SOURCED) f: TTL 75 minutes (4500 s) for all other records
- [D-08-F3] (SOURCED) b: active queriers re-query at 80% of TTL (≈ one query per 60 min at 75-minute TTL); staleness can persist a little over an hour
- [D-08-F3] (SOURCED) b: on clean shutdown the host SHOULD send a goodbye packet (same record, TTL 0)
- [D-08-F3] (SOURCED) st: goodbye receivers SHOULD NOT delete immediately: set TTL 1 and delete one second later, allowing a one-second rescue
- [D-08-F3] (SOURCED) f: cache-flush bit = most significant bit of rrclass on verified-unique records; older records (>1 s) for that name/rrtype/rrclass expire one second later (so multi-packet RRSets are not self-flushed)

### D-08-F4 — mDNS response and suppression rules (RFC 6762 §6, §6.1, §7.1)

Class: SOURCED
Artifact: 08 §3.4 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): a querier that already holds an answer at ≥ half TTL receives no duplicate answer.

- [D-08-F4] (SOURCED) b: a responder MUST NOT put cached records in responses; only the authoritative source answers
- [D-08-F4] (SOURCED) b: matching: name match; rrtype matches qtype unless qtype ANY (255) or record is CNAME (5); rrclass matches unless qclass ANY
- [D-08-F4] (SOURCED) b: respond only with a positive answer or an authoritative negative for an owned unique record; for shared records non-existence is inferred from silence; NXDOMAIN and error responses MUST NOT be sent
- [D-08-F4] (SOURCED) b: responses MUST NOT contain questions; questions in received responses MUST be ignored
- [D-08-F4] (SOURCED) b: known-answer suppression: MUST NOT answer when the query's Answer Section carries the answer at ≥ half the correct TTL; MUST answer when below half so the cache refreshes before expiry

### D-08-F5 — mDNS text encoding (RFC 6762 Appendix F)

Class: SOURCED
Artifact: 08 §3.5 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): an Arabic instance name goes on the wire as raw UTF-8, never punycode.

- [D-08-F5] (SOURCED) b: Punycode and other ASCII-compatible encodings MUST NOT be used in mDNS messages
- [D-08-F5] (SOURCED) b: text in another representation must be converted to canonical precomposed UTF-8 before going on the wire

### D-08-F6 — DNS-SD name grammar (RFC 6763)

Class: SOURCED
Artifact: 08 §4.1 | URL: https://www.rfc-editor.org/rfc/rfc6763.txt | Retrieved: 2026-11-29 (01:43 EET)
Access: as D-08-F1
Acceptance check (proposed, unexecuted): an Arabic instance name of 30 characters registers and appears intact on a second device (30 ≈ the byte-budget guidance, not an RFC guarantee).

- [D-08-F6] (SOURCED) f: Service Instance Name = `<Instance>.<Service>.<Domain>`
- [D-08-F6] (SOURCED) f: `<Instance>` is arbitrary Net-Unicode text; MUST NOT contain ASCII control characters 0x00–0x1F or 0x7F; spaces, dots and non-Roman text otherwise allowed
- [D-08-F6] (SOURCED) s: instance naming SHOULD be user-configurable; the device SHOULD NOT require configuration before use; the default SHOULD be short and descriptive and SHOULD NOT embed a MAC address or serial number
- [D-08-F6] (SOURCED) f: instance stored as one DNS label of canonical precomposed UTF-8 (NFC)
- [D-08-F6] (SOURCED) f: 63-octet label limit; worst case 15 characters at 4 octets each; up to 21 BMP characters at 3 octets each
- [D-08-F6] (SOURCED) f: `<Service>` is two labels: underscore + IANA Service Name, then `_tcp` or `_udp`
- [D-08-F6] (SOURCED) f: `<Domain>` is `local.` for link-local or a conventional unicast domain; rich-text subdomains allowed

### D-08-F7 — DNS-SD TXT record rules (RFC 6763)

Class: SOURCED
Artifact: 08 §4.2 | URL: https://www.rfc-editor.org/rfc/rfc6763.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): a 390-byte TXT survives a round trip and a 1400-byte payload is rejected before publish (390/1400 are proposed thresholds inside RFC guidance, not RFC guarantees).

- [D-08-F7] (SOURCED) f: typical TXT total ≤ 200 bytes; keep under 400 bytes to fit a 512-byte DNS message; keep under 1300 bytes to fit a 1500-byte Ethernet packet; over 1300 bytes NOT RECOMMENDED
- [D-08-F7] (SOURCED) f: syntax: one `key=value` per attribute; key is everything before the first `=`; value everything after, including further `=`; no quoting needed
- [D-08-F7] (SOURCED) b: unknown keys MUST be silently ignored
- [D-08-F7] (SOURCED) f: some early mDNS-offload chipsets capped TXT at 256 bytes

### D-08-F8 — DNS-SD SRV selection and subtypes (RFC 6763, partially read)

Class: SOURCED
Artifact: 08 §4.3 | URL: https://www.rfc-editor.org/rfc/rfc6763.txt | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): a subtype query finds the service without changing its instance name.

- [D-08-F8] (SOURCED) b: clients read SRV priority and weight: lower priority preferred, equal priority random in proportion to weight; both SHOULD be zero when no preference (clause read in part; exact wording not quoted)
- [D-08-F8] (SOURCED) f: subtype browsing form: `_printer._sub._http._tcp.<Domain>`; the instance keeps its normal Service Instance Name

### D-08-F9 — Android NSD registration states (NsdManager)

Class: SOURCED
Artifact: 08 §5, §5.1 | URL: https://developer.android.com/training/connect-devices-wirelessly/nsd | Retrieved: 2026-11-29
Access: per-page licence unobserved [U]; Google for Developers site policies (CC BY 4.0, Apache 2.0 for code samples) held
Acceptance check (proposed, unexecuted): the app displays and persists the name returned by `onServiceRegistered`, not the requested name.

- [D-08-F9] (SOURCED) f: API surface: `NsdManager` from `Context.NSD_SERVICE`; `NsdManager.PROTOCOL_DNS_SD`; `NsdServiceInfo` carries name, type, port
- [D-08-F9] (SOURCED) st: `onServiceRegistered(info)` carries the name Android actually used, which may differ from the requested one
- [D-08-F9] (SOURCED) st: `onRegistrationFailed(info, errorCode)`; the app must branch on the error code
- [D-08-F9] (SOURCED) st: `onServiceUnregistered(info)` fires only after the app calls `unregisterService()` with that listener; `onUnregistrationFailed(info, errorCode)` exists
- [D-08-F9] (SOURCED) b: serviceName must be unique on the network; Android auto-renames conflicts ("NsdChat" → "NsdChat (1)"); the app must save the granted name
- [D-08-F9] (SOURCED) f: serviceType syntax `_<service>._<transport>`; new types should be reserved through IANA
- [D-08-F9] (SOURCED) b: bind port 0 and publish the assigned port; registration is asynchronous, dependent work belongs in `onServiceRegistered`

### D-08-F10 — Android NSD discovery and resolve states

Class: SOURCED
Artifact: 08 §5.2 | URL: https://developer.android.com/training/connect-devices-wirelessly/nsd | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): discovery stops when the activity pauses and no `found` events arrive afterwards ("within one second" is a proposal, not a source guarantee).

- [D-08-F10] (SOURCED) st: callbacks: `onDiscoveryStarted`, `onServiceFound` (name+type only, no address), `onServiceLost`, `onDiscoveryStopped`, `onStartDiscoveryFailed`, `onStopDiscoveryFailed`
- [D-08-F10] (SOURCED) st: `onServiceResolved(info)` yields `host` (InetAddress) and `port`; `onResolveFailed(info, errorCode)` exists; resolve is a separate asynchronous call per found service
- [D-08-F10] (SOURCED) b: the app's own broadcast comes back through `onServiceFound`; samples filter on name and type before connecting
- [D-08-F10] (SOURCED) b: discovery is expensive: stop when the activity pauses, restart on resume, unregister on close
- [D-08-F10] (SOURCED) u: whether Android 13+ `NEARBY_WIFI_DEVICES` is required for mDNS-based NSD is not stated on the page [U]

### D-08-F11 — Android Wi-Fi Direct permissions

Class: SOURCED
Artifact: 08 §6.1 | URL: https://developer.android.com/develop/connectivity/wifi/wifi-direct | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): with location mode off, discovery and peer requests fail in a way the UI names, not a silent empty list.

- [D-08-F11] (SOURCED) s: `ACCESS_FINE_LOCATION` required (with `maxSdkVersion="32"` when the app does not derive location from Wi-Fi)
- [D-08-F11] (SOURCED) s: `CHANGE_WIFI_STATE`, `ACCESS_WIFI_STATE` and `INTERNET` required (INTERNET because standard Java sockets are used)
- [D-08-F11] (SOURCED) s: `NEARBY_WIFI_DEVICES` required when targeting Android 13 (API 33)+; `usesPermissionFlags="neverForLocation"` only when the app does not derive location
- [D-08-F11] (SOURCED) st: system location mode must be enabled for `discoverPeers`, `discoverServices` and `requestPeers`

### D-08-F12 — Android Wi-Fi Direct broadcast state model

Class: SOURCED
Artifact: 08 §6.2 | URL: https://developer.android.com/develop/connectivity/wifi/wifi-direct | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): on Android 10+ the app reads current connection and this-device state via getters at initialization, not from sticky broadcasts.

- [D-08-F12] (SOURCED) st: `WIFI_P2P_STATE_CHANGED_ACTION` carries enabled/disabled (`EXTRA_WIFI_STATE`, `WIFI_P2P_STATE_ENABLED`)
- [D-08-F12] (SOURCED) st: `WIFI_P2P_PEERS_CHANGED_ACTION` means the peer list changed; the app then requests the list
- [D-08-F12] (SOURCED) st: `WIFI_P2P_CONNECTION_CHANGED_ACTION` and `WIFI_P2P_THIS_DEVICE_CHANGED_ACTION` are not sticky from Android 10

### D-08-F13 — Android Wi-Fi Direct discovery, connect and group fields

Class: SOURCED
Artifact: 08 §6.3 | URL: https://developer.android.com/develop/connectivity/wifi/wifi-direct | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): connect initiation success is never shown as a connection; connection state arrives only through `ConnectionInfoListener`.

- [D-08-F13] (SOURCED) b: `discoverPeers` returns immediately; success means initiation, not peers found; discovery stays active until a connection or group forms
- [D-08-F13] (SOURCED) f: peers arrive via `PeerListListener.onPeersAvailable(WifiP2pDeviceList)`, which also signals joins and leaves
- [D-08-F13] (SOURCED) f: `connect` takes a config copied from the chosen `WifiP2pDevice` (`deviceAddress`) with WPS configured (sample uses `WpsInfo.PBC`)
- [D-08-F13] (SOURCED) f: post-negotiation `WifiP2pInfo` fields: `groupFormed`, `isGroupOwner`, `groupOwnerAddress`; the group owner accepts incoming connections
- [D-08-F13] (SOURCED) b: a non-Wi-Fi-Direct device joins only with the group passphrase, read via `requestGroupInfo()` → `WifiP2pGroup.getPassphrase()`
- [D-08-F13] (SOURCED) b: the broadcast receiver registers in `onResume` and unregisters in `onPause`
- [D-08-F13] (SOURCED) u: group owner is chosen from power management, UI and service capabilities; the exact selection algorithm is not stated on the page [U]

### D-08-F14 — Android BLE permission matrix by target SDK

Class: SOURCED
Artifact: 08 §7.1 | URL: https://developer.android.com/develop/connectivity/bluetooth/bt-permissions | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): requesting any of the three Android 12+ permissions produces the system "Nearby devices" dialog exactly once per grant flow.

- [D-08-F14] (SOURCED) s: Android 12 (API 31)+: `BLUETOOTH_SCAN`, `BLUETOOTH_ADVERTISE`, `BLUETOOTH_CONNECT` are runtime permissions triggering the "Nearby devices" dialog
- [D-08-F14] (SOURCED) s: Android 12+: legacy `BLUETOOTH`/`BLUETOOTH_ADMIN` declared with `maxSdkVersion="30"` for compatibility
- [D-08-F14] (SOURCED) s: `ACCESS_FINE_LOCATION` only if scan results derive physical location; `neverForLocation` on `BLUETOOTH_SCAN` asserts the negative and filters some BLE beacons out of results
- [D-08-F14] (SOURCED) s: Android 11 and lower: `BLUETOOTH` plus `ACCESS_FINE_LOCATION` requested at runtime; the page does not classify `BLUETOOTH` as normal or dangerous [U]
- [D-08-F14] (SOURCED) s: Android 10/11 service use also needs `ACCESS_BACKGROUND_LOCATION` to discover devices
- [D-08-F14] (SOURCED) s: `BLUETOOTH_ADMIN` needed for initiating discovery or changing Bluetooth settings
- [D-08-F14] (SOURCED) b: Android 8.0+ alternative: Companion Device Manager scans without location permission and shows a system pairing UI, with less control

### D-08-F15 — BLE roles and GATT field model

Class: SOURCED
Artifact: 08 §7.2 | URLs: https://developer.android.com/develop/connectivity/bluetooth/bt-permissions ; https://developer.android.com/develop/connectivity/bluetooth/ble/ble-overview | Retrieved: 2026-11-29
Access: as D-08-F9
Acceptance check (proposed, unexecuted): any payload carried over BLE is wrapped in app-layer encryption, because pairing does not isolate it from other apps.

- [D-08-F15] (SOURCED) st: central scans, peripheral advertises; two peripherals or two centrals cannot talk to each other
- [D-08-F15] (SOURCED) st: GATT client sends requests, server fulfills them; client/server is independent of central/peripheral
- [D-08-F15] (SOURCED) f: GATT is the general spec for short data ("attributes") over BLE; ATT sits under it; each attribute is identified by a 128-bit UUID
- [D-08-F15] (SOURCED) f: a characteristic is one value plus 0..n descriptors; a descriptor carries human-readable description, acceptable range, unit; a service is a collection of characteristics
- [D-08-F15] (SOURCED) b: Android platform supports the central role
- [D-08-F15] (SOURCED) b: security caution stated on the page: data between BLE-paired devices is accessible to all apps on the user's device; sensitive data needs app-layer security

### D-08-F16 — Apple local network privacy privilege states (TN3179)

Class: SOURCED
Artifact: 08 §8.1 | URL: https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy | Retrieved: 2026-11-29
Access: license unknown / availability not verified [U]; summarized, not reproduced
Acceptance check (proposed, unexecuted): denying the prompt leaves the Nearby sheet in a documented Denied state with a path to Settings, not an empty list.

- [D-08-F16] (SOURCED) st: three states: undetermined (first local network operation triggers the alert), allowed (recorded, applied later), denied (operation blocked)
- [D-08-F16] (SOURCED) b: users change state in Settings > Privacy & Security > Local Network; an app enters the list after attempting access; MDM cannot configure it
- [D-08-F16] (SOURCED) f: platform support: iOS 14, iPadOS 14, macOS 15, visionOS 1; not tvOS or watchOS
- [D-08-F16] (SOURCED) f: `NSLocalNetworkUsageDescription` explains usage; `NSBonjourServices` lists registered/browsed service types; iOS multicast needs the `.networking.multicast` entitlement (macOS does not)
- [D-08-F16] (SOURCED) st: the system may deny the operation before the user answers the alert; apps should use waiting APIs (`waitsForConnectivity`) or retry logic

### D-08-F17 — Apple local network operation matrix (TN3179)

Class: SOURCED
Artifact: 08 §8.2 | URL: https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy | Retrieved: 2026-11-29
Access: as D-08-F16
Acceptance check (proposed, unexecuted): the app's first outbound TCP connect triggers exactly one alert; inbound listens do not.

- [D-08-F17] (SOURCED) f: a local network is an IP network on a broadcast-capable interface (Wi-Fi, Ethernet; not cellular or VPN); all multicast (224.0.0.0/4, ff00::/8) and 255.255.255.255 are local addresses
- [D-08-F17] (SOURCED) b: requires access: outgoing TCP; UDP unicast, multicast, broadcast sends; connecting a UDP socket; receiving UDP multicast or broadcast; resolving `.local` names; all Bonjour register/browse/resolve
- [D-08-F17] (SOURCED) b: does not require access: listening for / accepting incoming TCP; receiving UDP unicast; resolving non-local names via the system resolver
- [D-08-F17] (SOURCED) b: exceptions: local DNS server traffic, local proxy traffic, and traffic from WKWebView, SFSafariViewController and Safari; high-level Bonjour-based services (AirPlay, UIKit printing, DeviceDiscoveryUI, AccessorySetupKit) also exempt
- [D-08-F17] (SOURCED) b: checks sit in the networking stack and apply to Network framework, BSD sockets, URLSession and anything on them

### D-08-F18 — Apple Multipeer Connectivity service-type rule

Class: SOURCED
Artifact: 08 §8.3 | URLs: https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy ; https://developer.apple.com/documentation/multipeerconnectivity | Retrieved: 2026-11-29
Access: as D-08-F16
Acceptance check (proposed, unexecuted): a session whose service type is missing from `NSBonjourServices` fails in a documented way during development.

- [D-08-F18] (SOURCED) b: Multipeer Connectivity uses Bonjour internally, so all Bonjour guidance applies
- [D-08-F18] (SOURCED) f: the session service type must appear in `NSBonjourServices` with a leading underscore and trailing `._tcp` (`waffle-varnish` → `_waffle-varnish._tcp`)

### D-08-F19 — Apple platform-specific edge behaviors (TN3179)

Class: SOURCED
Artifact: 08 §8.4 | URL: https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy | Retrieved: 2026-11-29
Access: as D-08-F16
Acceptance check (proposed, unexecuted): permission behavior is verified on a physical device, never the simulator.

- [D-08-F19] (SOURCED) st: iOS app in background while undetermined: denied without the alert and not recorded; the next foreground operation shows the alert as if first
- [D-08-F19] (SOURCED) st: App Clips cannot perform local network operations; the simulator does not support local network privacy; Shared iPad shares one state across users
- [D-08-F19] (SOURCED) st: an alert can trigger while "off Wi-Fi", e.g. a Bonjour operation with peer-to-peer Wi-Fi enabled
- [D-08-F19] (SOURCED) st: app extensions share the container's state; background-assumed extension types are denied while undetermined; packet tunnel, app proxy and DNS proxy providers have access regardless
- [D-08-F19] (SOURCED) st: macOS: state is per user account; launchd daemons, root processes and Terminal/SSH tools are allowed automatically; launchd agents are not
- [D-08-F19] (SOURCED) st: macOS: the spawning app is responsible for helpers (alert names the app); very short-lived processes may get no alert (FB16131937); multiple installed versions can confuse System Settings (FB15568200)
- [D-08-F19] (SOURCED) s: macOS overrides: user defaults `AllowedEthernetLocalNetworkAddresses` / `AllowedWiFiLocalNetworkAddresses` (domain `.apple.network.local-network`) take CIDR ranges every program may reach

### D-08-F20 — Arabic/RTL bounds at the discovery layer

Class: SOURCED
Artifact: 08 §9 | URLs: as F5/F6 (RFC 6762 Appendix F; RFC 6763) | Retrieved: 2026-11-29
Access: as D-08-F1
Acceptance check (proposed, unexecuted): instance-name length is enforced by measuring the UTF-8 byte length of the NFC-normalized string, never by counting characters.

- [D-08-F20] (SOURCED) b: Arabic base letters and combining marks cost 2 octets each in UTF-8, so the 63-octet label holds at most ~31 code points, fewer with diacritics (arithmetic on the sourced cap; rough bound, not a safe product limit)
- [D-08-F20] (SOURCED) b: normalization matters: the same Arabic word can arrive in different byte forms and compare unequal
- [D-08-F20] (DUP) b: punycode forbidden / precomposed UTF-8 on the wire — same rule as D-08-F5, restated in the source file's Arabic section; counted once at F5
- [D-08-F20] (SOURCED) u: whether Android normalizes or reorders Arabic NSD instance names is not stated [U]
- [D-08-F20] (SOURCED) u: Wi-Fi Direct / BLE device names are displayed by system UI with no text-handling rules on the pages read [U]
- [D-08-F20] (SOURCED) u: the Apple alert and Settings strings are OS-localized; Arabic strings not observed [U]

### D-08-P1 — Nearby discovery UI and data model (proposal)

Class: PROPOSED
Artifact: 08 §12 | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): the six acceptance criteria in 08 §12 (Arabic-name registration, collision persistence, pause-stops-discovery, TXT thresholds, iOS Denied state, stop-timing) are each traceable to one model field or state.

- [D-08-P1] (PROPOSED) st: "Nearby" sheet with three states: Idle, Scanning, Peer found; peer row shows instance name, transport badge, last-seen time
- [D-08-P1] (PROPOSED) f: `DiscoveredPeer { id, instance_name, service_type, transport, host, port, txt: map, first_seen, last_seen, state: found|resolved|lost }`
- [D-08-P1] (PROPOSED) f: `SyncSession { id, peer_id, transport, started_at, ended_at, state: connecting|connected|failed, bytes_in, bytes_out, last_error }`
- [D-08-P1] (PROPOSED) f: `PeerIdentity { device_id, display_name, name_conflict_suffix }` tracks renamed instances as the same logical peer
- [D-08-P1] (PROPOSED) b: `DiscoveryController.start/stop` with a state stream (found, resolved, lost, failed(code)); resolve is an explicit second step mirroring both platforms
- [D-08-P1] (PROPOSED) b: treat the published instance name as mutable; treat TXT as an open map well under 400 bytes; app-layer encryption on any BLE payload; keep names under ~30 characters when Arabic is expected

## Audit — excluded, not counted as evidence

- [AUDIT] (AUDIT) x: the 13-type coverage matrix and source/licence tables — orientation and provenance, folded into row Access fields
- [AUDIT] (AUDIT) x: the §10 limits/failure-modes table — restatements of row behaviors; its enforceable content lives on the rows above
- [AUDIT] (AUDIT) x: §11 gap list — carried as [U] lines on the relevant rows, not separate rows
- [AUDIT] (AUDIT) x: §13 counts — bookkeeping
- [AUDIT] (AUDIT) x: Bluetooth SIG content — no specification text was read (terms restrict use to evaluation); only the landing-page compliance statement exists in the source and it asserts no implementable behavior, so no row was created for it

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: RFC 6762 also appears in research chunk 09 (different sections: packet rules); Android BLE and Apple surfaces also appear in chunk 09 (lifecycle, not permissions). Chunk 09's proposal section states it extends 08 §12. Flagged for arbitration, not merged.
