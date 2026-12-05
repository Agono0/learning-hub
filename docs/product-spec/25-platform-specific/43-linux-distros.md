# 25. Platform-specific: Linux distribution deep dive

**Status:** reachable - `packages/core/src/discovery/desktop-errors.ts` exists and the import graph reaches it; `packages/core/tests/discovery-apple-desktop-errors.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per Linux family concern. Base Linux rules are files 04 and 43 covers distributions; display servers follow in PLAT-473.

### PLAT-470 Reference distributions and support tiers

- **Parent / sub-features:** PLAT-060, PLAT-193.
- **What it does:** Which distributions get tested support.
- **Rules and edge cases:**
  1. Tier 1 proposal: current Ubuntu LTS and Fedora Workstation; these run the release matrix (proposal).
  2. Tier 2: other mainstream distributions (Arch, Debian stable, openSUSE) get best-effort support with the warn-and-run rule (PLAT-193 rule 3).
  3. Tier is decided by glibc version availability and package manager, not by brand detection (new rule).
  4. Failure case: an unmet system dependency (webkit2gtk and friends) produces a named install hint per package manager, never a bare launch failure (new rule).
- **Data:** Dependency check at startup.
- **API and events:** None.
- **UI:** Dependency hint card.
- **Repo placement:** Install and startup checks (`unknown`: confirm location).
- **Dependencies:** PLAT-193.
- **Test plan:** Tier-1 matrix per release; one Tier-2 smoke per release.
- **Acceptance:**
  - [ ] Missing dependencies name the package to install.
- **Sources:** Tauri Linux dependency conventions; tier list is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hint card localized.

### PLAT-471 mDNS responder per distribution

- **Parent / sub-features:** PLAT-153, DISC-070.
- **What it does:** Discovery behavior per distribution's mDNS stack.
- **Rules and edge cases:**
  1. The app uses the system Avahi where present (DISC-070); distributions without Avahi by default get the setup card (PLAT-153 rule 2) with the package name per distribution family (new rule).
  2. Where Avahi is installed but not running, the card distinguishes "installed, start it" from "not installed" (new rule).
  3. systemd and non-systemd distributions both work: service hints name both systemctl and the generic path (new rule).
  4. Failure case: no usable responder after guidance falls back to manual pairing codes and manual connect (DISC-040, DISC-076) without further prompts for proposal 7 days (new rule).
- **Data:** Responder state detection.
- **API and events:** None.
- **UI:** Setup card variants.
- **Repo placement:** `packages/core/src/discovery/desktop-errors.ts` (`new`).
- **Dependencies:** PLAT-153, DISC-040, DISC-070, DISC-076.
- **Test plan:** Per-distribution walkthroughs: with Avahi, installed-stopped, absent.
- **Acceptance:**
  - [ ] All three Avahi states get correct guidance.
- **Sources:** Avahi conventions per distribution (unverified per version).
- **Baseline:** [ ] New.
- **Arabic and RTL:** Cards localized.

### PLAT-472 Package format behavior: AppImage versus deb

- **Parent / sub-features:** PLAT-234, PLAT-470.
- **What it does:** Per-format behavior differences users can hit.
- **Rules and edge cases:**
  1. AppImage: portable, no install, updates through the app updater (PLAT-120); desktop integration (menu entry, icon) is opt-in on first run (new rule).
  2. deb: installs through the package manager, updates through the repository if one is configured, else through the app updater (per-format behavior unverified until implemented; aligns with PLAT-234 rule 3).
  3. Both formats share data roots (PLAT-164); switching formats never loses data (new rule).
  4. Failure case: an AppImage on a filesystem mounted noexec gets a named explanation and the deb suggestion (new rule).
- **Data:** Format detection at runtime.
- **API and events:** None.
- **UI:** First-run integration offer, format error copy.
- **Repo placement:** Build and startup code (`unknown`).
- **Dependencies:** PLAT-120, PLAT-164, PLAT-234.
- **Test plan:** Format walkthroughs including noexec mounts.
- **Acceptance:**
  - [ ] Format switch preserves data.
- **Sources:** AppImage and deb conventions; updater behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-473 Wayland versus X11

- **Parent / sub-features:** PLAT-060.
- **What it does:** Display-server differences: shortcuts, tray, screen behavior.
- **Rules and edge cases:**
  1. Global hotkeys (PLAT-170 rule 2) work on X11; on Wayland they require portal support and degrade to in-app-only when unavailable, with the setting saying so (new rule).
  2. Tray behavior follows the desktop environment's protocol availability (PLAT-242 rule 4); Wayland sessions without a tray protocol hide the background-running option (new rule).
  3. Screen sharing prompts and capture permissions come from the portal; the app never requests more than the portal flow shows (aligns with PLAT-222).
  4. Failure case: a feature silently unavailable under Wayland is detected and the UI says so, never a dead button (new rule).
- **Data:** Session type detection (wayland or x11).
- **API and events:** None.
- **UI:** Setting states with reasons.
- **Repo placement:** `apps/native/src-tauri` (existing, extend).
- **Dependencies:** PLAT-170, PLAT-222, PLAT-242.
- **Test plan:** Wayland and X11 walkthroughs on Tier-1 distributions.
- **Acceptance:**
  - [ ] Wayland limitations surface with reasons, never dead controls.
- **Sources:** Wayland portal conventions; per-compositor behavior unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Reason copy localized.
