# 25. Platform-specific: developer options

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per developer-facing surface.

### PLAT-410 Developer mode surfaces per platform

- **Parent / sub-features:** PLAT-040, PLAT-001, PLAT-080.
- **What it does:** How developers reach debug surfaces on each platform.
- **Rules and edge cases:**
  1. Debug surfaces exist only in debug builds or behind a hidden gesture in release (proposal: 7 taps on the version number, platform convention); the gate is documented here once (new rule).
  2. Release-build debug access enables UI inspection only; it never enables the DISC-074 panel or LSYN-046 harness, which are debug-build-only (new rule).
  3. The gate state resets on sign-out (new rule).
  4. The gate gesture is not documented in user-facing help; this entry is its only documentation, so support can find it (new rule).
- **Data:** Gate flag in memory.
- **API and events:** None.
- **UI:** Hidden gate, debug menu.
- **Repo placement:** Platform settings screens (`unknown`: confirm locations).
- **Dependencies:** DISC-074, LSYN-046.
- **Acceptance:**
  - [ ] Release gate never exposes sync internals.
- **Test plan:** Gate walkthrough per platform.
- **Sources:** Our design; gesture proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Debug UI stays English.

### PLAT-411 Verbose logging toggle

- **Parent / sub-features:** PLAT-410, LSYN-039.
- **What it does:** Raising log detail for support.
- **Rules and edge cases:**
  1. A per-device verbose-logging toggle raises log detail for proposal 30 minutes, then auto-disables (new rule).
  2. Verbose mode keeps every redaction rule (DISC-016); it adds event detail, never content (new rule).
  3. The active state shows a persistent indicator so users never run verbose unknowingly (new rule).
  4. Verbose logs join the diagnostics export (LSYN-040) only while active; old verbose lines age out with the ring buffer (new rule).
- **Data:** Toggle state and expiry in memory.
- **API and events:** None.
- **UI:** Toggle and indicator.
- **Repo placement:** Platform logging layers (`unknown`).
- **Dependencies:** DISC-016, LSYN-039, LSYN-040.
- **Acceptance:**
  - [ ] Verbose mode never logs content.
  - [ ] It auto-disables on time.
- **Test plan:** Redaction audit in verbose mode.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator localized.

### PLAT-412 Beta feedback channel

- **Parent / sub-features:** PLAT-343, PLAT-300.
- **What it does:** How beta users report problems.
- **Rules and edge cases:**
  1. Beta builds add a feedback action that composes a report with the diagnostics export (LSYN-040) attached only after preview (aligns with LSYN-040 rule 2) (new rule).
  2. The report goes to the project's chosen channel (issue tracker or email; configured per release, never hard-coded per build) (new rule).
  3. Stable builds do not show the beta feedback action; they show the normal support path (new rule).
  4. The feedback action is never a shake gesture alone; it lives in settings too (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Feedback action.
- **Repo placement:** Platform settings (`unknown`).
- **Dependencies:** LSYN-040, PLAT-343.
- **Acceptance:**
  - [ ] Attachments go through the preview step.
- **Test plan:** Feedback walkthrough on beta and stable.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Feedback UI localized.
