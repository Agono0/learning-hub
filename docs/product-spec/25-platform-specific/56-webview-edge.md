# 25. Platform specific: WebView edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per WebView failure mode. WebView shell rules live in 08-webview-shell and 28-webview-shell-behavior; these entries cover crashes, version drift and security edges of the embedded browser.

### PLAT-578 WebView crash recovery

- **Parent / sub-features:** 08-webview-shell.
- **What it does:** The embedded web content process dying.
- **Rules and edge cases:**
  1. A crashed WebView reloads automatically once; a second crash within 60 seconds (proposal) shows an error view with manual retry (new rule).
  2. Reload restores editor state from the recovery buffer (PLAT-536) (new rule).
  3. Crash counts feed diagnostics; repeated crashes suggest the version-specific workaround list (new rule).
  4. WebView crashes never take down native chrome; the shell survives (new rule).
- **Data:** Recovery buffer.
- **API and events:** WebView process events.
- **UI:** Error view with retry.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** 08-webview-shell entries, PLAT-536.
- **Acceptance:**
  - [ ] Single crashes recover invisibly; repeats surface honestly.
- **Test plan:** Forced WebView process kills.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error view localized.

### PLAT-579 WebView version mismatch

- **Parent / sub-features:** PLAT-578.
- **What it does:** App code expecting a newer WebView than installed.
- **Rules and edge cases:**
  1. Minimum WebView versions per platform are declared in 14-version-support (new rule).
  2. Below-minimum WebViews show an update prompt with the platform-specific update path (new rule).
  3. Feature detection gates individual features; the whole app never blocks on one feature (new rule).
  4. Version skew between WebView and app after an update re-validates on next launch (aligns with PLAT-502) (new rule).
- **Data:** WebView version.
- **API and events:** None.
- **UI:** Update prompt.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** PLAT-502, PLAT-578.
- **Acceptance:**
  - [ ] Old WebViews get a clear update path.
- **Test plan:** Version matrix on emulators.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-580 WebView memory limits

- **Parent / sub-features:** PLAT-578, PLAT-510.
- **What it does:** WebView memory ceilings.
- **Rules and edge cases:**
  1. WebView memory budgets follow 08-webview-shell; exceeding budgets triggers cache trims before crashes (new rule).
  2. Large vaults virtualize per PLAT-510 rules (new rule).
  3. Android WebView and WKWebView limits differ; budgets are per platform (unverified numbers) (new rule).
  4. Budget breaches log for diagnostics (new rule).
- **Data:** Memory counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** PLAT-510, PLAT-578.
- **Acceptance:**
  - [ ] Budget breaches trim before crashing.
- **Test plan:** Memory pressure in WebView.
- **Sources:** Platform numbers unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-581 Navigation hijack protection

- **Parent / sub-features:** 28-webview-shell-behavior.
- **What it does:** Content trying to navigate the WebView away.
- **Rules and edge cases:**
  1. Top-level navigation is restricted to the app origin; everything else opens in the system browser or is blocked per 28-webview-shell-behavior (new rule).
  2. Redirect chains validate hop by hop (new rule).
  3. window.open and target=_blank route through the same policy (new rule).
  4. Blocked navigations log the destination domain only (privacy, aligns with LSYN-040) (new rule).
- **Data:** None.
- **API and events:** Navigation policy events.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** 28-webview-shell-behavior entries.
- **Acceptance:**
  - [ ] No content navigates the shell away.
- **Test plan:** Navigation attack corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-582 Mixed content and insecure resources

- **Parent / sub-features:** PLAT-581.
- **What it does:** HTTP resources inside the app context.
- **Rules and edge cases:**
  1. The app origin loads no insecure subresources; mixed content is blocked (new rule).
  2. User-linked external content loads per the content policy in 28-webview-shell-behavior (new rule).
  3. Local-sync peer content loads over the peer TLS channel, never plain HTTP (aligns with LSYN-134) (new rule).
  4. Policy violations log domains only (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** LSYN-134, PLAT-581.
- **Acceptance:**
  - [ ] No mixed content in app surfaces.
- **Test plan:** Mixed content corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-583 WebView zoom and text scaling

- **Parent / sub-features:** PLAT-492.
- **What it does:** Zoom behavior inside the WebView.
- **Rules and edge cases:**
  1. App-level zoom follows the text-scaling rules (PLAT-492), not pinch-to-zoom of fixed layouts (new rule).
  2. Editor content zooms independently of chrome where the user sets it (new rule).
  3. Zoom state persists per window per PLAT-568 restore rules (new rule).
  4. Accessibility text scaling and zoom compose without double-scaling (new rule).
- **Data:** Zoom state.
- **API and events:** None.
- **UI:** Zoom controls.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** PLAT-492, PLAT-568, PLAT-578.
- **Acceptance:**
  - [ ] Zoom and text scaling compose sanely.
- **Test plan:** Zoom plus Dynamic Type matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Zoom controls localized.

### PLAT-584 WebView accessibility tree

- **Parent / sub-features:** PLAT-578, PLAT-484.
- **What it does:** Screen readers reaching into WebView content.
- **Rules and edge cases:**
  1. The WebView exposes its accessibility tree to platform screen readers (WKWebView, Android WebView, WebView2 each verified separately) (unverified per version) (new rule).
  2. Focus crossing between native chrome and WebView content is seamless (new rule).
  3. The accessibility audit (PLAT-495) includes WebView-specific passes (new rule).
  4. Known platform gaps document in help (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** All surfaces.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** PLAT-484, PLAT-495, PLAT-578.
- **Acceptance:**
  - [ ] Screen readers traverse native-to-web seamlessly.
- **Test plan:** Screen-reader WebView pass per platform.
- **Sources:** Per-version behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** RTL traversal verified.

### PLAT-585 WebView updates mid-session

- **Parent / sub-features:** PLAT-579.
- **What it does:** The OS updating the WebView while the app runs.
- **Rules and edge cases:**
  1. A WebView update mid-session takes effect on next launch; running sessions never reload forcibly (new rule).
  2. Post-update first launch re-validates per PLAT-502 (new rule).
  3. Update-caused regressions roll into the browser-matrix tracking (44-browsers-deep-dive) where applicable (new rule).
  4. Users get no notification about WebView updates; they are invisible unless something breaks (new rule).
- **Data:** WebView version record.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` WebView layer (`unknown`).
- **Dependencies:** PLAT-502, PLAT-579.
- **Acceptance:**
  - [ ] Updates never interrupt a session.
- **Test plan:** Simulated WebView swap.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
