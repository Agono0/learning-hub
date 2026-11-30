# 25. Platform-specific: authentication flows

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per platform sign-in surface. Account logic belongs to the account lane; these entries cover platform mechanics only.

### PLAT-330 Sign-in browser per platform

- **Parent / sub-features:** PLAT-001, PLAT-020, PLAT-040.
- **What it does:** Which browser surface hosts the sign-in flow on each platform.
- **Rules and edge cases:**
  1. iOS uses the system authentication session; Android uses a custom tab; desktop uses the system default browser (platform conventions; new rule).
  2. The embedded webview never hosts sign-in; credentials never enter the app's own web layer (aligns with PLAT-260).
  3. The return to the app uses the registered scheme or universal link (PLAT-200, PLAT-201); a lost return leaves the user on a web page with a "return to app" link (new rule).
  4. Canceling sign-in returns to the pre-sign-in screen with no error copy (new rule).
- **Data:** None.
- **API and events:** Auth session events.
- **UI:** Sign-in screens.
- **Repo placement:** Platform auth bridges (`unknown`: confirm locations).
- **Dependencies:** PLAT-200, PLAT-201, PLAT-260.
- **Acceptance:**
  - [ ] Credentials never enter the app webview.
  - [ ] A lost return offers a manual path back.
- **Test plan:** Sign-in walkthroughs per platform.
- **Sources:** Platform auth-session conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Sign-in screens localized.

### PLAT-331 Session persistence per platform

- **Parent / sub-features:** PLAT-330, PLAT-263.
- **What it does:** How sessions survive restarts per platform.
- **Rules and edge cases:**
  1. Session tokens live in the platform secret store (PLAT-263); web sessions keep tokens in memory with refresh through a hidden iframe-free flow (new rule).
  2. Signing out clears the secret store entry and all session caches per PLAT-165 rule 3.
  3. An expired session on launch routes to sign-in with the current destination preserved (aligns with PLAT-200 rule 2).
  4. Multiple accounts are out of scope for v1; one active session per install (scope rule).
- **Data:** Tokens in platform stores per PLAT-263.
- **API and events:** Session-expired event.
- **UI:** Sign-in redirect.
- **Repo placement:** Platform secret bridges (`unknown`).
- **Dependencies:** PLAT-263, PLAT-165.
- **Acceptance:**
  - [ ] Sign-out clears all session traces.
  - [ ] Expiry preserves the destination.
- **Test plan:** Expiry walkthrough per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-332 Biometric unlock of the session

- **Parent / sub-features:** PLAT-221, PLAT-330.
- **What it does:** Using biometrics to unlock an existing session on mobile.
- **Rules and edge cases:**
  1. Biometric unlock gates the local app lock (PLAT-221); it never replaces account sign-in (new rule).
  2. After proposal 7 days without a successful biometric unlock, the next unlock requires the account credential again (platform keystore timeout behavior; exact window unverified) (new rule).
  3. Failed biometric attempts fall back to the device passcode per PLAT-221 rule 1, then to full sign-in (new rule).
  4. Failed biometric attempts follow the PLAT-221 lockout; the lock screen shows the remaining cooldown in plain words (new rule).
- **Data:** Last-unlock timestamp.
- **API and events:** None.
- **UI:** Unlock screen.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-221, PLAT-331.
- **Acceptance:**
  - [ ] Biometrics never replace account sign-in.
- **Test plan:** Timeout and fallback walkthroughs.
- **Sources:** Platform keystore conventions; window unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Unlock copy localized.
