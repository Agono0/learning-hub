# 25. Platform: permission matrix edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per permission-matrix failure mode. Basics live in 09-permission-matrix (PLAT-140..149); these entries cover permanent denial, partial grants, revocation timing, education fatigue and per-platform quirks.

### PLAT-730 Permanent denial detection

- **Parent / sub-features:** 09-permission-matrix.
- **What it does:** "Don't ask again" states per platform.
- **Rules and edge cases:**
  1. Permanent denial detects via platform API where available, else via repeated instant denial (unverified per platform) (new rule).
  2. Permanently denied permissions never re-prompt; they show the settings deep link (aligns with PLAT-149) (new rule).
  3. The affected feature lists the exact impact in settings (aligns with PLAT-727) (new rule).
  4. Detection outcomes record per permission per platform (new rule).
- **Data:** Denial state.
- **API and events:** None.
- **UI:** Settings deep link.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** PLAT-149, PLAT-727.
- **Acceptance:**
  - [ ] Permanent denial never loops prompts.
- **Test plan:** Denial state matrix.
- **Sources:** Detection unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-731 Partial and limited grants

- **Parent / sub-features:** PLAT-148.
- **What it does:** Limited photo access, approximate location, selected contacts.
- **Rules and edge cases:**
  1. Limited grants detect and the feature adapts its copy and scope (aligns with PLAT-148) (new rule).
  2. The app never nags for the full grant more than once per version (aligns with PLAT-149) (new rule).
  3. Limited-grant behavior tests cover each limited mode per platform (new rule).
  4. Upgrade prompts (limited to full) appear only at the moment of need (new rule).
- **Data:** Grant level.
- **API and events:** None.
- **UI:** Adaptive copy.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** PLAT-148, PLAT-149.
- **Acceptance:**
  - [ ] Limited grants work without nagging.
- **Test plan:** Limited grant matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-732 Revocation while in use

- **Parent / sub-features:** 09-permission-matrix.
- **What it does:** Permission pulled mid-operation.
- **Rules and edge cases:**
  1. Revocation events interrupt the operation with a typed error and a safe stop (new rule).
  2. Partial work persists per the operation's checkpoint rules (aligns with LSYN-081 pattern in folder 26) (new rule).
  3. The next launch shows the impact notice once (aligns with PLAT-498 reset rules) (new rule).
  4. Revocation during background work never crashes the process (new rule).
- **Data:** None.
- **API and events:** Revocation events.
- **UI:** Impact notice.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** PLAT-498.
- **Acceptance:**
  - [ ] Revocation stops safely, never crashes.
- **Test plan:** Revocation injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-733 Prompt fatigue guardrails

- **Parent / sub-features:** PLAT-149.
- **What it does:** Too many permission prompts at once.
- **Rules and edge cases:**
  1. Prompts queue and present one at a time (aligns with PLAT-149) (new rule).
  2. Onboarding requests only what the first run needs; the rest defer to the moment of need (new rule).
  3. Denied-then-needed-later prompts include the reason in the app's own UI first (new rule).
  4. Prompt frequency metrics review per release (new rule).
- **Data:** Prompt history.
- **API and events:** None.
- **UI:** Pre-prompt rationale.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** PLAT-149.
- **Acceptance:**
  - [ ] Users never face a prompt wall.
- **Test plan:** Onboarding prompt audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Rationale localized.

### PLAT-734 Exact alarm and special access permissions

- **Parent / sub-features:** PLAT-142, PLAT-143.
- **What it does:** Special-access grants outside the runtime model.
- **Rules and edge cases:**
  1. Special access (exact alarms, battery exemption, overlay) requests through settings deep links with explanation (aligns with PLAT-142, PLAT-143) (new rule).
  2. The app works with reduced capability when special access is denied (new rule).
  3. OEM-specific paths for these settings document in 40-android-oem-variants (new rule).
  4. Revocation detection follows PLAT-732 rules (new rule).
- **Data:** Grant state.
- **API and events:** None.
- **UI:** Explanation and deep link.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-142, PLAT-143, PLAT-732.
- **Acceptance:**
  - [ ] Special access denial degrades, never breaks.
- **Test plan:** Special access matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### PLAT-735 Permission education content

- **Parent / sub-features:** PLAT-149.
- **What it does:** What we say before the system prompt.
- **Rules and edge cases:**
  1. Education names the concrete feature and the exact data used (aligns with PLAT-552 hygiene rules) (new rule).
  2. Education appears once per permission per install unless the user asks (new rule).
  3. Copy reviews per release for accuracy against actual behavior (aligns with PLAT-103 honesty rules) (new rule).
  4. Education is skippable and never blocks unrelated features (new rule).
- **Data:** Education state.
- **API and events:** None.
- **UI:** Education screens.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** PLAT-103, PLAT-149, PLAT-552.
- **Acceptance:**
  - [ ] Education is accurate and skippable.
- **Test plan:** Copy audit per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Education localized.

### PLAT-736 Cross-device permission consistency

- **Parent / sub-features:** 09-permission-matrix.
- **What it does:** Same user, different grants per device.
- **Rules and edge cases:**
  1. Permission state never syncs between devices; each device asks locally (aligns with LSYN-136 settings sync boundaries in folder 26) (new rule).
  2. Feature availability reflects the local device's grants only (new rule).
  3. Settings show which features are limited on this device and why (new rule).
  4. Sync of data gated by a denied permission pauses only that data class (new rule).
- **Data:** Per-device state.
- **API and events:** None.
- **UI:** Settings limitation notes.
- **Repo placement:** `apps/native/` permission layer (`unknown`).
- **Dependencies:** LSYN-136.
- **Acceptance:**
  - [ ] Devices disagree safely.
- **Test plan:** Mixed-grant device matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notes localized.

### PLAT-737 Permission matrix documentation

- **Parent / sub-features:** 09-permission-matrix.
- **What it does:** Keeping the matrix honest.
- **Rules and edge cases:**
  1. Every permission lists purpose, prompts, denial impact and revocation behavior in the matrix doc (new rule).
  2. The matrix regenerates from code declarations where the platform allows (unverified tooling) (new rule).
  3. Matrix review is part of every release checklist (aligns with PLAT-103 distribution rules) (new rule).
  4. Discrepancies between doc and behavior are release blockers (new rule).
- **Data:** Matrix doc.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` permission matrix (`unknown`).
- **Dependencies:** PLAT-103.
- **Acceptance:**
  - [ ] The matrix matches actual behavior.
- **Test plan:** Matrix audit.
- **Sources:** Tooling unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
