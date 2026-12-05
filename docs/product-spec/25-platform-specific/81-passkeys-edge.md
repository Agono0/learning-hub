# 25. Platform: passkey edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per passkey failure mode. Basics live in 35-passkeys-platform (PLAT-390..392); these entries cover ecosystem sync gaps, security key fallback, account recovery and platform quirks.

### PLAT-778 Passkey sync gaps between ecosystems

- **Parent / sub-features:** 35-passkeys-platform.
- **What it does:** Passkeys not syncing across a user's platforms.
- **Rules and edge cases:**
  1. Cross-ecosystem expectations document per PLAT-391 (new rule).
  2. Missing passkey on a device offers security key or recovery paths (aligns with PLAT-392) (new rule).
  3. The UI never implies a passkey exists where it does not (new rule).
  4. Ecosystem sync behavior records per platform version (new rule).
- **Data:** Ecosystem records.
- **API and events:** None.
- **UI:** Fallback choices.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-390, PLAT-391, PLAT-392.
- **Acceptance:**
  - [ ] Missing passkeys never strand users.
- **Test plan:** Cross-ecosystem matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Choices localized.

### PLAT-779 Security key interaction edge cases

- **Parent / sub-features:** PLAT-392.
- **What it does:** Hardware keys on desktop and web.
- **Rules and edge cases:**
  1. Key removal mid-ceremony fails with a typed error and retry (aligns with PLAT-392) (new rule).
  2. NFC keys on mobile use platform flows; desktop NFC documents as unsupported (unverified per platform) (new rule).
  3. Multiple keys on one account are supported and listed (new rule).
  4. Key revocation requires a second factor (new rule).
- **Data:** Key registry.
- **API and events:** None.
- **UI:** Key management.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-392.
- **Acceptance:**
  - [ ] Key failures never lock users out.
- **Test plan:** Key matrix.
- **Sources:** NFC support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Management UI localized.

### PLAT-780 Passkey ceremony interruption

- **Parent / sub-features:** PLAT-390.
- **What it does:** App killed or backgrounded mid-ceremony.
- **Rules and edge cases:**
  1. Interruption cancels the ceremony cleanly with no partial state (new rule).
  2. Retries start fresh; no ceremony resumes mid-way (new rule).
  3. Interruption during sign-in falls back to the previous auth method (new rule).
  4. Abandoned ceremonies log for funnel analysis (new rule).
- **Data:** None.
- **API and events:** Ceremony events.
- **UI:** None.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-390.
- **Acceptance:**
  - [ ] Interruptions never wedge auth state.
- **Test plan:** Interruption injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-781 Passkey account recovery

- **Parent / sub-features:** 35-passkeys-platform.
- **What it does:** Losing every device with the passkey.
- **Rules and edge cases:**
  1. Recovery paths (email, recovery codes) exist and are documented (new rule).
  2. Recovery codes generate at passkey setup with a save confirmation (new rule).
  3. Recovery flow rate-limits per security rules (aligns with PLAT-747 backoff) (new rule).
  4. Recovery events notify existing sessions (aligns with PLAT-753 audit rules) (new rule).
- **Data:** Recovery codes.
- **API and events:** Recovery events.
- **UI:** Recovery flow.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-747, PLAT-753.
- **Acceptance:**
  - [ ] Total loss never means permanent lockout.
- **Test plan:** Recovery flow tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Recovery localized.

### PLAT-782 Platform passkey API quirks

- **Parent / sub-features:** PLAT-390.
- **What it does:** Per-platform behavior differences.
- **Rules and edge cases:**
  1. Quirks record per platform version in 44-platform-version-records (new rule).
  2. Conditional UI (autofill passkeys) support detects at runtime (unverified per browser) (new rule).
  3. Unsupported platforms fall back to password or security key flows (aligns with PLAT-778) (new rule).
  4. Quirk workarounds carry evidence links (new rule).
- **Data:** Quirk records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-390, PLAT-778.
- **Acceptance:**
  - [ ] Quirks degrade to working fallbacks.
- **Test plan:** Platform matrix.
- **Sources:** Conditional UI unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-783 Passkey and app lock interaction

- **Parent / sub-features:** 17-app-lock-and-protection.
- **What it does:** Passkeys as the unlock factor.
- **Rules and edge cases:**
  1. Passkey unlock follows the same timing rules as biometric unlock (aligns with PLAT-746) (new rule).
  2. Passkey failure falls back per PLAT-747 (new rule).
  3. Unlock passkeys are device-bound and never sync (aligns with PLAT-391 boundaries) (new rule).
  4. Unlock attempts log per audit rules in PLAT-753 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Unlock screen.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-391, PLAT-746, PLAT-747, PLAT-753.
- **Acceptance:**
  - [ ] Unlock flows behave consistently.
- **Test plan:** Unlock matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Unlock screen localized.

### PLAT-784 Passkey enrollment education

- **Parent / sub-features:** 35-passkeys-platform.
- **What it does:** Explaining passkeys to users.
- **Rules and edge cases:**
  1. Enrollment offers at natural moments (sign-up, security settings), never as modal interruptions (aligns with PLAT-149 fatigue guard) (new rule).
  2. Education explains where the passkey lives in plain language (new rule).
  3. Dismissal remembers per device (new rule).
  4. Education copy localizes and reviews for accuracy per PLAT-735 rules (new rule).
- **Data:** Dismissal state.
- **API and events:** None.
- **UI:** Education card.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-149, PLAT-735.
- **Acceptance:**
  - [ ] Education never nags.
- **Test plan:** Education flow review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### PLAT-785 Passkey telemetry boundaries

- **Parent / sub-features:** 35-passkeys-platform.
- **What it does:** What we may log about passkeys.
- **Rules and edge cases:**
  1. Logs record ceremony outcomes and error classes, never credential material (aligns with PLAT-533) (new rule).
  2. Funnel metrics (offered, started, completed) are aggregate only (new rule).
  3. No third-party analytics on passkey screens (aligns with PLAT-552 hygiene rules) (new rule).
  4. Log retention follows the diagnostics policy per PLAT-300 (new rule).
- **Data:** Aggregate metrics.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` auth layer (`unknown`).
- **Dependencies:** PLAT-300, PLAT-533, PLAT-552.
- **Acceptance:**
  - [ ] Passkey logs never contain secrets.
- **Test plan:** Log audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
