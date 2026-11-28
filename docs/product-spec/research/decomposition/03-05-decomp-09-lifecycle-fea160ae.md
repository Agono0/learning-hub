> Bro decomposition batch 1. Raw lines only, no distinct-feature credit, parent link per bullet must be kept. Data only.

# Decomposition 05 — chunk 09 (mDNS packet rules, BLE scan/GATT lifecycle, Apple NWBrowser)

Lane: decomposition. Held-file work only: nothing retrieved, nothing executed, no checks run. Input: `/downloads/09-local-discovery-lifecycle-6655f9b3.md` (188 raw lines, retrieved 2026-11-29).
Unit: one raw detailed spec line per tagged bullet. Tags: f = field, s = setting, st = state, b = behavior. Every spec line carries its class: (SOURCED), (PROPOSED), (DUP), (AUDIT). [U] marks an unverified claim carried from the source file.
Licence gaps ride on the rows: RFC rows hold only the per-document IETF notice (Legal Provisions unretrieved) [U]; Android per-page licence unresolved, site-policies page held [U]; Apple summarized only, license unknown [U]; Bluetooth SIG specification text unread (evaluation-only terms) [U].

### D-09-F1 — mDNS duplicate question suppression (RFC 6762 §7.3)

Class: SOURCED
Artifact: 09 §3.1 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29 (01:45 EET)
Access: RFC per-document notice only; Legal Provisions unretrieved [U]
Acceptance check (proposed, unexecuted): two queriers asking the same question on one link result in one visible query stream, and both still receive answers.

- (SOURCED) b: if a host about to send or retransmit a query sees another host send the same "QM" question, and that query's Known-Answer Section holds nothing the host would not also put in its own, it SHOULD treat its own query as already sent
- (SOURCED) b: purpose stated by the RFC: several queriers asking for the same records need not all keep asking

### D-09-F2 — mDNS duplicate answer suppression (RFC 6762 §7.4)

Class: SOURCED
Artifact: 09 §3.2 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-09-F1
Acceptance check (proposed, unexecuted): a responder stays silent after seeing an equal answer at not-less TTL, and answers when the seen TTL is lower than its own.

- (SOURCED) b: if a host about to send an answer sees another host send a response containing the same answer record whose TTL is not less than the TTL it would have given, it SHOULD treat its answer as sent and stay silent

### D-09-F3 — mDNS source-address validation (RFC 6762 §11)

Class: SOURCED
Artifact: 09 §3.3 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-09-F1
Acceptance check (proposed, unexecuted): a response injected from an off-link source is silently discarded, and a misconfigured subnet reads as "no peers", never as spoofed data.

- (SOURCED) f: all mDNS responses, including unicast ones, SHOULD be sent with IP TTL 255 (older queriers discard anything else)
- (SOURCED) b: a host querying a link-local destination (224.0.0.251, FF02::FB) MUST accept only responses originating on the local link and silently discard the rest (anti-spoofing)
- (SOURCED) f: Test A: a response destined to 224.0.0.251 or FF02::FB is deemed local regardless of source (overlapped subnets still work)
- (SOURCED) f: Test B IPv4: source is local when `(I & M) == (P & M)` for an interface address I, mask M and packet source P
- (SOURCED) f: Test B IPv6: source is on-link when its first n bits match any on-link prefix of the interface, n = prefix length
- (SOURCED) b: responder side: a query from an apparently non-local source SHOULD be answered by multicast even when unicast was requested, because the unicast reply would probably be dropped

### D-09-F4 — `.local.` names are opaque protocol identifiers (RFC 6762 §12)

Class: SOURCED
Artifact: 09 §3.4 | URL: https://www.rfc-editor.org/rfc/rfc6762.txt | Retrieved: 2026-11-29
Access: as D-09-F1
Acceptance check (proposed, unexecuted): an Arabic UI renders `.local.` in Latin characters, untranslated, inside any name it displays.

- (SOURCED) b: `.local.` names have only local significance, as do the link-local reverse domains `254.169.in-addr.arpa.` and `8/9/a/b.e.f.ip6.arpa.`
- (SOURCED) b: they function as protocol identifiers, not user-visible identifiers, and should be treated as opaque
- (SOURCED) b: the string "local" should not be translated or localized, in the same way "localhost" is not

### D-09-F5 — Android BLE scanning discipline

Class: SOURCED
Artifact: 09 §4 | URL: https://developer.android.com/develop/connectivity/bluetooth/ble/find-ble-devices | Retrieved: 2026-11-29
Access: per-page licence unobserved [U]; site-policies page held
Acceptance check (proposed, unexecuted): a scan with a 10-second deadline stops itself and reports `stopped_reason: timeout`.

- (SOURCED) f: entry point `startScan` on the BLE scanner with a `ScanCallback`; results arrive only through that callback; `stopScan` takes the same callback
- (SOURCED) b: battery guidance: stop as soon as the wanted device is found; never scan in a loop; always set a time limit (a previously available device may have moved out of range)
- (SOURCED) s: the sample stops scanning after 10 seconds (`SCAN_PERIOD = 10000`) via a posted delayed stop
- (SOURCED) f: the scanner comes from the adapter (`bluetoothAdapter.bluetoothLeScanner`)

### D-09-F6 — Android GATT connect step

Class: SOURCED
Artifact: 09 §5.1 | URL: https://developer.android.com/develop/connectivity/bluetooth/ble/connect-gatt-server | Retrieved: 2026-11-29
Access: as D-09-F5
Acceptance check (proposed, unexecuted): an unknown device address produces a `failed` state carrying the platform error, with no crash.

- (SOURCED) b: `BluetoothAdapter.getRemoteDevice(address)` throws `IllegalArgumentException` for an unmatched address; the caller must catch it and report a failed connect
- (SOURCED) st: `BluetoothAdapter.getDefaultAdapter()` may return null; the sample's `initialize()` returns a boolean and the activity finishes on false
- (SOURCED) f: `connectGatt(Context, autoConnect, BluetoothGattCallback)` returns a `BluetoothGatt` for client operations; `autoConnect` controls connecting as soon as the device becomes available
- (SOURCED) b: the three-argument `connectGatt` is deprecated at API level 37; the docs point to the newer form

### D-09-F7 — Android GATT connection states

Class: SOURCED
Artifact: 09 §5.2 | URL: https://developer.android.com/develop/connectivity/bluetooth/ble/connect-gatt-server | Retrieved: 2026-11-29
Access: as D-09-F5
Acceptance check (proposed, unexecuted): the app never collapses connection, discovery, read, write and notification into one "ready" state.

- (SOURCED) st: `onConnectionStateChange(gatt, status, newState)` with `newState` compared against `BluetoothProfile.STATE_CONNECTED` and `STATE_DISCONNECTED`
- (SOURCED) b: the sample maps these to internal constants 0 (disconnected) and 2 (connected) with app-level broadcasts; the bound-service routing is sample structure, not a platform requirement
- (SOURCED) st: connection, discovery, read, write and notification each have their own asynchronous callback and status; there is no single "ready" state

### D-09-F8 — Android GATT operations and two-step notification enable

Class: SOURCED
Artifact: 09 §5.3 | URL: https://developer.android.com/develop/connectivity/bluetooth/ble/transfer-ble-data | Retrieved: 2026-11-29
Access: as D-09-F5
Acceptance check (proposed, unexecuted): a notification subscription is marked active only after the CCC descriptor write callback returns success.

- (SOURCED) b: service discovery is the first step after connecting; `discoverServices()` queries services, characteristics and descriptors from the remote device
- (SOURCED) st: `onServicesDiscovered(gatt, status)` with `status == BluetoothGatt.GATT_SUCCESS` meaning success; services then read via `getServices()`
- (SOURCED) b: `readCharacteristic` is asynchronous, value arrives in `onCharacteristicRead`; `writeCharacteristic` follows the same pattern
- (SOURCED) b: enabling notifications takes two steps: `setCharacteristicNotification(characteristic, true)` locally, plus writing the Client Characteristic Configuration descriptor with `BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE` via `writeDescriptor`
- (SOURCED) st: setting the local flag alone does not make the peripheral send updates; the descriptor write subscribes on the remote side; `onCharacteristicChanged` then fires on remote changes
- (SOURCED) b: the `BluetoothGatt` reference is kept so the connection can be closed when no longer needed

### D-09-F9 — Apple NWBrowser surface

Class: SOURCED
Artifact: 09 §6 | URLs: https://developer.apple.com/documentation/network/nwbrowser (+ structured JSON form) | Retrieved: 2026-11-29
Access: license unknown / availability not verified [U]; summarized, not reproduced
Acceptance check (proposed, unexecuted): without the service type declared in `NSBonjourServices` and local network access granted, the browser's empty result is surfaced as a permission/config state, not "no peers".

- (SOURCED) f: `NWBrowser` browses for network services; `init(for:using:)` takes the service type; `descriptor` and `parameters` expose what it was initialized with
- (SOURCED) f: `start(queue:)` starts browsing and sets the event queue; `cancel()` stops; `queue` is where events arrive
- (SOURCED) st: `state` plus `stateUpdateHandler` deliver browser state updates
- (SOURCED) f: `browseResults` lists discovered services as `NWBrowser.Result` (a set of services and changes from the last result); `browseResultsChangedHandler` delivers updates
- (SOURCED) f: related properties: `NSBonjourServices` and `NSLocalNetworkUsageDescription`
- (SOURCED) u: the exact `NWBrowser.State` case names were not retrievable (structured endpoint returned no page; HTML renders client-side) [U]
- (SOURCED) st: without `NSBonjourServices` declaration and local network access, the browser produces no results rather than a readable error

### D-09-F10 — Arabic/RTL notes at the lifecycle layer

Class: SOURCED
Artifact: 09 §7 | URLs: as D-09-F4 (RFC 6762 §12); API-shape observation for BLE | Retrieved: 2026-11-29
Access: as D-09-F1 / D-09-F5
Acceptance check (proposed, unexecuted): any Arabic payload in a BLE characteristic declares its encoding at the app layer, since the platform treats values as byte arrays.

- (DUP) b: `.local.` stays Latin and untranslated inside an Arabic UI — same rule as D-09-F4, restated in the source file's Arabic section; counted once at F4
- (SOURCED) u: BLE device and characteristic name handling is not covered by the Android pages read [U]
- (SOURCED) f: characteristic values are byte arrays; text interpretation, including any Arabic payload and its encoding, is app-defined (from the API shape)
- (SOURCED) u: Apple browse-result service names arrive as strings with no stated script constraint or normalization [U]

### D-09-P1 — Connection lifecycle and scan bookkeeping (proposal)

Class: PROPOSED
Artifact: 09 §10 (extends 08 §12) | no URL (design only)
Access: n/a (proposal)
Acceptance check (proposed, unexecuted): a peer disappearing mid-connection moves to `closing` then `failed`, and the UI never shows `ready` for it again without a new resolve.

- (PROPOSED) st: lifecycle chain `idle → scanning → found → resolving → connecting → discovering → ready → closing → failed(code)`, because both platforms expose exactly these asynchronous steps
- (PROPOSED) f: `PeerConnection { peer_id, transport, state, last_status_code, discovered_services: [uuid], subscribed_characteristics: [uuid], mtu_bytes, opened_at, closed_at }`
- (PROPOSED) f: `ScanSession { id, started_at, deadline_at, results_seen, stopped_reason: found|timeout|user }` makes the 10-second-style limit a stored fact, not a hardcoded constant
- (PROPOSED) b: a peer shown as usable only after characteristics are known; "connected" is never presented before discovery completes

## Audit — excluded, not counted as evidence

- (AUDIT) x: coverage matrix, source/licence tables, robots notes — folded into row Access fields
- (AUDIT) x: §8 limits table — restatement of row behaviors (off-link discard, scan battery, thrown exception, deprecation, no single ready state, CCC write gate, silent empty browse)
- (AUDIT) x: §9 gaps (NWBrowser.State cases, requestMtu/connection-priority, SIG spec text, no device testing) — carried as [U] lines on rows, not separate rows
- (AUDIT) x: the "no RTL mirroring at the protocol layer" line — analysis, not a sourced behavior; not given a row
- (AUDIT) x: chunk 09's explicit "no restatement of chunk 08 items" boundary — honored; nothing here re-counts 08 behaviors

## Counts (this file only)

- Raw lines: see per-file `wc -l` in the delivery report
- Spec lines by class: SOURCED / PROPOSED / DUP / AUDIT as tagged
- Cross-file flags: RFC 6762 shared with chunk 08 (different sections, per the source file's own boundary statement); Android BLE shared with chunk 08 (lifecycle vs permissions/roles); proposal extends 08 §12's model. Flagged for arbitration, not merged.
