# 25. Platform-specific: webview shell limits

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per webview shell behavior. File 08 of this folder introduced the shell (PLAT-129); these entries cover its runtime limits. Anchor: `apps/native/src-tauri/tauri.conf.json` (read at baseline).

### PLAT-320 Webview navigation containment

- **Parent / sub-features:** PLAT-129, PLAT-260.
- **What it does:** What the embedded webview may navigate to.
- **Rules and edge cases:**
  1. The webview loads the app origin only; any navigation to another origin is intercepted and opened in the system browser (aligns with PLAT-260 rule 3).
  2. Window-open requests from the web layer open in the system browser, never in a second webview (aligns with PLAT-243).
  3. Download requests route through the platform save dialog (PLAT-244); the webview never writes files itself (new rule).
  4. A lost app origin (server down, corrupted bundle) shows a local error page with retry, never a browser chrome error (new rule).
- **Data:** None.
- **API and events:** Navigation interception events.
- **UI:** Local error page.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-243, PLAT-244, PLAT-260.
- **Acceptance:**
  - [ ] External navigation always lands in the system browser.
  - [ ] A lost origin shows the local error page.
- **Test plan:** Navigation interception tests.
- **Sources:** Repo anchor `tauri.conf.json` (existing); rules ours.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error page localized.

### PLAT-321 Webview process lifecycle

- **Parent / sub-features:** PLAT-129.
- **What it does:** How the shell manages the webview process.
- **Rules and edge cases:**
  1. A crashed webview process (mobile jetsam, desktop OOM) reloads automatically once; the second crash within proposal 5 minutes shows the error page instead of a reload loop (aligns with PLAT-302).
  2. Reload restores route and unsaved state from the web layer's autosave; the shell never claims more (aligns with PLAT-302 rule 2).
  3. Backgrounding on mobile suspends the webview per platform rules; foregrounding resumes without a full reload unless the OS killed it (new rule).
  4. Lock state survives any webview reload (PLAT-220).
- **Data:** Crash timestamps in memory.
- **API and events:** Reload events to diagnostics.
- **UI:** None new.
- **Repo placement:** `apps/native/src-tauri` and mobile shells (`unknown`: confirm mobile shell locations).
- **Dependencies:** PLAT-220, PLAT-302.
- **Acceptance:**
  - [ ] No reload loop on repeated crashes.
  - [ ] Lock state survives reloads.
- **Test plan:** Forced webview kill walkthroughs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-322 Webview zoom and display scaling

- **Parent / sub-features:** PLAT-129, PLAT-291.
- **What it does:** How zoom and OS display scaling affect the shell.
- **Rules and edge cases:**
  1. The desktop shell respects OS display scaling; the web layer never applies its own second scaling factor (new rule).
  2. Pinch zoom is disabled in the shell; text scaling goes through PLAT-291 mechanisms instead (new rule).
  3. High-contrast and forced-colors modes pass through to the web layer; the shell never overrides them (new rule).
  4. Minimum window size proposal 360 by 560 logical pixels; below it, content scrolls rather than shrinks (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri/tauri.conf.json` (existing, extend).
- **Dependencies:** PLAT-291.
- **Acceptance:**
  - [ ] No double scaling on scaled displays.
  - [ ] Forced-colors mode renders correctly.
- **Test plan:** Display-scale matrix walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
