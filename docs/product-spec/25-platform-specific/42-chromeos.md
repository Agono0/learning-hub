# 25. Platform-specific: ChromeOS

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per ChromeOS behavior. ChromeOS can run the Android app and the web app; these entries decide which is primary and how the differences behave.

### PLAT-460 ChromeOS form-factor strategy

- **Parent / sub-features:** PLAT-001, PLAT-080.
- **What it does:** Which build serves ChromeOS and how it presents.
- **Rules and edge cases:**
  1. The Android app is the primary ChromeOS build (proposal); the web app remains fully supported as fallback (proposal).
  2. The Android app declares large-screen support and resizability; it never requests phone-only presentation (aligns with PLAT-370) (new rule).
  3. Keyboard, trackpad and windowing follow the desktop rules (PLAT-170, PLAT-372) plus Android large-screen conventions (new rule).
  4. Failure case: a feature that assumes touch shows its keyboard or pointer equivalent; touch is never the only path (aligns with PLAT-170 rule 4).
- **Data:** None.
- **API and events:** None.
- **UI:** Large-screen layouts.
- **Repo placement:** `apps/android` (`unknown`: confirm module path).
- **Dependencies:** PLAT-001, PLAT-370, PLAT-372.
- **Test plan:** Chromebook walkthrough: windowed, maximized, tablet mode.
- **Acceptance:**
  - [ ] Every flow works with keyboard and trackpad only.
- **Sources:** ChromeOS app conventions; strategy is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All layouts mirror.

### PLAT-461 ChromeOS networking and discovery

- **Parent / sub-features:** PLAT-460, DISC-022.
- **What it does:** How local discovery behaves inside the Android container on ChromeOS.
- **Rules and edge cases:**
  1. The Android runtime on ChromeOS uses virtualized networking; mDNS visibility through it is verified at implementation time and the result recorded here (unverified until tested) (new rule).
  2. If container networking blocks mDNS, ChromeOS falls back to manual pairing codes and manual connect (DISC-040, DISC-076) with the container explanation in the Nearby sheet (new rule).
  3. The web app on ChromeOS follows browser rules (PLAT-080, file 44 of this folder), never Android rules (new rule).
  4. ChromeOS detection uses feature and container probing, never device model strings (aligns with PLAT-194 rule 2) (new rule).
- **Data:** Detection of ChromeOS at runtime.
- **API and events:** None.
- **UI:** Nearby sheet explanation.
- **Repo placement:** `apps/android` (`unknown`).
- **Dependencies:** DISC-022, DISC-040, DISC-076, PLAT-080.
- **Test plan:** Chromebook discovery walkthrough; fallback check.
- **Acceptance:**
  - [ ] Discovery either works or falls back with explanation.
- **Sources:** ChromeOS networking conventions; mDNS behavior unverified until tested.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Explanation localized.

### PLAT-462 ChromeOS windowing and lifecycle

- **Parent / sub-features:** PLAT-460.
- **What it does:** Window lifecycle rules specific to ChromeOS.
- **Rules and edge cases:**
  1. Freeform windows resize through the PLAT-372 breakpoints; state persists per device (aligns with PLAT-240) (new rule).
  2. Tablet mode (convertibles) switches to touch-first layouts without restart (aligns with PLAT-370) (new rule).
  3. Background behavior follows Android rules (PLAT-003) as the container implements them; ChromeOS-specific power behaviors are verified and recorded here (unverified) (new rule).
  4. Failure case: an app kill by the container follows the crash and restore rules (PLAT-301, PLAT-302) (new rule).
- **Data:** Window state per device.
- **API and events:** None.
- **UI:** None new.
- **Repo placement:** `apps/android` (`unknown`).
- **Dependencies:** PLAT-240, PLAT-301, PLAT-370, PLAT-372.
- **Test plan:** Convertible walkthrough in both modes.
- **Acceptance:**
  - [ ] Mode switches need no restart.
- **Sources:** ChromeOS conventions; specifics unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
