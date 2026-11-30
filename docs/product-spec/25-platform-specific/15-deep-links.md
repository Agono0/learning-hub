# 25. Platform-specific: deep links and handoff

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per link type. Web routing belongs to the web lane; these entries cover platform registration and fallback behavior.

### PLAT-200 Universal links and app links

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Opening web URLs in the native apps when installed.
- **Rules and edge cases:**
  1. iOS universal links and Android app links are registered for the app's web domain; the association files are hosted on the domain and versioned with it (new rule).
  2. A link that arrives while signed out opens the sign-in flow and continues to the destination after (new rule).
  3. A link to deleted or inaccessible content shows a named state, not a crash or a blank screen (new rule).
  4. Users can force the web experience per link with a long-press option; the choice is not remembered globally (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Destination states.
- **Repo placement:** `apps/ios`, `apps/android` (`unknown`: confirm module paths), association files in the web app.
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] Signed-out links continue after sign-in.
  - [ ] Missing content shows a named state.
- **Test plan:** Link walkthroughs on both platforms.
- **Sources:** Platform association-file conventions; rules are ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-201 Custom URL scheme

- **Parent / sub-features:** PLAT-200.
- **What it does:** The custom scheme for app-internal navigation and automation.
- **Rules and edge cases:**
  1. One scheme only, registered on every platform; scheme URLs never carry secrets or tokens (new rule).
  2. Unknown scheme paths fail closed: they open the app home, never an arbitrary route built from the URL (new rule).
  3. Scheme URLs from outside the app are treated as untrusted input: parameters are validated exactly like user input (new rule).
  4. The scheme is documented for power users in the help pages (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform manifests plus a router in `packages/core` (`unknown`: confirm router location).
- **Dependencies:** PLAT-200.
- **Acceptance:**
  - [ ] Unknown paths fail closed to home.
  - [ ] No secret ever rides a scheme URL.
- **Test plan:** Fuzz tests on the scheme router.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-202 Share sheet and share target

- **Parent / sub-features:** PLAT-001, PLAT-020, PLAT-082.
- **What it does:** Receiving shares from other apps.
- **Rules and edge cases:**
  1. The apps register as share targets for text, URLs, images and files; the web app registers as a web share target when installed as a PWA (platform APIs; PWA share target support is limited and unverified per browser).
  2. A share lands in a composer with the shared content attached; nothing posts or saves without a user action (new rule).
  3. Oversized shares are rejected with the attachment limit named (PLAT-174 rule 3 alignment).
  4. Shares while signed out open sign-in and keep the shared content pending for proposal 10 minutes (new rule).
- **Data:** Pending share in memory.
- **API and events:** None.
- **UI:** Composer.
- **Repo placement:** Platform share receivers (`unknown`: confirm locations), `apps/web/src/platform/` (existing, extend).
- **Dependencies:** PLAT-082, PLAT-174.
- **Acceptance:**
  - [ ] Shares never save without a user action.
  - [ ] Signed-out shares survive sign-in within the window.
- **Test plan:** Share walkthroughs per type.
- **Sources:** Platform share APIs; PWA share target unverified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Composer localized.

### PLAT-203 Desktop protocol and file associations

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Desktop registrations for opening the app from the OS.
- **Rules and edge cases:**
  1. The desktop app registers the custom scheme (PLAT-201) and no file-type associations in v1; the app is not a default opener for any user file type (new rule).
  2. Registration is per user, never system-wide; uninstall removes it cleanly (new rule).
  3. A protocol launch on a locked app opens the unlock flow and continues (new rule).
  4. A protocol launch arriving while the updater is mid-install queues until the update completes, then continues to its destination (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing, extend).
- **Dependencies:** PLAT-201.
- **Acceptance:**
  - [ ] Uninstall leaves no registration behind.
- **Test plan:** Install-uninstall audit.
- **Sources:** Repo anchor `tauri.conf.json` (existing); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-204 Handoff between devices

- **Parent / sub-features:** PLAT-020, DISC-020.
- **What it does:** Continuing work on another device.
- **Rules and edge cases:**
  1. Apple Handoff is out of scope for v1; cross-device continuity is delivered through cloud sync state, not the Handoff API (scope rule).
  2. When two devices are paired and nearby, the Nearby sheet can offer "open on this device" for the currently open item (new rule; requires DISC-020 presence).
  3. The offer is passive: a row in the sheet, never a notification (new rule).
  4. The handoff transfers the item reference only; content arrives through normal sync (LSYN-006).
- **Data:** None.
- **API and events:** None.
- **UI:** Sheet row.
- **Repo placement:** Sheet UI plus `packages/core/src/local-sync/` (`new`).
- **Dependencies:** DISC-020, LSYN-006.
- **Acceptance:**
  - [ ] No Handoff API use exists in v1.
  - [ ] The offer never interrupts.
- **Test plan:** Two-device walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Row localized.
