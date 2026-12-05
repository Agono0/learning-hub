# 25. Platform specific: PWA edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per PWA failure mode. Web and PWA basics live in 05-web-pwa and 36-web-storage-limits; these entries cover install prompts, offline behavior, service worker updates and eviction.

### PLAT-674 Install prompt suppression and timing

- **Parent / sub-features:** 05-web-pwa.
- **What it does:** When the install prompt appears.
- **Rules and edge cases:**
  1. Install prompts appear only after meaningful engagement, never on first load (proposal: after third visit) (new rule).
  2. Dismissed prompts stay dismissed for 90 days (proposal) (new rule).
  3. The prompt never blocks content; it is a dismissible affordance (new rule).
  4. Installed state detection suppresses the prompt (unverified per browser) (new rule).
- **Data:** Dismissal state.
- **API and events:** Install prompt events.
- **UI:** Install prompt.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** 05-web-pwa entries.
- **Acceptance:**
  - [ ] Prompts never nag or block.
- **Test plan:** Engagement-triggered prompt test.
- **Sources:** Thresholds are proposals; detection unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-675 Offline fallback behavior

- **Parent / sub-features:** PLAT-674.
- **What it does:** The PWA without connectivity.
- **Rules and edge cases:**
  1. Cached content opens offline; the offline state is explicit in the UI (new rule).
  2. Edits offline queue locally and sync on reconnect per the web sync rules (new rule).
  3. Features needing network show their unavailable state, never spinners forever (new rule).
  4. The offline page itself is localized (new rule).
- **Data:** Queued edits.
- **API and events:** Online and offline events.
- **UI:** Offline indicator.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** PLAT-674.
- **Acceptance:**
  - [ ] Offline use is explicit and functional.
- **Test plan:** Offline walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Offline UI localized.

### PLAT-676 Browser storage eviction

- **Parent / sub-features:** 36-web-storage-limits.
- **What it does:** The browser deleting stored data.
- **Rules and edge cases:**
  1. Eviction risk follows 36-web-storage-limits; persistent storage is requested per platform API (unverified per browser) (new rule).
  2. Eviction is detected on next launch by integrity check, and the user re-authenticates and re-syncs (new rule).
  3. Post-eviction state never pretends data is present; the vault state is re-derived honestly (new rule).
  4. Eviction events log for diagnostics (new rule).
- **Data:** Integrity markers.
- **API and events:** None.
- **UI:** Re-auth and re-sync flow.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** 36-web-storage-limits entries, PLAT-674.
- **Acceptance:**
  - [ ] Eviction recovers through re-auth, never corruption.
- **Test plan:** Forced eviction via browser devtools.
- **Sources:** Persistence APIs unverified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-677 Service worker update races

- **Parent / sub-features:** PLAT-674.
- **What it does:** New app versions arriving mid-session.
- **Rules and edge cases:**
  1. New service workers activate on next navigation by default; no forced reload mid-edit (new rule).
  2. Critical updates offer an update-now prompt with state preservation (aligns with PLAT-536) (new rule).
  3. Multiple tabs coordinate so mixed-version tabs never fight (new rule).
  4. Update failures retry on next launch; failure state surfaces in settings (new rule).
- **Data:** Worker version state.
- **API and events:** Lifecycle events.
- **UI:** Update prompt.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** PLAT-536, PLAT-674.
- **Acceptance:**
  - [ ] Updates never lose in-flight edits.
- **Test plan:** Mid-edit update simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-678 PWA deep link routing

- **Parent / sub-features:** 51-deep-link-edge.
- **What it does:** Links opening the PWA versus the browser.
- **Rules and edge cases:**
  1. Links to app URLs open in the installed PWA where the browser supports it (unverified per browser) (new rule).
  2. Unsupported browsers open the same URL in a tab with full functionality (new rule).
  3. In-PWA link handling follows 51-deep-link-edge rules (new rule).
  4. The PWA manifest scope is correct; out-of-scope links open in tabs (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` manifest and routing (`unknown`).
- **Dependencies:** 51-deep-link-edge entries, PLAT-674.
- **Acceptance:**
  - [ ] Links land in the right surface.
- **Test plan:** Link matrix per browser.
- **Sources:** Support unverified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-679 Display-mode changes

- **Parent / sub-features:** PLAT-674.
- **What it does:** Browser tab versus standalone window differences.
- **Rules and edge cases:**
  1. The app detects display mode and adapts chrome accordingly (new rule).
  2. A user switching between tab and installed mode keeps state via storage (new rule).
  3. Display-mode-specific bugs track per mode in the matrix (44-browsers-deep-dive) (new rule).
  4. Window controls overlay support is progressive enhancement, never required (new rule).
- **Data:** None.
- **API and events:** Display mode events.
- **UI:** Chrome adaptation.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** PLAT-674.
- **Acceptance:**
  - [ ] Both modes fully functional.
- **Test plan:** Mode matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL chrome verified per mode.

### PLAT-680 PWA uninstall and data honesty

- **Parent / sub-features:** PLAT-676.
- **What it does:** What uninstalling the PWA removes.
- **Rules and edge cases:**
  1. Uninstall behavior is the browser's; the app documents what each browser removes (unverified per browser) (new rule).
  2. Users are told before risky operations that PWA storage is browser-managed (new rule).
  3. Server-side data deletion follows account deletion flows, not PWA uninstall (new rule).
  4. Documentation covers export-before-uninstall (aligns with LSYN-124) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Documentation.
- **Repo placement:** `apps/web/` docs (`unknown`).
- **Dependencies:** LSYN-124, PLAT-676.
- **Acceptance:**
  - [ ] Uninstall expectations are documented per browser.
- **Test plan:** Documentation audit.
- **Sources:** Browser behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Documentation translated.

### PLAT-681 PWA background limits

- **Parent / sub-features:** LSYN-100.
- **What it does:** What the PWA can do when not open.
- **Rules and edge cases:**
  1. Background sync APIs are used where supported for queued edits (unverified per browser) (new rule).
  2. Unsupported browsers sync on next open; the indicator is honest (aligns with LSYN-100) (new rule).
  3. Periodic background sync is never assumed; it is enhancement only (new rule).
  4. Push for the PWA follows the notification rules (48-notification-failure-modes) (new rule).
- **Data:** Queued edits.
- **API and events:** Background sync events.
- **UI:** Sync indicator.
- **Repo placement:** `apps/web/src/` (`unknown`).
- **Dependencies:** LSYN-100, PLAT-674.
- **Acceptance:**
  - [ ] Queued edits flush on next open everywhere.
- **Test plan:** Background sync matrix.
- **Sources:** API support unverified per browser.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator localized.
