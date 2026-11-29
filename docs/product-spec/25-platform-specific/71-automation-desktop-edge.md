# 25. Platform: desktop automation edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per desktop automation failure mode. Basics live in 17-macos-automation and 18-windows-automation; these entries cover shortcut flakiness, URI handler abuse, clipboard privacy and accessibility permission churn.

### PLAT-698 macOS Shortcuts flakiness

- **Parent / sub-features:** 17-macos-automation.
- **What it does:** Shortcuts failing intermittently.
- **Rules and edge cases:**
  1. Shortcut failures return a typed error (timeout, permission, not found), never a generic failure (new rule).
  2. First-run shortcut installation verifies by executing a no-op shortcut (new rule).
  3. Shortcuts deleted by the user surface as not found with reinstall guidance (new rule).
  4. Failure rates per shortcut log for reliability review (aligns with PLAT-595) (new rule).
- **Data:** Failure stats.
- **API and events:** None.
- **UI:** Reinstall guidance.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** PLAT-147.
- **Acceptance:**
  - [ ] Flaky shortcuts degrade with clear errors.
- **Test plan:** Failure injection per shortcut.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-699 URI scheme abuse surface

- **Parent / sub-features:** PLAT-217.
- **What it does:** Malicious `learning-hub://` links.
- **Rules and edge cases:**
  1. URI handlers validate action names against a fixed allowlist (aligns with PLAT-314 pattern) (new rule).
  2. Parameters sanitize before use; no shell interpolation ever (new rule).
  3. Destructive actions via URI require in-app confirmation (aligns with PLAT-313) (new rule).
  4. Unknown actions drop with a security log (new rule).
- **Data:** Allowlist.
- **API and events:** URI events.
- **UI:** Confirmation dialogs.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`).
- **Dependencies:** PLAT-217, PLAT-313, PLAT-314.
- **Acceptance:**
  - [ ] Crafted URIs cannot trigger unintended actions.
- **Test plan:** URI fuzzing.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Dialogs localized.

### PLAT-700 Clipboard privacy

- **Parent / sub-features:** PLAT-114.
- **What it does:** Sensitive data in the clipboard.
- **Rules and edge cases:**
  1. Password-type clipboard content never indexes, syncs or logs (aligns with PLAT-297) (new rule).
  2. Clipboard monitoring announces in settings with an off switch (new rule).
  3. Clipboard history, if kept, is local-only and excluded from sync (aligns with PLAT-363/PLAT-484 sync scoping) (new rule).
  4. Copy-to-clipboard actions in the app mark sensitive content per-platform where supported (unverified API coverage) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Settings toggle.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-114, PLAT-297, PLAT-363, PLAT-484.
- **Acceptance:**
  - [ ] Sensitive clipboard data never leaves the device.
- **Test plan:** Clipboard content audit.
- **Sources:** Marking APIs unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-701 Accessibility permission churn

- **Parent / sub-features:** 17-macos-automation.
- **What it does:** macOS revoking accessibility after updates.
- **Rules and edge cases:**
  1. Revocation detection follows the PLAT-498 reset rules (new rule).
  2. Features depending on accessibility degrade with PLAT-245 guidance (new rule).
  3. Re-grant flows deep link to the exact settings pane (new rule).
  4. Permission state is checked on launch and on use, never assumed (aligns with PLAT-260) (new rule).
- **Data:** Permission state.
- **API and events:** Permission events.
- **UI:** Guidance and deep link.
- **Repo placement:** `apps/native/src-tauri` macOS layer (`unknown`).
- **Dependencies:** PLAT-245, PLAT-260, PLAT-498.
- **Acceptance:**
  - [ ] Churn degrades with guidance, never breakage.
- **Test plan:** Permission revocation test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-702 Windows URI handler registration

- **Parent / sub-features:** 18-windows-automation.
- **What it does:** Competing app registering the same scheme.
- **Rules and edge cases:**
  1. Registration conflicts detect at install and launch; the app reports the conflict, never fights over the scheme (new rule).
  2. Re-registration offers through settings only (new rule).
  3. Windows version differences in default-app handling document per version (unverified per build) (new rule).
  4. Uninstall deregisters cleanly (aligns with PLAT-584) (new rule).
- **Data:** Registration state.
- **API and events:** None.
- **UI:** Conflict notice.
- **Repo placement:** `apps/native/src-tauri` Windows layer (`unknown`).
- **Dependencies:** PLAT-217, PLAT-584.
- **Acceptance:**
  - [ ] Conflicts surface without breaking either app.
- **Test plan:** Conflict simulation.
- **Sources:** Windows behavior unverified per build.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-703 Desktop automation rate limits

- **Parent / sub-features:** 17-macos-automation, 18-windows-automation.
- **What it does:** Automation loops hammering the system.
- **Rules and edge cases:**
  1. Automation triggers coalesce within 500ms windows (proposal) (new rule).
  2. Per-minute caps (proposal: 60) apply with logged drops (new rule).
  3. Runaway automation detection (repeated identical triggers) pauses the rule with a notice (aligns with DISC-069 pattern) (new rule).
  4. Caps list in settings with documentation (new rule).
- **Data:** Trigger stats.
- **API and events:** None.
- **UI:** Pause notice.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`).
- **Dependencies:** PLAT-147.
- **Acceptance:**
  - [ ] Runaway automation never destabilizes the app.
- **Test plan:** Trigger flood test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-704 Cross-desktop automation parity

- **Parent / sub-features:** PLAT-130, PLAT-131.
- **What it does:** Same automation on macOS and Windows.
- **Rules and edge cases:**
  1. Capability parity lives in records (44-platform-version-records); gaps document per platform (new rule).
  2. Shared automation definitions translate per platform at the abstraction layer (aligns with PLAT-686 pattern) (new rule).
  3. Parity gaps surface in settings as platform notes (new rule).
  4. Tests run per platform in CI (aligns with PLAT-627) (new rule).
- **Data:** Parity records.
- **API and events:** None.
- **UI:** Platform notes.
- **Repo placement:** Platform layers (`unknown`).
- **Dependencies:** PLAT-130, PLAT-131, PLAT-627.
- **Acceptance:**
  - [ ] Gaps are documented and visible.
- **Test plan:** Parity matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notes localized.

### PLAT-705 Automation with the app not running

- **Parent / sub-features:** PLAT-147.
- **What it does:** Shortcuts and URIs when the app is closed.
- **Rules and edge cases:**
  1. URI launches start the app and queue the action until ready (new rule).
  2. Shortcut actions when the app is closed queue via a dropbox mechanism where the OS supports it, else fail with a clear error (unverified per OS) (new rule).
  3. Queued actions execute once, in order, after startup (new rule).
  4. Queued action state persists across crashes (aligns with PLAT-420) (new rule).
- **Data:** Action queue.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/src/` (`unknown`).
- **Dependencies:** PLAT-147, PLAT-420.
- **Acceptance:**
  - [ ] Closed-app automation never silently drops.
- **Test plan:** Closed-app invocation tests.
- **Sources:** Dropbox mechanism unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error localized.
