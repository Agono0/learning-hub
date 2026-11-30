# 25. Platform: Linux distribution edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Linux distribution failure mode. Basics live in 43-linux-distros (PLAT-470..473); these entries cover responder variance, package formats, Wayland versus X11 and portal behavior.

### PLAT-834 Reference distro support tiers

- **Parent / sub-features:** 43-linux-distros.
- **What it does:** What we test and what we merely accept.
- **Rules and edge cases:**
  1. Tier-one distros get CI and lab coverage per PLAT-470 (new rule).
  2. Tier-two distros get best-effort support with documented gaps (new rule).
  3. Bug reports from non-tier distros get a triage path, not a dismissal (new rule).
  4. Tier lists review per release (new rule).
- **Data:** Tier records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` platform support (`unknown`).
- **Dependencies:** PLAT-470.
- **Acceptance:**
  - [ ] Support expectations are explicit.
- **Test plan:** Tier matrix runs.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-835 mDNS responder variance per distro

- **Parent / sub-features:** PLAT-471.
- **What it does:** Avahi versus systemd-resolved versus none.
- **Rules and edge cases:**
  1. Responder detection runs at startup per PLAT-471 (new rule).
  2. Missing responder shows the install guidance per distro (new rule).
  3. Responder-specific quirks record per distro (aligns with DISC-232 in folder 26) (new rule).
  4. Fallback to a bundled responder documents its tradeoffs (new rule).
- **Data:** Responder records.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-471, DISC-232.
- **Acceptance:**
  - [ ] Responder issues have per-distro guidance.
- **Test plan:** Distro matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-836 Package format behavior

- **Parent / sub-features:** PLAT-472.
- **What it does:** AppImage, deb, rpm, Flatpak differences.
- **Rules and edge cases:**
  1. Update mechanisms per format document per PLAT-472 (new rule).
  2. Sandboxed formats (Flatpak) record their permission model and its effects on sync (new rule).
  3. Install locations per format follow PLAT-164 (new rule).
  4. Format-specific bugs track with the format label (new rule).
- **Data:** Format records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-164, PLAT-472.
- **Acceptance:**
  - [ ] Every format has a working update path.
- **Test plan:** Format matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-837 Wayland versus X11 behavior

- **Parent / sub-features:** PLAT-473.
- **What it does:** Display server differences.
- **Rules and edge cases:**
  1. Clipboard, global shortcuts and window features differ per server and record per PLAT-473 (new rule).
  2. Missing Wayland features detect at runtime and degrade (new rule).
  3. X11 fallback behavior documents for Wayland-first distros (new rule).
  4. Screenshot and capture features follow per-server rules per PLAT-222 (new rule).
- **Data:** Server records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-222, PLAT-473.
- **Acceptance:**
  - [ ] Display server differences degrade gracefully.
- **Test plan:** Server matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-838 XDG portal interactions

- **Parent / sub-features:** 43-linux-distros.
- **What it does:** Portals for file access, notifications and screenshots.
- **Rules and edge cases:**
  1. Portal usage replaces direct access where sandboxed (unverified per portal version) (new rule).
  2. Portal denial degrades the feature with guidance (aligns with PLAT-732 rules) (new rule).
  3. Portal version capabilities record per distro (new rule).
  4. Portal hangs time out with a typed error (new rule).
- **Data:** Portal records.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-732.
- **Acceptance:**
  - [ ] Portal failures never hang the app.
- **Test plan:** Portal matrix.
- **Sources:** Portal behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-839 Linux notification servers

- **Parent / sub-features:** PLAT-065.
- **What it does:** Notification daemons differing per desktop.
- **Rules and edge cases:**
  1. Notification capabilities (actions, images, persistence) detect per daemon (aligns with PLAT-065) (new rule).
  2. Unsupported features degrade per PLAT-727-class rules (new rule).
  3. Do-not-disturb integration follows the daemon's conventions (aligns with PLAT-182) (new rule).
  4. Daemon quirks record per desktop environment (new rule).
- **Data:** Daemon records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-065, PLAT-182.
- **Acceptance:**
  - [ ] Notifications degrade per daemon capability.
- **Test plan:** Daemon matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-840 Linux secret storage

- **Parent / sub-features:** PLAT-263.
- **What it does:** Secret Service versus keyring differences.
- **Rules and edge cases:**
  1. Secret storage uses Secret Service API where available (aligns with PLAT-263) (new rule).
  2. Missing or locked keyrings fall back per PLAT-263 rules with guidance (new rule).
  3. Headless systems use the file fallback per PLAT-692 CLI rules (new rule).
  4. Keyring unlock prompts never loop (new rule).
- **Data:** Storage backend record.
- **API and events:** None.
- **UI:** Guidance.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** PLAT-263, PLAT-692.
- **Acceptance:**
  - [ ] Secret storage works per distro reality.
- **Test plan:** Keyring matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Guidance localized.

### PLAT-841 Linux suspend and power variance

- **Parent / sub-features:** 43-linux-distros.
- **What it does:** Suspend handling across distros and session managers.
- **Rules and edge cases:**
  1. Suspend integration follows DISC-283 in folder 26 (new rule).
  2. Session manager differences (systemd-logind versus others) record per distro (new rule).
  3. Lid and idle behaviors respect the desktop's settings (new rule).
  4. Resume revalidation follows DISC-112 in folder 26 (new rule).
- **Data:** Session records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/src-tauri` Linux layer (`unknown`).
- **Dependencies:** DISC-112, DISC-283.
- **Acceptance:**
  - [ ] Suspend never loses acknowledged data.
- **Test plan:** Suspend matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
