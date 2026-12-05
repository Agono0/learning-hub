# 25. Platform-specific: security hardening surfaces

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per hardening surface. Anchors: `apps/native/src-tauri/capabilities/` (read at baseline), `apps/web/src/platform/` (existing).

### PLAT-260 Content security policy and webview hardening

- **Parent / sub-features:** PLAT-080, PLAT-040.
- **What it does:** The rules constraining what the web layer may load and run.
- **Rules and edge cases:**
  1. A content security policy restricts script, style, image, font and connect sources to the app origin and named required endpoints; the policy text lives in one reviewed file (new rule).
  2. No inline scripts; dynamic script loading is forbidden (new rule).
  3. The desktop webview disables navigation away from the app origin except whitelisted external links that open in the system browser (new rule).
  4. Any CSP violation reports to the local diagnostics log (LSYN-039 pattern), never to a third party (new rule).
- **Data:** None.
- **API and events:** CSP violation log lines.
- **UI:** None.
- **Repo placement:** `apps/web` headers and `apps/native/src-tauri` config (existing, extend).
- **Dependencies:** PLAT-080.
- **Acceptance:**
  - [ ] No inline script exists in the bundle.
  - [ ] External links open in the system browser.
- **Test plan:** CSP audit; navigation attempts test.
- **Sources:** Web security conventions; rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-261 Desktop IPC surface

- **Parent / sub-features:** PLAT-040, PLAT-060.
- **What it does:** Constraining what the webview may ask the native side to do.
- **Rules and edge cases:**
  1. Native commands are exposed through the capability files only (`apps/native/src-tauri/capabilities/`, existing); every exposed command has a justification comment (new rule).
  2. Every command validates its arguments as untrusted input; the webview is never trusted (new rule).
  3. File-system commands are scoped to the app data roots (files 11 of this folder); no command takes an arbitrary path (new rule).
  4. Adding a command requires a review note naming its worst-case misuse (new rule).
- **Data:** None.
- **API and events:** Command rejection log lines.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/capabilities/` and command handlers (existing, extend).
- **Dependencies:** PLAT-260.
- **Acceptance:**
  - [ ] Every exposed command validates arguments.
  - [ ] No arbitrary-path command exists.
- **Test plan:** IPC fuzz tests.
- **Sources:** Repo anchors `capabilities/` (existing); rules ours.
- **Baseline:** [x] Capability files exist; [ ] review and validation rules new.
- **Arabic and RTL:** None.

### PLAT-262 Dependency and supply chain hygiene

- **Parent / sub-features:** PLAT-230 through PLAT-234.
- **What it does:** Rules for third-party dependencies across platforms.
- **Rules and edge cases:**
  1. Dependencies are pinned with lockfiles; CI fails on lockfile drift (new rule).
  2. New native dependencies need a license check and a maintenance note before merge (AGPL constraints per project policy; new rule).
  3. Release builds run a vulnerability audit; critical findings block the release (new rule).
  4. No dependency may phone home from the shipped app without a spec entry saying so (new rule).
- **Data:** None.
- **API and events:** CI audit results.
- **UI:** None.
- **Repo placement:** CI workflow files (`unknown`: confirm layout).
- **Dependencies:** PLAT-230..234.
- **Acceptance:**
  - [ ] Lockfile drift fails CI.
  - [ ] Critical findings block releases.
- **Test plan:** Pipeline audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-263 Secret storage per platform

- **Parent / sub-features:** PLAT-023, PLAT-160..165.
- **What it does:** Where secrets live on each platform.
- **Rules and edge cases:**
  1. iOS: Keychain; Android: Keystore-backed storage; Windows, macOS, Linux desktop: the platform credential store via the Tauri keyring approach (unverified: confirm the keyring crate in use); web: no persistent secrets beyond session tokens in memory (new rule).
  2. Secrets never appear in logs, diagnostics exports, analytics or crash reports; the diagnostics redaction (DISC-016) includes secret-shaped strings (new rule).
  3. Secrets never ride URLs, deep links or pairing payloads (aligns with PLAT-201 rule 1).
  4. Losing access to the platform store (keychain reset) is a named re-authentication flow, never silent data loss (new rule).
- **Data:** None new.
- **API and events:** None.
- **UI:** Re-authentication flow.
- **Repo placement:** Platform secret bridges (`unknown`: confirm locations).
- **Dependencies:** PLAT-023, DISC-016, PLAT-201.
- **Acceptance:**
  - [ ] Diagnostics contain no secret-shaped strings.
  - [ ] Keychain reset yields a named re-auth flow.
- **Test plan:** Secret-leak audit; reset walkthrough.
- **Sources:** Platform keystore conventions; desktop keyring approach unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Re-auth copy localized.
