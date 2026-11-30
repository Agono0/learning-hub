> Provisional bro chunk Local09 (replaces earlier copy, no added credit). Proposals, not platform contracts.

# Chunk 09 — Local discovery and sync, part 2: packet rules, connection lifecycle and data transfer

Scope: same topic as chunk 08, different mechanics. Documentation and open-spec only; no accounts, installs, purchases, code copying or implementation. Nothing tested on a device. Retrieval date 2026-11-29 (EET), times per source.

Unit: one raw detailed spec line = one behavior, field, limit, timer or permission an implementer would have to reproduce, with its source. No padding, no restatement of chunk 08 items.

New products in this chunk (not in chunk 08): Android BLE scanning, Android GATT client lifecycle and data transfer, Apple Network framework browsing surface. Chunk 08 covered mDNS probing/announcing/caching/conflict, DNS-SD naming, Android NSD, Android Wi-Fi Direct, Android BLE permissions and roles, Apple local network privacy. This chunk adds mDNS packet-level suppression and source-address rules that chunk 08 did not cover.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                                         |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing.                                                                                                                                      |
| 2   | Accessibility          | Nothing sourced. [U]                                                                                                                          |
| 3   | Offline                | Substantial: the whole connection lifecycle here runs with no server and no internet.                                                         |
| 4   | Security / privacy     | Moderate: source-address validation against spoofed answers, IP TTL 255, BLE notification enabling through a descriptor write. Sections 3, 6. |
| 5   | Integrations           | Moderate: GATT service/characteristic discovery is the device integration contract. Sections 5, 6.                                            |
| 6   | Analytics              | Nothing sourced.                                                                                                                              |
| 7   | Gamification           | Nothing sourced.                                                                                                                              |
| 8   | Social / collaboration | Thin: session and browse states are the transport for nearby collaboration; no social semantics in these APIs.                                |
| 9   | Content authoring      | Nothing.                                                                                                                                      |
| 10  | Moderation             | Nothing.                                                                                                                                      |
| 11  | Support                | Moderate: named failure callbacks and status codes are the only diagnosable signals. Sections 5, 6, 8.                                        |
| 12  | Onboarding             | Thin: scan time limits and battery guidance shape the first-run nearby flow. Section 4.                                                       |
| 13  | Bilingual / i18n       | One concrete finding: ".local." is a protocol identifier that must not be localized. Section 3.4.                                             |

## 2. Sources and licensing

| Source                             | URL                                                                                                                                                            | Retrieved | License / access                                                                                                                                                                                                                                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RFC 6762 §7.3, §7.4, §11, §12      | https://www.rfc-editor.org/rfc/rfc6762.txt                                                                                                                     | 01:45 EET | Free and open; document notice "Copyright (c) 2013 IETF Trust and the persons identified as the document authors. All rights reserved. This document is subject to BCP 78 and the IETF Trust's Legal Provisions Relating to IETF Documents". The Legal Provisions page itself was not retrieved. |
| Android — Find BLE devices         | https://developer.android.com/develop/connectivity/bluetooth/ble/find-ble-devices                                                                              | 01:45 EET | Per-page licence line not observed: the automated fetch returned article text only, no footer or version marker. Held instead: Google for Developers site policies (https://developers.google.com/terms/site-policies, retrieved 01:43 EET). Page-level licence and version [U].                 |
| Android — Connect to a GATT server | https://developer.android.com/develop/connectivity/bluetooth/ble/connect-gatt-server                                                                           | 01:45 EET | Per-page licence line not observed (same fetch limitation). Page-level licence and version [U].                                                                                                                                                                                                  |
| Android — Transfer BLE data        | https://developer.android.com/develop/connectivity/bluetooth/ble/transfer-ble-data                                                                             | 01:45 EET | Per-page licence line not observed (same fetch limitation). Page-level licence and version [U].                                                                                                                                                                                                  |
| Apple — NWBrowser API index        | https://developer.apple.com/documentation/network/nwbrowser (structured form: https://developer.apple.com/tutorials/data/documentation/network/nwbrowser.json) | 01:45 EET | License unknown / source availability not verified. developer.apple.com/terms/ returned an agreements index with no documentation-reuse clause captured; Apple material is summarized, not reproduced.                                                                                           |

Android licensing is not settled at page level here either, for the same reason as chunk 08: the fetched pages carried no footer, and lanes report different licences (CC BY 4.0 versus CC BY 2.5/Apache 2.0). The site-policies page is the only licence text held, and it speaks generally about Google Developers documentation. Treat every Android page in this chunk as page-level licence unknown and quote none of them at length.

Robots for developer.android.com, developer.apple.com and www.rfc-editor.org were checked before the first fetch of each domain for this topic (see chunk 08, section 2); no disallowed path was fetched in this chunk either.

## 3. mDNS packet-level rules (RFC 6762)

Sourced behavior. These are the rules chunk 08 did not cover.

### 3.1 Duplicate question suppression (§7.3)

If a host is about to send or retransmit a query and sees another host send a query containing the same "QM" question, and that query's Known-Answer Section holds nothing the host would not also put in its own Known-Answer Section, the host SHOULD treat its own query as already sent. Purpose stated in the RFC: when several queriers ask for the same records, they need not all keep asking.

### 3.2 Duplicate answer suppression (§7.4)

If a host is about to send an answer and sees another host send a response containing the same answer record, and that record's TTL is not less than the TTL the host would have given, the host SHOULD treat its own answer as sent and stay silent.

### 3.3 Source address check (§11)

| Rule            | Detail                                                                                                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Outgoing IP TTL | All mDNS responses, including unicast ones, SHOULD be sent with IP TTL 255, for backward compatibility with older queriers that discard anything else                                                                  |
| Acceptance rule | A host querying a link-local destination (224.0.0.251, FF02::FB) MUST only accept responses originating on the local link and silently discard the rest; otherwise a remote host could inject spoofed answers          |
| Test A          | A response whose destination address in the IP header is 224.0.0.251 or FF02::FB is deemed local regardless of source address, so overlapped subnets and misconfigured links still work                                |
| Test B, IPv4    | Otherwise the source is local if, for an address configured on the receiving interface, `(I & M) == (P & M)` where I and M are the interface address and mask and P is the packet source                               |
| Test B, IPv6    | Otherwise the source is on-link if the first n bits of the source match the first n bits of any on-link prefix for that interface, where n is the prefix length                                                        |
| Responder side  | If a query arrives from a source that looks non-local, the responder SHOULD answer by multicast even when unicast was requested, because a unicast reply from an apparently non-local address will probably be dropped |

### 3.4 Names ending in .local. (§12)

- `.local.` names have only local significance, as do the IPv4 link-local reverse domain `254.169.in-addr.arpa.` and the IPv6 link-local reverse domains `8.e.f.ip6.arpa.`, `9.e.f.ip6.arpa.`, `a.e.f.ip6.arpa.`, `b.e.f.ip6.arpa.`.
- They function as protocol identifiers rather than user-visible identifiers and should be treated as opaque.
- The string "local" should not be translated or localized, in the same way "localhost" is not.

## 4. Android BLE scanning

Source: https://developer.android.com/develop/connectivity/bluetooth/ble/find-ble-devices (retrieved 01:45 EET). Sourced behavior.

| Item             | Rule                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Entry point      | `startScan` on the BLE scanner, taking a `ScanCallback`; results arrive only through that callback                                                           |
| Stop             | `stopScan` with the same callback                                                                                                                            |
| Battery guidance | Stop as soon as the wanted device is found; never scan in a loop; always set a time limit, because a previously available device may have moved out of range |
| Example limit    | The sample stops scanning after 10 seconds (`SCAN_PERIOD = 10000`) via a posted delayed stop                                                                 |
| Scanner access   | The scanner comes from the adapter (`bluetoothAdapter.bluetoothLeScanner`)                                                                                   |

## 5. Android GATT client connection lifecycle

Source: https://developer.android.com/develop/connectivity/bluetooth/ble/connect-gatt-server (retrieved 01:45 EET). Sourced behavior.

### 5.1 Connecting

| Step                 | Detail                                                                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resolve device       | `BluetoothAdapter.getRemoteDevice(address)`; throws `IllegalArgumentException` when no device matches the address, so the caller must catch it and report a failed connect rather than crash |
| Adapter availability | `BluetoothAdapter.getDefaultAdapter()` may return null; the sample's `initialize()` returns a boolean and the activity finishes when it is false                                             |
| Connect call         | `connectGatt(Context, boolean autoConnect, BluetoothGattCallback)`; returns a `BluetoothGatt` used for GATT client operations                                                                |
| `autoConnect`        | Boolean: whether to connect automatically as soon as the device becomes available                                                                                                            |
| Deprecation          | The three-argument `connectGatt` is deprecated at API level 37; the docs point to the newer `connectGatt` form                                                                               |

### 5.2 Connection states

| Callback                                          | Fields                                                                                                                                                                                                                               |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `onConnectionStateChange(gatt, status, newState)` | `newState` compared against `BluetoothProfile.STATE_CONNECTED` and `BluetoothProfile.STATE_DISCONNECTED`; the sample maps these to internal constants 0 (disconnected) and 2 (connected) and broadcasts an app-level action for each |

The docs route state changes through a bound service and app broadcasts in the sample, but that is sample structure, not a platform requirement.

### 5.3 GATT client operations (from Transfer BLE data)

| Operation             | Behavior                                                                                                                                                                                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service discovery     | First step after connecting; `discoverServices()` queries services, characteristics and descriptors from the remote device                                                                                                                                                      |
| Discovery result      | `onServicesDiscovered(gatt, status)`, with `status == BluetoothGatt.GATT_SUCCESS` meaning success; services then read via `getServices()` returning `List<BluetoothGattService>`                                                                                                |
| Read                  | `readCharacteristic(characteristic)` is asynchronous; the value arrives in `onCharacteristicRead`                                                                                                                                                                               |
| Write                 | `writeCharacteristic` follows the same asynchronous pattern                                                                                                                                                                                                                     |
| Enable notifications  | `setCharacteristicNotification(characteristic, true)` locally, plus a descriptor write: take the descriptor whose UUID is the Client Characteristic Configuration, set its value to `BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE`, and call `writeDescriptor(descriptor)` |
| Notification delivery | Once enabled, `onCharacteristicChanged` fires when the characteristic changes on the remote device                                                                                                                                                                              |
| Close                 | The `BluetoothGatt` reference is kept so the connection can be closed when no longer needed                                                                                                                                                                                     |

The two-step notification enable matters: setting the local flag alone does not make the peripheral send updates; the descriptor write is what subscribes on the remote side.

## 6. Apple Network framework browsing surface

Source: https://developer.apple.com/documentation/network/nwbrowser (structured data retrieved 01:45 EET). Summarized, not quoted.

| Element                       | Meaning as documented                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `NWBrowser`                   | Object used to browse for available network services                                                                                            |
| `init(for:using:)`            | Initializes a browser with a type of service to discover                                                                                        |
| `descriptor`                  | The service descriptor the browser was initialized with (`NWBrowser.Descriptor`, a Bonjour service description)                                 |
| `parameters`                  | The parameters the browser was initialized with                                                                                                 |
| `queue`                       | Queue on which browser events are delivered                                                                                                     |
| `start(queue:)`               | Starts browsing and sets the queue for all browser events                                                                                       |
| `cancel()`                    | Stops browsing for services                                                                                                                     |
| `state`                       | Current state of the browser                                                                                                                    |
| `stateUpdateHandler`          | Handler receiving browser state updates                                                                                                         |
| `browseResults`               | The list of discovered services (`NWBrowser.Result`: a set of discovered services and changes from the last result)                             |
| `browseResultsChangedHandler` | Handler delivering updates about discovered services                                                                                            |
| Related properties            | `NSBonjourServices` (Bonjour service types browsed by the app) and `NSLocalNetworkUsageDescription` (why the app requests local network access) |

Not established here: the exact case names of `NWBrowser.State`. The state page's structured form returned no page (not found at 01:45 EET) and the HTML page is rendered client-side, so the case list is [U]. The documented description is only "States indicating whether a browser is able to discover services".

## 7. Arabic and RTL in this chunk

| Item                                | Observation                                                                                                                                                               | Status                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `.local.` domain                    | Must not be translated or localized; it is an opaque protocol identifier. An Arabic UI still shows `.local.` in Latin characters inside any name it displays.             | Sourced (RFC 6762 §12).                                                |
| BLE device and characteristic names | Not covered by the Android pages read; characteristic values are byte arrays and their text interpretation is app-defined, including any Arabic payload and its encoding. | [U] for platform behavior; the byte-array point is from the API shape. |
| Apple browse results                | Service names arrive as strings; nothing on the pages read constrains or normalizes their script.                                                                         | [U]                                                                    |
| All                                 | No RTL mirroring rules apply at the protocol layer; any bidi handling sits in the app's own labels.                                                                       | Analysis, not sourced.                                                 |

## 8. Limits and failure modes

| Source      | Limit or failure                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mDNS        | Responses from off-link sources must be discarded silently, so a misconfigured subnet reads as "no peers"                                                                                            |
| mDNS        | A responder answering unicast to an apparently non-local source will likely be ignored; it SHOULD fall back to multicast                                                                             |
| mDNS        | Duplicate suppression means a silent network is not proof that nobody asked                                                                                                                          |
| Android BLE | Scanning is battery-intensive; unbounded or looping scans are explicitly discouraged                                                                                                                 |
| Android BLE | `getRemoteDevice` throws for an unknown address                                                                                                                                                      |
| Android BLE | `connectGatt` is deprecated at API 37; code written to the old signature needs the newer form                                                                                                        |
| Android BLE | Connection, discovery, read, write and notification each have their own asynchronous callback and status; there is no single "ready" state                                                           |
| Android BLE | Notifications do not flow until the CCC descriptor write succeeds                                                                                                                                    |
| Apple       | Browsing requires the service type to be declared in `NSBonjourServices` and local network access to be granted; without them the browser produces no results rather than an error the user can read |

## 9. Gaps

- `NWBrowser.State` case names, and the equivalent `MCSession` state list, were not retrievable: the structured documentation endpoints for those pages returned no page or a truncated body. [U]
- Android's own `requestMtu` and connection-priority behavior is not covered by the pages read in this chunk. [U]
- The Bluetooth SIG specification text (ATT/GATT procedure timing, notification flow control) remains unread for the licensing reasons given in chunk 08. [U]
- No device or emulator testing was performed for anything here. Every statement is documentation-derived.

## 10. Proposed place in our app — design only, unexecuted

Extends the model in chunk 08, section 12. Nothing built or run.

Connection lifecycle for a nearby peer, proposed states: `idle → scanning → found → resolving → connecting → discovering → ready → closing → failed(code)`. The point of naming them is that both platforms expose exactly these asynchronous steps, and an app that collapses them into "connected" will show a peer as usable before characteristics are known.

Proposed additions to the data model:

- `PeerConnection { peer_id, transport, state, last_status_code, discovered_services: [uuid], subscribed_characteristics: [uuid], mtu_bytes, opened_at, closed_at }`
- `ScanSession { id, started_at, deadline_at, results_seen, stopped_reason: found|timeout|user }` so the 10-second style limit is a stored fact, not a hardcoded constant.

Acceptance criteria (unexecuted, no test run):

1. A scan with a 10-second deadline stops itself and reports `stopped_reason: timeout`. Unexecuted.
2. A notification subscription is only marked active after the descriptor write callback returns success. Unexecuted.
3. An unknown device address produces a `failed` state with the platform error code and no crash. Unexecuted.
4. A peer that disappears mid-connection moves to `closing` then `failed`, and the UI never shows `ready` for it again without a new resolve. Unexecuted.

## 11. Counts

- Sources read for this chunk: 5 (1 RFC, 3 Android pages, 1 Apple API index).
- Line count of this file: reported in the delivery message from the file's own `wc -l`.
