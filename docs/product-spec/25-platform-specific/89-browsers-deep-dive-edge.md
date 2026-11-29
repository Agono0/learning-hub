# 25. Platform: browser deep-dive edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per browser-engine failure mode. Basics live in 44-browsers-deep-dive (PLAT-480..483); these entries cover engine-specific bugs, in-app webviews, auto-update breakage and storage differences.

### PLAT-842 Chromium version fragmentation

- **Parent / sub-features:** 44-browsers-deep-dive.
- **What it does:** Many Chrome and Edge versions in the field.
- **Rules and edge cases:**
  1. Supported version window documents per PLAT-480 with test coverage at the edges (new rule).
  2. Enterprise-pinned old versions record as known environments (new rule).
  3. Engine-specific bugs track with reproduction versions (new rule).
  4. Auto-update breakage detection follows PLAT-501 (new rule).
- **Data:** Version records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-480, PLAT-501.
- **Acceptance:**
  - [ ] The support window is explicit.
- **Test plan:** Version matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-843 Firefox-specific behaviors

- **Parent / sub-features:** PLAT-481.
- **What it does:** Gecko differences that bite.
- **Rules and edge cases:**
  1. Storage, service worker and media differences record per PLAT-481 (new rule).
  2. Tracking-protection interactions test per release (aligns with PLAT-791) (new rule).
  3. Firefox-only bugs get dedicated repros per DISC-297 in folder 26 (new rule).
  4. ESR channel support documents separately (new rule).
- **Data:** Behavior records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-481, PLAT-791, DISC-297.
- **Acceptance:**
  - [ ] Firefox parity is tested, not assumed.
- **Test plan:** Firefox matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-844 Safari and WebKit quirks

- **Parent / sub-features:** PLAT-482.
- **What it does:** WebKit's distinct rules.
- **Rules and edge cases:**
  1. ITP storage effects follow PLAT-791-class handling per PLAT-482 (new rule).
  2. Safari version ties to OS version; support windows follow PLAT-191 and PLAT-193 (new rule).
  3. WebKit-specific rendering bugs record with workarounds (new rule).
  4. Technology Preview testing feeds the compatibility watch per PLAT-505 (new rule).
- **Data:** Quirk records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-191, PLAT-193, PLAT-482, PLAT-505.
- **Acceptance:**
  - [ ] Safari gaps are recorded and worked around.
- **Test plan:** Safari matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-845 In-app browser and WebView differences

- **Parent / sub-features:** PLAT-483.
- **What it does:** Links opening in stripped webviews.
- **Rules and edge cases:**
  1. In-app browser detection offers the open-in-browser path per PLAT-483 (new rule).
  2. Feature detection, never UA sniffing, gates degraded behavior (aligns with PLAT-260) (new rule).
  3. Auth flows in webviews follow 29-auth-flows-platform rules (new rule).
  4. Known-bad webview versions block with explanation (new rule).
- **Data:** Webview records.
- **API and events:** None.
- **UI:** Open-in-browser prompt.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-260, PLAT-483.
- **Acceptance:**
  - [ ] Webviews never trap users.
- **Test plan:** Webview matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompt localized.

### PLAT-846 Browser storage engine differences

- **Parent / sub-features:** PLAT-400.
- **What it does:** IndexedDB and cache API behavior per engine.
- **Rules and edge cases:**
  1. Quota behavior per engine follows PLAT-400 records (new rule).
  2. Transaction and durability differences record per engine (unverified per version) (new rule).
  3. Storage tests run per engine in CI per PLAT-842 window (new rule).
  4. Eviction behavior differences feed PLAT-786 recovery design (new rule).
- **Data:** Engine records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-400, PLAT-786, PLAT-842.
- **Acceptance:**
  - [ ] Storage behaves per recorded engine rules.
- **Test plan:** Storage matrix.
- **Sources:** Durability unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-847 Browser auto-update breakage watch

- **Parent / sub-features:** PLAT-501.
- **What it does:** A browser update breaking us overnight.
- **Rules and edge cases:**
  1. Canary and beta channel smoke tests run continuously per PLAT-501 (new rule).
  2. Breakage triage has a severity ladder with response targets (new rule).
  3. Hotfix paths per platform document per 65-signing-distribution-edge (new rule).
  4. Postmortems feed the DISC-297 repro library in folder 26 (new rule).
- **Data:** Breakage records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-501, DISC-297.
- **Acceptance:**
  - [ ] Browser updates never blindside users for long.
- **Test plan:** Channel watch runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-848 Extension and PWA interplay

- **Parent / sub-features:** 05-web-pwa.
- **What it does:** PWA and extension installed together.
- **Rules and edge cases:**
  1. Duplicate notification sources dedupe per PLAT-726-class rules (new rule).
  2. Deep link ownership between PWA and extension documents (aligns with PLAT-678) (new rule).
  3. Shared storage boundaries follow PLAT-165-class rules (new rule).
  4. Both-installed detection avoids double prompts (new rule).
- **Data:** Install state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-678.
- **Acceptance:**
  - [ ] Coexistence never doubles or conflicts.
- **Test plan:** Coexistence tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-849 Browser test lab currency

- **Parent / sub-features:** 44-browsers-deep-dive.
- **What it does:** Keeping tested browsers current.
- **Rules and edge cases:**
  1. The browser test matrix updates per channel release cadence (aligns with PLAT-842) (new rule).
  2. Test infrastructure versions pin and record (new rule).
  3. Matrix results attach to release records per DISC-292 in folder 26 (new rule).
  4. Retired versions leave the matrix with a note (new rule).
- **Data:** Matrix records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` test matrix (`unknown`).
- **Dependencies:** PLAT-842, DISC-292.
- **Acceptance:**
  - [ ] The matrix reflects the field.
- **Test plan:** Matrix audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
