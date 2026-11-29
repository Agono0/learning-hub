# 25. Platform: low-resource device edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per low-resource failure mode. Basics live in 47-low-resource-devices (PLAT-506..513); these entries cover memory kills, storage scarcity, slow CPUs and rendering fallbacks.

### PLAT-770 Memory kill recovery

- **Parent / sub-features:** 47-low-resource-devices.
- **What it does:** The OS killing the app under pressure.
- **Rules and edge cases:**
  1. In-progress work checkpoints so a kill never loses acknowledged data (aligns with PLAT-507, PLAT-508) (new rule).
  2. Relaunch after a kill restores the last safe state (aligns with 50-crash-recovery-edge) (new rule).
  3. Kill frequency feeds device-class records (aligns with PLAT-506) (new rule).
  4. Background discovery stops before the app becomes a kill candidate (aligns with DISC-015 in folder 26) (new rule).
- **Data:** Checkpoint state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-506, PLAT-507, PLAT-508, DISC-015.
- **Acceptance:**
  - [ ] Kills never lose user data.
- **Test plan:** Pressure-induced kill tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-771 Memory warning degradation ladder

- **Parent / sub-features:** PLAT-507.
- **What it does:** Shedding work as memory tightens.
- **Rules and edge cases:**
  1. Warning levels shed caches first, then background work, then non-essential UI (aligns with PLAT-507, PLAT-509) (new rule).
  2. The ladder and its triggers document per platform (new rule).
  3. Shedding never drops unsaved user input (new rule).
  4. Recovery re-fetches shed caches lazily (new rule).
- **Data:** Ladder state.
- **API and events:** Pressure events.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-507, PLAT-509.
- **Acceptance:**
  - [ ] Degradation is ordered and recoverable.
- **Test plan:** Warning-level tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-772 Low storage device behavior

- **Parent / sub-features:** PLAT-511.
- **What it does:** Devices permanently near full.
- **Rules and edge cases:**
  1. Install and update size budgets shrink for low-storage devices (aligns with PLAT-340) (new rule).
  2. Cache ceilings scale with free space (proposal: max 5 percent of free) (new rule).
  3. Low-storage states surface with cleanup guidance (new rule).
  4. Attachment downloads confirm when free space is tight (aligns with LSYN-093 in folder 26) (new rule).
- **Data:** Storage stats.
- **API and events:** None.
- **UI:** Cleanup guidance.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-340, PLAT-511, LSYN-093.
- **Acceptance:**
  - [ ] Low storage never breaks core flows.
- **Test plan:** Storage-pressure tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-773 Slow CPU scheduling

- **Parent / sub-features:** PLAT-512.
- **What it does:** Keeping the UI responsive on weak processors.
- **Rules and edge cases:**
  1. Heavy work moves off the main thread with chunked scheduling (aligns with PLAT-512) (new rule).
  2. Frame-rate targets lower gracefully on constrained devices (aligns with PLAT-617) (new rule).
  3. Long operations show progress instead of appearing hung (new rule).
  4. CPU-bound tests run on throttled CI profiles (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Progress states.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-512, PLAT-617.
- **Acceptance:**
  - [ ] UI never hangs on slow CPUs.
- **Test plan:** Throttled-CPU tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Progress localized.

### PLAT-774 Software rendering fallbacks

- **Parent / sub-features:** PLAT-513.
- **What it does:** No usable GPU.
- **Rules and edge cases:**
  1. GPU unavailability falls back to software rendering with reduced effects (aligns with PLAT-513) (new rule).
  2. Fallback detection caches per device (new rule).
  3. Visual feature parity documents per fallback tier (new rule).
  4. Fallback states log for device-class records (new rule).
- **Data:** Rendering tier.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-513.
- **Acceptance:**
  - [ ] Software rendering stays usable.
- **Test plan:** Forced-fallback tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-775 Web memory ceilings

- **Parent / sub-features:** PLAT-510.
- **What it does:** Browser tabs hitting memory limits.
- **Rules and edge cases:**
  1. Large lists virtualize within browser memory budgets (aligns with PLAT-510) (new rule).
  2. Media handling streams instead of buffering fully (aligns with PLAT-362) (new rule).
  3. Approaching the ceiling sheds caches per the PLAT-771 ladder (new rule).
  4. Tab crash recovery restores the last safe state (aligns with PLAT-578) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/web/` (`unknown`).
- **Dependencies:** PLAT-362, PLAT-510, PLAT-578, PLAT-771.
- **Acceptance:**
  - [ ] Tabs survive memory pressure.
- **Test plan:** Memory ceiling tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-776 Device class detection accuracy

- **Parent / sub-features:** 47-low-resource-devices.
- **What it does:** Knowing the device is constrained.
- **Rules and edge cases:**
  1. Device class derives from measured signals (RAM, cores, storage), not model lists (aligns with PLAT-506) (new rule).
  2. Classification reruns on OS upgrades (aligns with PLAT-498-style revalidation) (new rule).
  3. Users can override the class in developer settings (aligns with PLAT-410) (new rule).
  4. Classification feeds rate limits per LSYN-225 in folder 26 (new rule).
- **Data:** Device class.
- **API and events:** None.
- **UI:** Developer override.
- **Repo placement:** `apps/native/` (`unknown`).
- **Dependencies:** PLAT-410, PLAT-506, LSYN-225.
- **Acceptance:**
  - [ ] Misclassification is correctable.
- **Test plan:** Signal simulation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-777 Low-resource test lab

- **Parent / sub-features:** 47-low-resource-devices.
- **What it does:** Representing weak devices in testing.
- **Rules and edge cases:**
  1. Reference low-end devices per platform form the test lab (aligns with PLAT-506) (new rule).
  2. CI emulated profiles approximate the lab for regression screening (new rule).
  3. Lab results record per release (aligns with DISC-259 in folder 26) (new rule).
  4. Lab device list reviews annually (new rule).
- **Data:** Lab records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` test lab (`unknown`).
- **Dependencies:** PLAT-506, DISC-259.
- **Acceptance:**
  - [ ] Low-end regressions catch in the lab.
- **Test plan:** Lab runs per release.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
