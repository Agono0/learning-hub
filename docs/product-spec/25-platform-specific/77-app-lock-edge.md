# 25. Platform: app lock and protection edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per app-lock failure mode. Basics live in 17-app-lock-and-protection (PLAT-220..223); these entries cover lock timing, biometric fallback, rooted device policy and protection gaps.

### PLAT-746 Lock timing and grace periods

- **Parent / sub-features:** 17-app-lock-and-protection.
- **What it does:** When the lock engages.
- **Rules and edge cases:**
  1. Lock timing options: immediately, after 1 minute, after 5 minutes (proposal) (aligns with PLAT-220) (new rule).
  2. Backgrounding starts the timer; returning within the grace period skips the lock (new rule).
  3. System dialogs (share sheets, pickers) do not count as leaving the app (unverified per platform) (new rule).
  4. Lock state survives process death (new rule).
- **Data:** Lock settings.
- **API and events:** Lock events.
- **UI:** Lock screen.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-220, PLAT-221.
- **Acceptance:**
  - [ ] Timing behaves identically per platform.
- **Test plan:** Timing matrix.
- **Sources:** Dialog behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Lock screen localized.

### PLAT-747 Biometric fallback paths

- **Parent / sub-features:** PLAT-221.
- **What it does:** Biometrics unavailable or failing.
- **Rules and edge cases:**
  1. Biometric failure falls back to the device credential where the platform allows (aligns with PLAT-221) (new rule).
  2. Biometric lockout (too many failures) surfaces the platform message, never a custom guess (new rule).
  3. Biometric change (new fingerprint enrolled) invalidates stored biometric-bound keys per platform rules (unverified per version) (new rule).
  4. Fallback attempts rate-limit with backoff (new rule).
- **Data:** Attempt state.
- **API and events:** None.
- **UI:** Fallback prompt.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-221, PLAT-332.
- **Acceptance:**
  - [ ] Fallbacks never weaken the lock.
- **Test plan:** Fallback matrix.
- **Sources:** Invalidation behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-748 Deep links into a locked app

- **Parent / sub-features:** PLAT-540.
- **What it does:** External links arriving while locked.
- **Rules and edge cases:**
  1. The lock screen shows first; the link executes after unlock (aligns with PLAT-540) (new rule).
  2. Queued links expire after a bound (proposal: 5 minutes) (new rule).
  3. Notification actions into a locked app follow PLAT-724 validation after unlock (new rule).
  4. No content renders behind the lock screen (aligns with PLAT-728) (new rule).
- **Data:** Queued links.
- **API and events:** None.
- **UI:** Lock screen.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-540, PLAT-724, PLAT-728.
- **Cross-references:** Overlapping but distinct: PLAT-540 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Links never bypass the lock.
- **Test plan:** Locked deep link tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-749 Share and import while locked

- **Parent / sub-features:** PLAT-551.
- **What it does:** Incoming shares when locked.
- **Rules and edge cases:**
  1. Shares queue encrypted until unlock where the platform allows, else require unlock first (aligns with PLAT-551) (new rule).
  2. Queued shares never appear in previews or notifications with content (aligns with PLAT-520) (new rule).
  3. Queue overflow (proposal: 20 items) rejects the oldest with a notice on next unlock (new rule).
  4. Cancellation of a queued share cleans up its temp data per PLAT-546 rules (new rule).
- **Data:** Share queue.
- **API and events:** None.
- **UI:** Unlock prompt.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-520, PLAT-546, PLAT-551.
- **Cross-references:** Overlapping but distinct: PLAT-551 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Locked shares never leak content.
- **Test plan:** Locked share matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-750 Screenshot protection gaps

- **Parent / sub-features:** PLAT-222.
- **What it does:** Platforms where capture protection is partial.
- **Rules and edge cases:**
  1. Protection capability per platform documents per PLAT-658 (new rule).
  2. Where protection is impossible, sensitive screens warn once per session (aligns with PLAT-658 rule patterns) (new rule).
  3. Recent-apps thumbnails hide sensitive content where the platform supports it (new rule).
  4. Screen recording detection, where available, blanks content (unverified per platform) (new rule).
- **Data:** Capability records.
- **API and events:** None.
- **UI:** Warning.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-222, PLAT-658.
- **Acceptance:**
  - [ ] Gaps are documented and warned.
- **Test plan:** Capture matrix per platform.
- **Sources:** Detection unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Warning localized.

### PLAT-751 Rooted and jailbroken policy enforcement

- **Parent / sub-features:** PLAT-223.
- **What it does:** Deciding what runs on compromised devices.
- **Rules and edge cases:**
  1. Detection results map to the policy levels in PLAT-661 (allow, warn, restrict) (new rule).
  2. Warn level shows a dismissible notice per version, not per launch (new rule).
  3. Restrict level disables sync of sensitive classes and documents why (new rule).
  4. Detection evasion is expected; the policy never claims perfect detection (new rule).
- **Data:** Detection result.
- **API and events:** None.
- **UI:** Notice and restrictions.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-223, PLAT-661.
- **Acceptance:**
  - [ ] Policy applies consistently per level.
- **Test plan:** Policy matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-752 Lock versus background sync

- **Parent / sub-features:** PLAT-220.
- **What it does:** Sync running while the app is locked.
- **Rules and edge cases:**
  1. Background sync continues while locked; the lock guards the UI, not the process (aligns with PLAT-220) (new rule).
  2. Key material needed for background work stays available per PLAT-263 storage rules (new rule).
  3. Lock-related sync failures surface after unlock, never as lock-screen content (aligns with PLAT-728) (new rule).
  4. An option to pause sync while locked exists for high-sensitivity users (new rule).
- **Data:** Sync-while-locked setting.
- **API and events:** None.
- **UI:** Setting.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-220, PLAT-263, PLAT-728.
- **Acceptance:**
  - [ ] Locking never breaks sync unexpectedly.
- **Test plan:** Locked sync tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Setting localized.

### PLAT-753 Emergency lock and remote wipe boundaries

- **Parent / sub-features:** PLAT-220.
- **What it does:** Fast lock from another device.
- **Rules and edge cases:**
  1. A lock signal from a paired device engages the lock on next network contact (aligns with folder 26 pairing trust in 06-pairing-trust) (new rule).
  2. Remote wipe is out of scope for local sync and documented as such (aligns with 35-scope-out in folder 26) (new rule).
  3. Emergency lock never deletes data (new rule).
  4. The action logs on both devices for audit (new rule).
- **Data:** Lock signal record.
- **API and events:** Lock signal.
- **UI:** Locked state.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-220.
- **Acceptance:**
  - [ ] Emergency lock is fast and non-destructive.
- **Test plan:** Signal delivery tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** State localized.
