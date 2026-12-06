# 13.107 Hardware capability display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HDW-001, HDW-002, HDW-003, HDW-004, HDW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HDW-001 Capability detection screen

- **Parent / sub-features:** DEV-005.
- **What it does:** a settings screen lists detected capabilities (speech, haptics, audio output routes, camera) with available/unavailable state.
- **Rules and edge cases:**
  1. Each capability names what features use it, linked to their settings.
  2. Unavailable states explain the cause class (hardware, OS permission, platform gap) where knowable.
  3. The screen re-detects on open; no stale cached states show.
  4. Speech availability uses the verified isSpeechAvailable per language.
  5. The list marks platform-specific rows (DEV-005 matrix).
- **Data:** Detection results, computed on open.
- **API and events:** OS capability APIs; speech module.
- **UI:** Capability screen.
- **Repo placement:** Settings; advanced; about-adjacent.
- **Dependencies:** ACC-002, DEV-005, MED-001, PLY-002.
- **Acceptance:**
  - [ ] Re-detect on open (UI test).
  - [ ] Cause classes shown (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (speech verified); OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HDW-002 Feature degradation map

- **Parent / sub-features:** HDW-001.
- **What it does:** each capability row expands to show which features degrade and how when the capability is missing.
- **Rules and edge cases:**
  1. The map is data-driven from the capability registry; drift fails CI.
  2. Degraded features name their fallback (for example recorded audio instead of speech).
  3. The map links the relevant settings where a fallback is configurable.
  4. The copy states degradation is by design, not a bug, with a support link.
  5. The map renders in both locales.
- **Data:** Degradation map data.
- **API and events:** Capability registry.
- **UI:** Degradation expansions.
- **Repo placement:** Settings; advanced.
- **Dependencies:** HDW-001, PLY-002, PLY-005.
- **Acceptance:**
  - [ ] Map matches registry (CI test).
  - [ ] Fallbacks named (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### HDW-003 Permission rationale strings

- **Parent / sub-features:** HDW-001.
- **What it does:** every OS permission request shows a rationale first: what the app will do, in plain words, in the learner's locale.
- **Rules and edge cases:**
  1. Rationales list per permission (microphone, notifications, files, camera) with their actual uses.
  2. Denial paths land on screens that say what stopped working and how to re-enable.
  3. No permission asks at install; every ask is in-context, stated in the docs.
  4. Rationale strings version with the features that use them, checked in review.
  5. The strings render before the OS dialog, never after.
- **Data:** Rationale string set.
- **API and events:** OS permission APIs.
- **UI:** Rationale screens.
- **Repo placement:** Global.
- **Dependencies:** ACC-002, HDW-001, I18N-001.
- **Acceptance:**
  - [ ] Rationale precedes dialog (UI test per platform).
  - [ ] Denial screens accurate (UI test).
- **Test plan:** UI.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### HDW-004 Low-end device profile

- **Parent / sub-features:** HDW-001.
- **What it does:** detected low-memory or low-storage devices get a profile screen recommending settings (DSH-001, TTL-005, BRW-004) with one-tap apply.
- **Rules and edge cases:**
  1. The profile lists each recommendation with its effect in numbers where known.
  2. Applying is all-or-nothing per recommendation; a revert action exists.
  3. Detection thresholds document in the entry and mark as `proposal` until tuned.
  4. The screen shows once per device after detection, then lives in settings.
  5. No recommendation changes learning content, only performance settings, stated.
- **Data:** Profile state on device.
- **API and events:** OS capability APIs.
- **UI:** Profile screen.
- **Repo placement:** Settings; advanced.
- **Dependencies:** BRW-004, DSH-001, HDW-001, TTL-005.
- **Acceptance:**
  - [ ] Apply and revert work (UI test).
  - [ ] Thresholds documented (copy check).
- **Test plan:** UI.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HDW-005 External display and casting behavior

- **Parent / sub-features:** HDW-001.
- **What it does:** when an external display connects, the app keeps learner content on the device by default; classroom display modes (ARE-492) opt into external output.
- **Rules and edge cases:**
  1. The default prevents accidental projection of private study content, stated in settings.
  2. Classroom modes switch the external surface explicitly.
  3. The setting lists the current display route and its resolution where the OS reports it.
  4. Platform support varies; the DEV-005 matrix marks gaps.
  5. Disconnecting mid-presentation falls back gracefully with a notice.
- **Data:** Display route state.
- **API and events:** OS display APIs.
- **UI:** Display settings row.
- **Repo placement:** Settings; advanced; classroom.
- **Dependencies:** ARE-492, DEV-005, HDW-001.
- **Acceptance:**
  - [ ] Default keeps content local (UI test where supported).
  - [ ] Fallback notice (integration test where supported).
- **Test plan:** UI; integration.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
