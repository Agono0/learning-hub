# 13.13 Passkeys and sign-in security (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/webauthn-passkeys-21.md` (W3C WebAuthn Level 3 page, own-word summary, raw credit only, not independently tested). Continues the account section ids from `10-accessibility-account-detailed.md`.

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### ACC-020 Passkeys as a sign-in method

- **Parent / sub-features:** ACC-010.
- **What it does:** users can register a passkey and sign in with it, alongside passwords; the implementation follows the WebAuthn contract, not a homegrown scheme.
- **Rules and edge cases:**
  1. The relying party id is exactly our domain and is fixed at registration; sign-in on a different domain fails by design (research: RP ID scoping).
  2. User verification is required for sign-in ceremonies (biometric or device PIN), so a found device alone cannot sign in.
  3. Synced (multi-device) passkeys are accepted: the research notes backup-eligible credentials can exist on another authenticator, so rejecting them would lock out mainstream users; the security note records this choice.
  4. Registration and sign-in errors map to a small named set (cancelled, not allowed, unsupported, timeout) with plain messages, never raw error names.
  5. Passkey management (rename, remove) lives in Account security; removing the last sign-in method is refused (ACC-010 rule).
- **Data:** Credential records on the auth tables (public key, credential id, name, createdAt). New migration, number assigned at implementation.
- **API and events:** Registration and assertion routes under auth handlers (`unknown`: verify current auth stack before wiring).
- **UI:** Account security page; sign-in page button.
- **Repo placement:** Auth handlers (existing, verify); account pages.
- **Dependencies:** ACC-010, ACC-011.
- **Acceptance:**
  - [ ] Registration and sign-in pass on one platform authenticator (manual).
  - [ ] A ceremony on the wrong domain fails (test).
  - [ ] Each named error state renders its message (UI test).
- **Test plan:** Manual ceremony script; handler tests with a stub.
- **Sources:** Research `../research/webauthn-passkeys-21.md` (W3C WebAuthn Level 3, own-word summary, raw credit only, not independently tested).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Error and management strings are catalog entries.

### ACC-021 Sign-in security notifications

- **Parent / sub-features:** ACC-020.
- **What it does:** security-relevant account events notify the user: new passkey, new session, password change, sign-in from an unrecognized device.
- **Rules and edge cases:**
  1. These notifications are a system channel that cannot be fully disabled; only the OS delivery can be toggled, the in-app record always exists (`proposal`).
  2. The message states what happened, when, and the one action to take if it was not the user.
  3. No codes or secrets ever travel in these messages (lane rule: codes are collected in the browser only).
  4. Delivery passes the gate (NTF-001) but the channel is time-sensitive class (NTF-005) by default.
- **Data:** Security log rows (new). New migration, number assigned at implementation.
- **API and events:** Auth events emit; notification center delivers.
- **UI:** Security log in Account; the notifications themselves.
- **Repo placement:** Auth handlers; notification center.
- **Dependencies:** ACC-020, NTF-001, NTF-005.
- **Acceptance:**
  - [ ] Each event type produces a record and a message (handler tests).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Messages are catalog entries.
