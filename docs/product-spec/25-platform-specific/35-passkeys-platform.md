# 25. Platform-specific: passkeys and WebAuthn

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per passkey concern. Whether the account system adopts passkeys is the account lane's call; these entries pin the platform behavior if it does.

### PLAT-390 Platform passkey support

- **Parent / sub-features:** PLAT-330.
- **What it does:** How passkeys are created and used per platform.
- **Rules and edge cases:**
  1. Where passkeys are adopted, creation and sign-in use the platform authenticator: iOS and macOS through the system sheet, Android through the credential manager API, desktop and web through WebAuthn in the browser or webview-host bridge (platform APIs; exact surfaces verified at implementation) (new rule).
  2. The embedded webview never polyfills WebAuthn itself; it delegates to the platform bridge or the system browser (aligns with PLAT-330 rule 2) (new rule).
  3. Passkey sign-in failure falls back to the existing sign-in method without lockout escalation (new rule).
  4. Passkey management (rename, delete) happens in account settings; deletion warns which devices lose access (new rule).
- **Data:** Passkey metadata on the account; keys stay in platform stores.
- **API and events:** Account API routes (`unknown`: confirm).
- **UI:** Settings management list.
- **Repo placement:** Platform auth bridges (`unknown`).
- **Dependencies:** PLAT-330, PLAT-331.
- **Acceptance:**
  - [ ] No in-webview WebAuthn polyfill exists.
  - [ ] Deletion warns about device impact.
- **Test plan:** Passkey walkthrough per platform.
- **Sources:** Platform passkey API conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sheets and settings localized.

### PLAT-391 Passkey sync expectations per ecosystem

- **Parent / sub-features:** PLAT-390.
- **What it does:** What users can expect about passkeys syncing between their devices.
- **Rules and edge cases:**
  1. Platform-synced passkeys (iCloud Keychain, Google Password Manager) sync without the app doing anything; the app never claims credit or control (new rule).
  2. A device-bound passkey (some security keys, some enterprise setups) does not sync; the enrollment flow says so when the platform reports it (unverified per platform what is reported) (new rule).
  3. The app never asks where a passkey lives; it treats the platform store as opaque (new rule).
  4. A passkey created in one ecosystem is never presented in the app as movable to another ecosystem; the app explains ecosystem sync, not its own sync (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Enrollment copy.
- **Repo placement:** Auth bridges (`unknown`).
- **Dependencies:** PLAT-390.
- **Acceptance:**
  - [ ] Enrollment copy matches sync reality per platform.
- **Test plan:** Enrollment walkthroughs.
- **Sources:** Platform passkey sync conventions; reporting unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-392 Security key support on desktop and web

- **Parent / sub-features:** PLAT-390.
- **What it does:** Hardware security keys as authenticators.
- **Rules and edge cases:**
  1. Security keys work through WebAuthn on desktop browsers and the desktop shell's bridge (new rule).
  2. A key that is absent or times out shows a named retry state; three failures offer the fallback sign-in (new rule).
  3. NFC security keys on mobile are attempted where the platform API supports them, with a clear moving-to-NFC prompt (unverified per platform) (new rule).
  4. Security key enrollment requires an existing sign-in method first; a hardware key is never the only factor on an account (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Prompts and retry states.
- **Repo placement:** Auth bridges (`unknown`).
- **Dependencies:** PLAT-390.
- **Acceptance:**
  - [ ] Timeouts show a named retry.
- **Test plan:** Key walkthroughs.
- **Sources:** WebAuthn conventions; NFC support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.
