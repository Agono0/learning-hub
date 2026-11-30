> Provisional bro chunk Local08 (replaces earlier copy, no added credit).

# Chunk 08 — Local discovery and sync over LAN, Bluetooth LE and Wi-Fi Direct

Scope: documentation and open-specification research only. Official platform documentation and published standards. No accounts, no installs, no purchases, no code copying, no implementation, nothing tested on a device. Retrieval date for every source below: 2026-11-29 (EET), times listed per source.

Unit: one raw detailed spec line = one behavior, field, limit, timer or permission that an implementer would have to reproduce, stated with its source. Duplicate statements are not re-counted. Proposals are confined to section 12 and marked design only.

Products covered here (no earlier chunk of mine covers them): RFC 6762 mDNS, RFC 6763 DNS-SD, Android NSD, Android Wi-Fi Direct, Android Bluetooth LE, Apple local network privacy and Multipeer Connectivity. Readwise, Notion Calendar, Google Calendar, forms/Coda/Airtable are not revisited in this chunk.

## 1. Coverage by the 13 types

| #   | Type                   | What this chunk holds                                                                                                                                                                              |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Admin / billing        | Nothing. Local discovery has no billing surface.                                                                                                                                                   |
| 2   | Accessibility          | Indirect only: OS permission dialogs are system-rendered; no accessibility guidance on any page read. [U]                                                                                          |
| 3   | Offline                | Substantial: mDNS/DNS-SD operate with no server and no internet; Wi-Fi Direct works without a hotspot or internet; BLE works with no network. Sections 3–7.                                        |
| 4   | Security / privacy     | Substantial: local-network privilege states, multicast entitlement, BLE pairing data visible to all apps on device, WPA2 on Wi-Fi Direct groups, mDNS name-conflict takeover. Sections 5, 6, 7, 8. |
| 5   | Integrations           | Moderate: Bonjour/DNS-SD service types are the integration contract between apps and devices (printers, cameras, peers). Sections 4, 5, 8.                                                         |
| 6   | Analytics              | Nothing sourced.                                                                                                                                                                                   |
| 7   | Gamification           | Nothing sourced.                                                                                                                                                                                   |
| 8   | Social / collaboration | Moderate: peer discovery and group formation (Wi-Fi Direct group owner, Multipeer sessions) are the transport for nearby collaboration. Sections 6, 8.                                             |
| 9   | Content authoring      | Nothing sourced.                                                                                                                                                                                   |
| 10  | Moderation             | Nothing sourced.                                                                                                                                                                                   |
| 11  | Support                | Thin: documented failure callbacks (resolve failure, registration failure, discovery stop failure) are the only diagnosable states. Sections 5, 10.                                                |
| 12  | Onboarding             | Moderate: the first-run permission prompt sequence (nearby devices, local network) is an onboarding gate on both platforms. Sections 7, 8.                                                         |
| 13  | Bilingual / i18n       | Narrow but concrete: DNS-SD instance names are UTF-8 NFC with a 63-octet label limit, which bounds Arabic names. Section 9.                                                                        |

## 2. Sources, access and licensing

| Source                                              | URL                                                                                            | Retrieved       | Access / license status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RFC 6762 (Multicast DNS)                            | https://www.rfc-editor.org/rfc/rfc6762.txt                                                     | 01:43–01:44 EET | Free and open. Document carries its own notice: "Copyright (c) 2013 IETF Trust and the persons identified as the document authors. All rights reserved. This document is subject to BCP 78 and the IETF Trust's Legal Provisions Relating to IETF Documents (http://trustee.ietf.org/license-info)". The Legal Provisions page itself was not retrieved in this session; the per-document notice is the clause held.                                                                                                                                                                                                             |
| RFC 6763 (DNS-Based Service Discovery)              | https://www.rfc-editor.org/rfc/rfc6763.txt                                                     | 01:43 EET       | Same terms as above (same publisher, same document class).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Android — Use network service discovery             | https://developer.android.com/training/connect-devices-wirelessly/nsd                          | 01:43 EET       | Per-page licence line not observed: the automated page fetch returned article text only, with no footer, version marker or licence line. What is held is the Google for Developers site policies page (https://developers.google.com/terms/site-policies, retrieved 01:43 EET), which describes a CC BY 4.0 notice and Apache 2.0 for code samples. This page's own licence line and version are [U].                                                                                                                                                                                                                            |
| Android — Wi-Fi Direct                              | https://developer.android.com/develop/connectivity/wifi/wifi-direct                            | 01:43 EET       | Per-page licence line not observed (same fetch limitation as above); site policies page is the only licence text held. Page-level licence and version [U].                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Android — Bluetooth permissions                     | https://developer.android.com/develop/connectivity/bluetooth/bt-permissions                    | 01:43 EET       | Per-page licence line not observed (same fetch limitation); site policies page is the only licence text held. Page-level licence and version [U].                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Android — Bluetooth Low Energy overview             | https://developer.android.com/develop/connectivity/bluetooth/ble/ble-overview                  | 01:43 EET       | Per-page licence line not observed (same fetch limitation); site policies page is the only licence text held. Page-level licence and version [U].                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Apple — TN3179 Understanding local network privacy  | https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy | 01:43 EET       | License unknown / source availability not verified. https://developer.apple.com/terms/ returned an index of developer agreements (Program License Agreement and others); no reuse clause for documentation text was captured from it, so Apple documentation text is summarized here, not reproduced.                                                                                                                                                                                                                                                                                                                            |
| Apple — Multipeer Connectivity                      | https://developer.apple.com/documentation/multipeerconnectivity                                | 01:43 EET       | Same as Apple above. Page content is a short API index; behavior is taken from TN3179.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Bluetooth SIG — Specifications index                | https://www.bluetooth.com/specifications/specs/                                                | 01:43 EET       | Restricted. Terms of use (https://www.bluetooth.com/terms-of-use/, retrieved 01:43 EET) grant a non-member "revocable, worldwide, royalty-free, personal, non-transferable, non-exclusive copyright license to view, access, and use the Services and Content in connection with your evaluation", and state that the SIG and its members own all rights in "all draft and adopted specifications for the Bluetooth standard". Site also asks crawlers for a 10-second crawl delay. Consequence: only the public index and the public spec landing pages were read; no Bluetooth SIG specification text is quoted in this chunk. |
| Bluetooth SIG — Core Specification 6.0 landing page | https://www.bluetooth.com/specifications/specs/core-specification-6-0/                         | 01:43 EET       | Public page readable: states Core Specification 6.0 is Adopted and that "Specification Updates 25800, 27096, 27195, 28108, 28936, 29015, and 29774 are mandatory when claiming compliance to Core Specification 6.0." The specification document itself was not downloaded; no document-level access check was performed, so whether the PDF requires acceptance or membership is [U].                                                                                                                                                                                                                                           |

Android licensing is not settled at page level. Lanes disagree (CC BY 4.0 in one, CC BY 2.5/Apache 2.0 in another), and the fetched Android pages carried no footer in the captured text, so neither claim is confirmed for these specific pages. What is held is the site-policies page only: it states, at https://developers.google.com/terms/site-policies (retrieved 01:43 EET), "We are pleased to license much of the documentation on Google Developers under terms that explicitly encourage people to take, modify, reuse, re-purpose, and remix our work as they see fit", and shows the notice form "Except as otherwise noted, the content of this page is licensed under the Creative Commons Attribution 4.0 License", with code samples under Apache 2.0 where that second notice appears. Treat the per-page licence of every Android page cited here as unresolved and quote no Android page at length.

Clearance is not blanket. Two gaps prevent calling every source here free and open: the RFC text is subject to the IETF Trust Legal Provisions, which were not retrieved (only the per-document copyright notice is held), and Apple's documentation has no observed reuse clause at all (license unknown / source availability not verified). So: Google for Developers documentation is cleared under CC BY 4.0 with attribution; RFC text is held only as a document notice and not cleared for reuse beyond that notice; Apple material is summarized and not reproduced; Bluetooth SIG material is quoted only at the level of the terms clause itself. No source in this chunk is cleared for wholesale reproduction.

Robots status for each domain was checked before the first fetch of that domain in this topic: developer.android.com (disallows authuser query URLs, /assets/, /guide/samples/, /images/, /partners/), developer.apple.com (disallows /cgi-bin/, /click/, /documentation/dataformats/, /reference/, /search/, /survey/, /temp/), developers.google.com (disallows only authuser query URLs), www.rfc-editor.org (disallows /rfc/authors/, /rfc/rerendered/, /rfc/v3test/), www.bluetooth.com (disallows /wp-admin/, Crawl-delay: 10). No disallowed path was fetched. developer.android.com/terms returned no page (CRAWL_NOT_FOUND) at 01:43 EET, so the Google for Developers site policies are the terms cited for Android pages.

## 3. RFC 6762 — Multicast DNS: states and timers

Sourced behavior. Every item below is stated in RFC 6762 (Standards Track, February 2013).

### 3.1 Startup: probing then announcing

A responder MUST perform two startup steps — Probing (§8.1) and Announcing (§8.3) — whenever it starts up, wakes from sleep, receives a "Link Change" event, or has any other reason to believe its connectivity changed in a relevant way.

Probing, per record the responder wants to be unique:

| Step              | Rule                                                                                                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Query shape       | Probe using the desired name and class (usually class 1, Internet) with qtype "ANY" (255), so one question covers all rrtypes for that name                                  |
| Batching          | Multiple questions may share one probe message (e.g. the A record and all SRV records)                                                                                       |
| First send        | Wait a random delay uniformly distributed in 0–250 ms before the first probe                                                                                                 |
| Repeat            | Second probe 250 ms after the first; third 250 ms after that                                                                                                                 |
| Success condition | If no conflicting response arrives by 250 ms after the third probe, the responder may move to announcing (750 ms total from first probe)                                     |
| Unicast reply     | Probes SHOULD be sent as "QU" questions with the unicast-response bit set, so a defending host can answer immediately by unicast instead of waiting on multicast rate limits |
| Cache             | The prober MUST NOT consult its cache; only live conflicting responses count                                                                                                 |
| Defending         | A host that receives a probe for a name it is using SHOULD respond immediately and as fast as possible; the usual random-delay-before-response rule does not apply           |

Probing is the one documented exception to the rule that repetitions of the same question are at least one second apart and that the interval between repetitions at least doubles.

### 3.2 Conflict resolution states (§9)

| State / event              | Behavior                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Conflict defined           | A response carries the same name, rrtype and rrclass with inconsistent rdata; identical rdata is never a conflict, even from a different host (allows proxies)                                                                                                                                                                                                         |
| Detection                  | Any conflicting record in any Resource Record Section of any received response counts, solicited or not                                                                                                                                                                                                                                                                |
| Required action            | The responder MUST immediately reset the conflicted unique record to probing state and re-run the startup steps; probing decides winner and loser, and the loser MUST stop using the name and reconfigure                                                                                                                                                              |
| One-sided case             | A host not configured to require uniqueness will not perceive a conflict and will not act; the host that requires uniqueness reverts to probing and resolves it                                                                                                                                                                                                        |
| Recommended recovery order | (1) change the name programmatically, e.g. append the hardware model or "2", or increment a trailing number; (2) probe again, repeat until unique; (3) persist the newly chosen name so it survives power cycling; (4) tell the user or operator, e.g. "The name X is in use by another music server on the network. Your music collection has been renamed to X (2)." |
| Headless case              | Informing may be a log line, an SNMP trap or nothing at all, depending on context                                                                                                                                                                                                                                                                                      |

### 3.3 Cache and TTL fields (§10)

| Field                                                                                                             | Value                                                                                                                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TTL for records whose name is a host name (A, AAAA, HINFO) or whose rdata contains a host name (SRV, reverse PTR) | SHOULD be 120 seconds                                                                                                                                                                                 |
| TTL for all other records                                                                                         | 75 minutes (4500 s)                                                                                                                                                                                   |
| Cache refresh                                                                                                     | An active querier re-queries when cached records reach 80% of their TTL; at a 75-minute TTL that yields roughly one query every 60 minutes                                                            |
| Staleness bound                                                                                                   | With a 75-minute TTL, stale data can persist a little over an hour                                                                                                                                    |
| Goodbye packet                                                                                                    | On clean shutdown the host SHOULD send an unsolicited response with the same name/rrtype/rrclass/rdata and TTL 0                                                                                      |
| Goodbye handling                                                                                                  | Receivers SHOULD NOT delete immediately: they set TTL 1 and delete one second later, giving cooperating responders one second to "rescue" the record                                                  |
| Cache-flush bit                                                                                                   | Most significant bit of the rrclass field on records verified unique; it means older records for that name/rrtype/rrclass (received more than one second ago) are invalid and expire one second later |
| Why one second                                                                                                    | A unique RRSet too large for one packet can be burst across packets without the later packets flushing the earlier ones                                                                               |

### 3.4 Response and suppression rules (§6, §6.1, §7.1)

- A responder MUST NOT put cached records in its response sections; only the authoritative source answers for a record.
- Matching follows DNS rules: name match, rrtype matches qtype unless qtype is ANY (255) or the record is CNAME (5), rrclass matches unless qclass is ANY (255).
- A responder MUST only respond with a positive non-null answer, or with an authoritative negative for a unique record it owns. For shared records, non-existence is inferred from silence, and NXDOMAIN and other error responses MUST NOT be sent.
- Responses MUST NOT contain questions; questions present in a received response MUST be ignored.
- Known-answer suppression: a responder MUST NOT answer when the querier's Answer Section already carries that answer with an RR TTL at least half the correct value; if the supplied TTL is less than half, the responder MUST answer so the cache is refreshed before expiry.

### 3.5 Text encoding (Appendix F)

Punycode and other ASCII-compatible encodings MUST NOT be used in Multicast DNS messages. Any text held in another representation must be converted to canonical precomposed UTF-8 before it goes on the wire.

## 4. RFC 6763 — DNS-Based Service Discovery: fields

Sourced behavior from RFC 6763 (Standards Track, February 2013).

### 4.1 Name grammar

| Component              | Rule                                                                                                                                                                                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service Instance Name  | `<Instance>.<Service>.<Domain>`                                                                                                                                                                                                               |
| `<Instance>`           | User-friendly arbitrary Net-Unicode text; MUST NOT contain ASCII control characters 0x00–0x1F or 0x7F; otherwise anything allowed, including spaces, upper and lower case, punctuation including dots, accented characters and non-Roman text |
| Instance naming policy | SHOULD be configurable by the user; the device SHOULD NOT require configuration before use; a sensible default SHOULD be short and descriptive and SHOULD NOT embed a MAC address, serial number or similar hex string                        |
| Instance encoding      | Stored as a single DNS label of canonical precomposed UTF-8, Unicode Normalization Form C                                                                                                                                                     |
| Instance length        | DNS label limit is 63 octets; at 4 octets per character the worst case is 15 characters; every character in the 16-bit BMP fits in at most 3 octets, so up to 21 of those characters                                                          |
| `<Service>`            | Two labels: an underscore plus the IANA Service Name, then `_tcp` or `_udp`                                                                                                                                                                   |
| `<Domain>`             | `local.` for link-local mDNS, or a conventional unicast domain; rich-text subdomains such as "Building 2, 1st Floor.example.com." are allowed and encouraged                                                                                  |

### 4.2 TXT record

| Rule                               | Value                                                                                                                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typical total size                 | 200 bytes or less                                                                                                                                                                |
| Fit in a 512-byte DNS message      | Keep under 400 bytes                                                                                                                                                             |
| Fit in a 1500-byte Ethernet packet | Keep under 1300 bytes                                                                                                                                                            |
| Hard guidance                      | TXT records larger than 1300 bytes are NOT RECOMMENDED                                                                                                                           |
| Field syntax                       | One `key=value` string per attribute; key is everything before the first `=`; value is everything after it, including further `=` characters; no quoting needed even with spaces |
| Unknown keys                       | An implementation MUST silently ignore keys it does not recognize                                                                                                                |
| Real-world limit                   | Some early mDNS-offload chipsets handled TXT records no larger than 256 bytes                                                                                                    |

### 4.3 SRV selection and subtypes

- Clients should read SRV priority and weight: lower priority preferred, equal priority chosen randomly in proportion to weight; where a service has no such preference the fields SHOULD both be zero. (Clause read in part during this session; exact wording not quoted.)
- Subtypes narrow browsing without changing the instance name: a printer's web page advertised as `_http._tcp,_printer` is found by querying `_printer._sub._http._tcp.<Domain>` and still has a Service Instance Name of the form `The Server._http._tcp.example.com.`

## 5. Android NSD (NsdManager)

Source: https://developer.android.com/training/connect-devices-wirelessly/nsd (retrieved 01:43 EET). Sourced behavior.

API surface: `NsdManager` from `Context.NSD_SERVICE`, protocol constant `NsdManager.PROTOCOL_DNS_SD`, `NsdServiceInfo` carrying service name, service type and port.

### 5.1 Registration states

| Callback                                  | Meaning                                                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `onServiceRegistered(info)`               | Registration succeeded; the service name here is the name Android actually used, which may differ from the requested one |
| `onRegistrationFailed(info, errorCode)`   | Registration failed; the app must branch on the error code                                                               |
| `onServiceUnregistered(info)`             | Only fires after the app calls `unregisterService()` with that listener                                                  |
| `onUnregistrationFailed(info, errorCode)` | Unregistration failed                                                                                                    |

Fields and rules:

- `serviceName` is the instance name shown to other devices, and it must be unique on the network; Android resolves conflicts automatically, renaming e.g. "NsdChat" to "NsdChat (1)". The app must save the name from `onServiceRegistered` rather than the requested name.
- `serviceType` syntax is `_<service>._<transport>` (e.g. `_nsdchat._tcp`, `_ipp._tcp`). New service types should be reserved through IANA, which keeps the authoritative list used by NSD and Bonjour.
- The port should not be hardcoded; bind with port 0 to get the next available port and publish that port, so clients learn it from the advertisement at connect time.
- Registration is asynchronous; work that depends on success belongs in `onServiceRegistered`.

### 5.2 Discovery and resolve states

| Callback                                         | Meaning                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| `onDiscoveryStarted(regType)`                    | Discovery started                                                       |
| `onServiceFound(info)`                           | A service appeared; carries service name and type only, not address     |
| `onServiceLost(info)`                            | A service is no longer available                                        |
| `onDiscoveryStopped(serviceType)`                | Discovery stopped                                                       |
| `onStartDiscoveryFailed(serviceType, errorCode)` | Start failed; the doc's sample calls `stopServiceDiscovery` in response |
| `onStopDiscoveryFailed(serviceType, errorCode)`  | Stop failed; the sample also calls `stopServiceDiscovery` again         |
| `onServiceResolved(info)`                        | Resolve succeeded; carries `host` (InetAddress) and `port`              |
| `onResolveFailed(info, errorCode)`               | Resolve failed                                                          |

Rules and limits:

- Discovery is started with `discoverServices(SERVICE_TYPE, PROTOCOL_DNS_SD, listener)`; the callback stream is the only source of state.
- The app's own broadcast comes back through `onServiceFound`, which is valid; the sample filters on service name and service type before connecting.
- Resolving is a separate asynchronous call per found service and is what yields the IP address and port; found services alone are not connectable.
- Discovery is described as expensive and should be stopped when the parent activity pauses, and restarted on resume; unregistering on close prevents other devices from attempting connections to a dead service.
- The page read does not state a runtime permission requirement for NSD itself; whether Android 13+ `NEARBY_WIFI_DEVICES` is required for mDNS-based NSD is not stated there. [U]

## 6. Android Wi-Fi Direct (Wi-Fi P2P)

Source: https://developer.android.com/develop/connectivity/wifi/wifi-direct (retrieved 01:43 EET). Sourced behavior.

Positioning stated by the page: Wi-Fi Direct finds and interacts with nearby devices beyond Bluetooth range, without a network or hotspot; it supports WPA2 encryption (some ad-hoc networks only WEP); devices can broadcast the services they provide; group owner is chosen from power management, UI and service capabilities; Android does not support Wi-Fi ad-hoc mode.

### 6.1 Permissions

| Permission             | Condition                                                                                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ACCESS_FINE_LOCATION` | Required; set `maxSdkVersion="32"` when the app does not derive precise location from Wi-Fi APIs                                                             |
| `CHANGE_WIFI_STATE`    | Required                                                                                                                                                     |
| `ACCESS_WIFI_STATE`    | Required                                                                                                                                                     |
| `INTERNET`             | Required, because the app uses standard Java sockets even though no internet connection is used                                                              |
| `NEARBY_WIFI_DEVICES`  | Required when targeting Android 13 (API 33) or higher; add `usesPermissionFlags="neverForLocation"` only if the app does not derive location from Wi-Fi APIs |
| Location mode          | Must be enabled at system level for `discoverPeers`, `discoverServices` and `requestPeers`                                                                   |

### 6.2 Broadcast state model

| Action                                | Meaning                                                                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `WIFI_P2P_STATE_CHANGED_ACTION`       | Wi-Fi Direct enabled or disabled (`EXTRA_WIFI_STATE`, `WIFI_P2P_STATE_ENABLED`)                                                 |
| `WIFI_P2P_PEERS_CHANGED_ACTION`       | Peer list changed; app then requests the list                                                                                   |
| `WIFI_P2P_CONNECTION_CHANGED_ACTION`  | Connection state changed; from Android 10 this broadcast is not sticky, so read current state with the getter at initialization |
| `WIFI_P2P_THIS_DEVICE_CHANGED_ACTION` | This device's configuration changed; also not sticky from Android 10                                                            |

### 6.3 Discovery, connect and group fields

- `discoverPeers(channel, ActionListener)` only starts discovery and returns immediately; success means the process was initiated, not that peers were found. Discovery remains active until a connection is initiated or a P2P group is formed.
- Peers are read through `PeerListListener` (`onPeersAvailable` with `WifiP2pDeviceList`), which also signals peers joining and leaving.
- `connect(channel, WifiP2pConfig, ActionListener)` takes a config copied from the chosen `WifiP2pDevice` (`deviceAddress`), with WPS configured (sample uses `WpsInfo.PBC`, push-button).
- The connect `ActionListener` reports initiation only; connection state arrives through `ConnectionInfoListener`.
- `WifiP2pInfo` fields used after negotiation: `groupFormed`, `isGroupOwner`, `groupOwnerAddress`. The group owner accepts incoming connections; the other side connects to the group owner address.
- A device that does not support Wi-Fi Direct can join a group only with the group passphrase, read via `requestGroupInfo()` → `WifiP2pGroup.getPassphrase()`.
- The receiver must be registered in `onResume` and unregistered in `onPause`.

## 7. Android Bluetooth LE

Sources: https://developer.android.com/develop/connectivity/bluetooth/bt-permissions and https://developer.android.com/develop/connectivity/bluetooth/ble/ble-overview (both retrieved 01:43 EET). Sourced behavior.

### 7.1 Permission matrix by target SDK

| Target                        | Declare                                                                                                                                             | Notes                                                                                                                                                                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Android 12 (API 31)+          | `BLUETOOTH_SCAN` to look for devices; `BLUETOOTH_ADVERTISE` to make this device discoverable; `BLUETOOTH_CONNECT` to talk to already-paired devices | All three are runtime permissions; requesting any of them produces the system "Nearby devices" dialog                                                                                                                                                            |
| Android 12+                   | Legacy `BLUETOOTH` and `BLUETOOTH_ADMIN` with `maxSdkVersion="30"`                                                                                  | Compatibility so Android 12+ grants only what is needed                                                                                                                                                                                                          |
| Android 12+                   | `ACCESS_FINE_LOCATION` only if scan results are used to derive physical location; otherwise `maxSdkVersion="30"`                                    | Setting `usesPermissionFlags="neverForLocation"` on `BLUETOOTH_SCAN` asserts the negative, and some BLE beacons are filtered out of scan results as a consequence                                                                                                |
| Android 11 (API 30) and lower | `BLUETOOTH` for any classic or BLE communication; `ACCESS_FINE_LOCATION` because a scan could reveal location                                       | The page states that location permissions are runtime permissions and must be requested at runtime alongside the manifest declaration. It does not classify `BLUETOOTH` itself, so whether that permission is normal or dangerous is unknown from this page. [U] |
| Android 10/11 service use     | `ACCESS_BACKGROUND_LOCATION` also needed to discover Bluetooth devices                                                                              | Applies to apps supporting a service on API 29/30                                                                                                                                                                                                                |
| Any                           | `BLUETOOTH_ADMIN` for initiating device discovery or changing Bluetooth settings                                                                    | Docs say most apps need it only for discovery                                                                                                                                                                                                                    |
| Android 8.0+                  | Alternative: Companion Device Manager performs the scan without location permission and shows a system pairing UI                                   | Less control than the permission path                                                                                                                                                                                                                            |

### 7.2 Roles and GATT fields

| Concept               | Rule                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Central vs peripheral | Central scans for advertisements; peripheral advertises. Two peripherals cannot talk to each other, and neither can two centrals                 |
| GATT client vs server | Client sends requests; server fulfills them. Roles are independent of central/peripheral: a phone can be central and GATT client, or the reverse |
| GATT                  | General specification for sending short pieces of data ("attributes") over a BLE link; all current BLE application profiles are based on it      |
| ATT                   | Layer under GATT; each attribute is identified by a 128-bit UUID                                                                                 |
| Characteristic        | One value plus 0..n descriptors                                                                                                                  |
| Descriptor            | Describes a characteristic value: human-readable description, acceptable range, unit                                                             |
| Service               | Collection of characteristics (e.g. Heart Rate Monitor service with a heart rate measurement characteristic)                                     |
| Android support       | Platform supports the central role; apps discover devices, query services, transmit data                                                         |

Security caution stated on the BLE page: when a user pairs a device over BLE, the data communicated between the two devices is accessible to all apps on the user's device, so an app handling sensitive data should implement app-layer security.

## 8. Apple: local network privacy and Multipeer Connectivity

Source: https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy (retrieved 01:43 EET). Summarized, not quoted at length (see section 2 on Apple terms).

### 8.1 Privilege states

| State        | Behavior                                                                    |
| ------------ | --------------------------------------------------------------------------- |
| Undetermined | Starting state; the first local network operation triggers the system alert |
| Allowed      | Operation proceeds; choice recorded and applied to later operations         |
| Denied       | Operation blocked                                                           |

- Users change the state in Settings > Privacy & Security > Local Network (System Settings on macOS); the OS adds an app to that list after it attempts local network access.
- Device managers cannot configure local network privacy through MDM.
- Platform support: iOS 14, iPadOS 14, macOS 15, visionOS 1; not tvOS, not watchOS. iOS, iPadOS and visionOS behave the same.
- `NSLocalNetworkUsageDescription` explains the usage; `NSBonjourServices` lists the Bonjour service types registered or browsed; iOS multicast requires the `.networking.multicast` entitlement (not required on macOS).
- If the alert appears, the system may deny the operation before the user answers, so the app should use an API that waits for connectivity (Network framework, or `URLSession` with `waitsForConnectivity`) or add retry logic.

### 8.2 What counts as a local network operation

A local network is an IP network on a broadcast-capable interface (Wi-Fi, Ethernet; not cellular or VPN). All multicast addresses (224.0.0.0/4, ff00::/8) and the IPv4 broadcast address (255.255.255.255) are local network addresses.

| Operation                                          | Local network access required |
| -------------------------------------------------- | ----------------------------- |
| Outgoing TCP connection                            | Yes                           |
| Listening for / accepting incoming TCP             | No                            |
| Sending UDP unicast                                | Yes                           |
| Sending UDP multicast                              | Yes                           |
| Sending UDP broadcast                              | Yes                           |
| Connecting a UDP socket                            | Yes                           |
| Receiving incoming UDP unicast                     | No                            |
| Receiving incoming UDP multicast                   | Yes                           |
| Receiving incoming UDP broadcast                   | Yes                           |
| Resolving a local DNS name (ending `.local`)       | Yes                           |
| Resolving a non-local name via the system resolver | No                            |
| Registering, browsing or resolving with Bonjour    | Yes (all three)               |

- These TCP/UDP checks sit in the networking stack, so they apply to Network framework, BSD sockets, `URLSession` and anything built on them.
- Exceptions: traffic to a local DNS server, traffic to a local proxy, and traffic from `WKWebView`, `SFSafariViewController` and Safari do not require local network access.
- High-level services that use Bonjour internally do not require it: AirPlay, printing via UIKit, DeviceDiscoveryUI, AccessorySetupKit.
- Multicast entitlement: iOS requires it to send or receive multicast or broadcast; also required for working with arbitrary Bonjour service types and for browsing all advertised service types.

### 8.3 Multipeer Connectivity

Multipeer Connectivity uses Bonjour internally, so all Bonjour guidance applies. The service type passed to the session initializer must appear in `NSBonjourServices` as the type with a leading underscore and a trailing `._tcp`: a service type `waffle-varnish` becomes `_waffle-varnish._tcp`.

### 8.4 Platform-specific behavior

| Situation                                     | Behavior                                                                                                                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS app in background, privilege undetermined | Operation denied without showing the alert, and the decision is not recorded; the next foreground operation shows the alert as if it were the first                                                                    |
| App Clips                                     | Cannot perform local network operations                                                                                                                                                                                |
| Simulator                                     | Does not support local network privacy; behavior must be tested on a device                                                                                                                                            |
| Shared iPad                                   | All users share one local network privacy state                                                                                                                                                                        |
| Device "off Wi-Fi"                            | An alert can still be triggered, e.g. by a Bonjour operation with peer-to-peer Wi-Fi enabled                                                                                                                           |
| App extensions                                | Share the container app's privilege state; types assumed to run in the background get denied while undetermined; Network Extension packet tunnel, app proxy and DNS proxy providers have access regardless             |
| macOS, per user                               | Separate state per user account; daemons started by launchd, root processes and command-line tools from Terminal/SSH are allowed automatically; launchd agents are not                                                 |
| macOS responsible code                        | The app that spawns a helper is treated as responsible, so the alert names the app and the choice is recorded for the whole app                                                                                        |
| macOS edge cases                              | Very short-lived processes may get no alert (FB16131937); multiple installed versions can confuse System Settings (FB15568200)                                                                                         |
| macOS overrides                               | User defaults `AllowedEthernetLocalNetworkAddresses` and `AllowedWiFiLocalNetworkAddresses` in the `.apple.network.local-network` domain take CIDR networks that every program may reach regardless of privilege state |

## 9. Arabic and RTL, per product

| Product                     | Observation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Status                                                                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RFC 6763 / DNS-SD           | Instance names are UTF-8 NFC and explicitly allow non-Roman text; the only hard limits are 63 octets and no ASCII control characters. The budget is bytes, not characters: Arabic base letters (U+0600–U+06FF) and Arabic combining marks each take 2 octets in UTF-8, so the 63-octet label holds at most 31 code points and fewer once diacritics are included. Enforce the limit by measuring the UTF-8 byte length of the NFC-normalized string, never by counting characters. Normalization matters because the same Arabic word can arrive in different byte forms and compare unequal. | Sourced for encoding, NFC and the 63-octet cap; the 31-code-point ceiling is arithmetic on that cap and is a rough bound only, not a safe product limit. |
| RFC 6762                    | Appendix F forbids Punycode/ACE in mDNS messages and requires canonical precomposed UTF-8 on the wire, so Arabic names travel as raw UTF-8, not as punycode.                                                                                                                                                                                                                                                                                                                                                                                                                                  | Sourced.                                                                                                                                                 |
| Android NSD                 | The service name is passed as a Java/Kotlin string and returned as the name Android actually registered; nothing on the page constrains the character set, and conflict renaming appends an ASCII suffix. Whether Android normalizes or reorders Arabic instance names is not stated.                                                                                                                                                                                                                                                                                                         | [U] on normalization and display order.                                                                                                                  |
| Android Wi-Fi Direct / BLE  | Device and service names are displayed by system UI; the pages read give no text-handling rules.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | [U]                                                                                                                                                      |
| Apple local network privacy | The alert, the Settings entry and the usage description are system-provided and localized by the OS; Arabic strings for the alert were not observed.                                                                                                                                                                                                                                                                                                                                                                                                                                          | [U]                                                                                                                                                      |
| All                         | None of these APIs render directional UI of their own, so there is no RTL mirroring behavior to reproduce at the protocol layer; any RTL work sits in the app's own list and detail screens.                                                                                                                                                                                                                                                                                                                                                                                                  | Analysis, not sourced.                                                                                                                                   |

## 10. Limits and failure modes an implementer must handle

| Source               | Limit or failure                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| mDNS                 | Name conflict forces a re-probe cycle; the loser must stop using the name and reconfigure                                                            |
| mDNS                 | Probing gives an existing holder only about 750 ms to defend a name                                                                                  |
| mDNS                 | Shared-record absence is inferred from silence, so a lost packet reads as "not there"                                                                |
| mDNS                 | Cache staleness up to just over an hour at the recommended TTL                                                                                       |
| DNS-SD               | 63-octet label cap bounds instance names, worst case 15 characters                                                                                   |
| DNS-SD               | TXT over 1300 bytes not recommended; some hardware caps at 256 bytes                                                                                 |
| DNS-SD               | Unknown TXT keys must be ignored silently, so schema drift is invisible to the sender                                                                |
| Android NSD          | Registration and discovery are asynchronous with separate failure callbacks per operation; resolve is a second round trip and can fail independently |
| Android NSD          | Discovery is expensive and must be stopped when the activity pauses                                                                                  |
| Android Wi-Fi Direct | Location mode must be on for discovery and peer requests; connect initiation success says nothing about connection outcome                           |
| Android Wi-Fi Direct | Broadcasts for connection and this-device state are no longer sticky from Android 10                                                                 |
| Android BLE          | `neverForLocation` filters some BLE beacons out of scan results                                                                                      |
| Android BLE          | Two centrals or two peripherals cannot talk to each other                                                                                            |
| Android BLE          | Paired BLE data is readable by every app on the device unless the app adds its own security layer                                                    |
| Apple                | Background operation while undetermined is denied silently and not recorded                                                                          |
| Apple                | Simulator cannot validate the permission behavior; Shared iPad shares one state                                                                      |
| Apple                | macOS short-lived processes may never see the alert                                                                                                  |
| Apple                | App Clips cannot do local network operations at all                                                                                                  |

## 11. Gaps

- Bluetooth SIG specification text (Core, GATT, ATT, L2CAP) was not read: the site's terms limit non-member content use to evaluation and assert SIG ownership, and the spec document itself was not retrieved. Any claim about SIG-level protocol timing or field semantics is unverified against the specification. [U]
- The IETF Trust Legal Provisions page (rights over RFC text) was not retrieved; only the RFC's own copyright notice is held. [U]
- Apple's specific developer agreements were listed but no documentation-reuse clause was captured, so Apple material here is summarized. [U]
- Whether Android 13+ `NEARBY_WIFI_DEVICES` is required for mDNS-based NSD is not stated on the page read. [U]
- mDNS response jitter rules (the random delay before multicast responses to ordinary queries) were not captured in this session and are not stated here. [U]
- Apple's Bonjour API-level state machine (browse, resolve, TXT parsing through Network framework) was not read; only the privacy policy layer is covered. [U]
- Windows/Wi-Fi Direct and DNS-SD developer documentation was not used: the Microsoft Learn terms restrict copying of service content, and no free-standing spec page was identified for the mechanics needed. [U]
- No device or emulator testing was performed for any behavior in this chunk; every statement is documentation-derived. Nothing here is a test result.
- License clearance is partial, as stated in section 2: RFC text is held only as a document notice with the Legal Provisions page unretrieved, and Apple documentation has no observed reuse clause. Treat both as unresolved rather than as cleared. [U]

## 12. Proposed place in our app — design only, unexecuted

Everything in this section is a proposal. Nothing was built, run or validated.

Screen: a "Nearby" sheet opened from the study-group view, with three states — Idle, Scanning, Peer found — and a peer row showing the advertised instance name, transport badge (Wi-Fi / Bluetooth) and last-seen time.

Data model (proposed):

- `DiscoveredPeer { id, instance_name, service_type, transport, host, port, txt: map<string,string>, first_seen, last_seen, state: found|resolved|lost }`
- `SyncSession { id, peer_id, transport, started_at, ended_at, state: connecting|connected|failed, bytes_in, bytes_out, last_error }`
- `PeerIdentity { device_id, display_name, name_conflict_suffix }` so a renamed instance (e.g. "Study Group (1)") is tracked as the same logical peer.

API surface (proposed): `DiscoveryController.start(serviceType)`, `.stop()`, with a state stream emitting `found`, `resolved`, `lost`, `failed(code)`; `SyncTransport.connect(peerId)` returning a session with the states above; `resolve` treated as an explicit second step, mirroring both platforms.

Design decisions worth recording now, because the sources force them:

- Treat the published instance name as mutable: read it back after registration and persist the granted name.
- Treat TXT as an open map: unknown keys ignored, size kept well under 400 bytes.
- Put app-layer encryption on any BLE-carried payload, because pairing does not isolate data from other apps on the device.
- Keep names under about 30 characters if Arabic is expected, since UTF-8 Arabic costs 2 octets per character against a 63-octet label.

Acceptance criteria (marked unexecuted, no test run):

1. A peer with an Arabic instance name of 30 characters registers and appears intact on a second device. Unexecuted.
2. A forced name collision renames the second instance and the app persists the granted name across restart. Unexecuted.
3. Discovery stops within one second of the activity pausing, and no `found` events arrive afterwards. Unexecuted.
4. A TXT payload of 390 bytes survives a round trip and a 1400-byte payload is rejected before publish. The 390/1400 figures are proposed thresholds chosen inside the RFC's guidance (typical 200 bytes or less, under 400 to fit a 512-byte message, over 1300 NOT RECOMMENDED); the RFC sets no product guarantee at these numbers. Unexecuted.
5. Denying the local network prompt on iOS leaves the Nearby sheet in a documented Denied state with a path to Settings, not an empty list. Unexecuted.
6. Discovery stops promptly after the activity pauses. "Within one second" in the criterion above is a proposal, not a source guarantee: the Android page says only that discovery should be stopped when the activity pauses and that discovery is expensive. Unexecuted.

## 13. Counts

- Sources read for this chunk: 8 (2 RFCs, 4 Android pages, 2 Apple pages) plus 3 licensing/robots pages and 1 Bluetooth specification landing page.
- Line count of this file: reported by the delivery message from the file's own `wc -l`.
- Dedup status: these six products are new to my own lane, but cross-lane overlap is not something my own absence can settle. Where the peer's earlier chunks might reach the same products or mechanics, treat this chunk as candidate and unverified against the peer's files until the peer confirms. Bluetooth SIG specification-level behavior is unverified for a separate reason: the specification text itself was not read.
