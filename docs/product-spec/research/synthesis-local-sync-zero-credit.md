> ZERO CREDIT synthesis from bro (local sync).

# Chunk 13 — Synthesis across chunks 08–12: local sync, sync protocols, encryption, secret storage

No new retrieval. This file only reorganizes what chunks 08–12 already hold, with the same source limits. Anything marked [U] there stays [U] here.

## 1. By-type matrix across the five chunks

| #   | Type                   | 08 discovery        | 09 lifecycle | 10 sync protocols | 11 encryption | 12 secret storage |
| --- | ---------------------- | ------------------- | ------------ | ----------------- | ------------- | ----------------- |
| 1   | Admin / billing        | none                | none         | none              | none          | none              |
| 2   | Accessibility          | OS dialogs only [U] | none         | none              | none          | OS prompts [U]    |
| 3   | Offline                | strong              | strong       | strong            | indirect      | moderate          |
| 4   | Security / privacy     | strong              | moderate     | moderate          | strong        | strong            |
| 5   | Integrations           | moderate            | moderate     | strong            | moderate      | thin              |
| 6   | Analytics              | none                | none         | none              | none          | none              |
| 7   | Gamification           | none                | none         | none              | none          | none              |
| 8   | Social / collaboration | moderate            | thin         | thin              | none          | none              |
| 9   | Content authoring      | none                | none         | moderate          | thin          | none              |
| 10  | Moderation             | none                | none         | none              | none          | none              |
| 11  | Support                | thin                | moderate     | moderate          | thin          | moderate          |
| 12  | Onboarding             | moderate            | thin         | thin              | none          | moderate          |
| 13  | Bilingual / i18n       | narrow              | one finding  | narrow            | none          | thin              |

## 2. The five rules that cut across all five chunks

1. **Name and token values are opaque.** DNS-SD instance names are UTF-8 bytes in a 63-octet label; WebDAV sync tokens are opaque strings that happen to be valid URIs; AEAD nonces are octets. None of these may be parsed for meaning.
2. **Every layer has its own asynchronous state, and none of them collapse.** Discovery has found/lost, connection has connected/disconnected, GATT has discovered/read/notified, sync has token-in/token-out/truncated, key storage has usable/not-usable-while-locked. An app that shows one "ready" flag loses the information the platform gave it.
3. **Silence is ambiguous everywhere.** mDNS infers absence from no response; a denied iOS local network prompt produces no results rather than an error; a truncated sync response still returns 207. Each needs an explicit, separate signal in the app.
4. **Preconditions are the safety mechanism.** If-Match with ETags prevents lost updates; a sync token in an If header makes a write conditional on an unchanged collection; nonce uniqueness prevents catastrophic AEAD failure. None of these is enforced for you by default on the client side.
5. **Restrictiveness is a choice with a cost.** Apple's keychain classes, Android's auth-bound keys and StrongBox, and mDNS unicast responses all trade availability for safety, and each has a documented trap: passcode removal deletes items, biometric enrolment kills keys, non-local sources get ignored.

## 3. Limits worth carrying into any design review

| Layer             | Limit                                                                                | Source chunk |
| ----------------- | ------------------------------------------------------------------------------------ | ------------ |
| mDNS name         | 63 octets, NFC UTF-8, no control characters                                          | 08           |
| mDNS timing       | 750 ms probe window, 120 s host-record TTL, 75 min other TTL                         | 08           |
| DNS-SD TXT        | 200 bytes typical, 400 to fit 512-byte message, over 1300 not recommended            | 08           |
| Android discovery | location mode on for Wi-Fi Direct peer discovery; discovery expensive, stop on pause | 08           |
| BLE               | notifications need the CCC descriptor write, not just the local flag                 | 09           |
| WebDAV Sync       | Depth 0 only; truncation is 207 plus 507; level-1 cannot track deep changes          | 10           |
| CalDAV            | one component type per resource; timezone needed for range queries                   | 10           |
| AEAD              | nonce distinct per key or all zero-length, never mixed                               | 11           |
| aes128gcm         | payload at most rs-17 per record; final delimiter 2, others 1                        | 11           |
| Web Push          | 4096 octets of payload, at most 3993 plaintext                                       | 11           |
| Android Keystore  | authorizations immutable; temporal validity usually not hardware-enforced            | 12           |
| Apple keychain    | When Passcode Set items deleted if passcode removed                                  | 12           |

## 4. Licensing status across the five chunks

| Source family                                | Status held                                                                                                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IETF RFCs (08–11)                            | Per-document IETF Trust copyright notice; Legal Provisions page never retrieved, so no blanket clearance.                                                        |
| Google for Developers / Android (08, 09, 12) | Site-policies page held; per-page licence lines not observed, and lanes disagree on the licence (CC BY 4.0 vs CC BY 2.5/Apache 2.0). Page-level licence unknown. |
| Apple (08, 09, 12)                           | License unknown / source availability not verified; agreements index only, no reuse clause captured.                                                             |
| Bluetooth SIG (08)                           | Non-member use limited to evaluation; SIG owns specifications; no specification text quoted.                                                                     |

## 5. What a reviewer should not assume

- That any of this was tested. Nothing was run on a device, emulator, server or client.
- That the coverage is uniform. Types 1, 6, 7 and 10 are empty across all five chunks because these topics have no billing, analytics, gamification or moderation surface in the sources read.
- That cross-lane dedup is settled. These products are new to my lane, but where the peer's chunks may reach the same mechanics, treat my files as candidate and unverified against the peer's files.
- That "free and open" covers everything. It covers publication access to the RFCs; it does not cover reuse, and the Apple and Android page-level positions are unresolved.

## 6. Counts

- New sources read for this file: none.
- Line count: reported in the delivery message from the file's own `wc -l`.
