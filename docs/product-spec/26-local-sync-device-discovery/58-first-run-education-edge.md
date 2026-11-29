# 26. Local sync: first-run education edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per education failure mode. Education basics live in 18-first-run-education; these entries cover skipped, repeated, localized and accessible education.

### DISC-164 Skipped education consequences

- **Parent / sub-features:** 18-first-run-education.
- **What it does:** Users who skip the local-sync explainer.
- **Rules and edge cases:**
  1. Skipping never blocks the feature; education is skippable by design (aligns with 18-first-run-education) (new rule).
  2. Skipped users see contextual hints at the moments education would have covered (new rule).
  3. Hints are dismissible per-topic and stay dismissed (new rule).
  4. A full replay lives in settings (new rule).
- **Data:** Hint dismissal state.
- **API and events:** None.
- **UI:** Contextual hints, replay action.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** 18-first-run-education entries.
- **Acceptance:**
  - [ ] Skippers still learn each concept in context.
- **Test plan:** Skip path UX walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hints localized.

### DISC-165 Repeated education suppression

- **Parent / sub-features:** DISC-164.
- **What it does:** Never showing the same explainer twice.
- **Rules and edge cases:**
  1. Each education screen shows at most once per install (new rule).
  2. Reinstall resets education per LSYN-137 rules (new rule).
  3. Sync of dismissal state across devices follows LSYN-136 marking; education is per device by default (new rule).
  4. Major feature changes may re-show one targeted screen, recorded in release notes (new rule).
- **Data:** Shown-state records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-164, LSYN-136, LSYN-137.
- **Acceptance:**
  - [ ] No screen ever nags.
- **Test plan:** Repeat-launch verification.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-166 Education per platform conventions

- **Parent / sub-features:** DISC-164.
- **What it does:** Education matching each platform's idioms.
- **Rules and edge cases:**
  1. Permission education follows each platform's timing conventions: iOS pre-prompts, Android rationale flows, Windows inline (aligns with 09-permission-matrix in folder 25) (new rule).
  2. Copy references the actual OS wording for settings locations (verified per OS version, unverified for future versions) (new rule).
  3. Screenshots in education match the platform being used (new rule).
  4. Education never teaches OS concepts wrong to simplify (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Education screens.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-164.
- **Acceptance:**
  - [ ] Per-platform review signs off wording.
- **Test plan:** Platform copy review.
- **Sources:** OS wording unverified for future versions.
- **Baseline:** [ ] New.
- **Arabic and RTL:** All copy localized.

### DISC-167 Education accessibility

- **Parent / sub-features:** DISC-164, PLAT-484.
- **What it does:** Education that everyone can use.
- **Rules and edge cases:**
  1. Education screens pass the same accessibility bar as the rest of the app (PLAT-484 through PLAT-495) (new rule).
  2. Illustrations carry text equivalents; no meaning is visual-only (new rule).
  3. Motion in education honors reduced motion (PLAT-490) (new rule).
  4. Reading level targets plain language; education copy is reviewed for it (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Education screens.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-164, PLAT-484, PLAT-490.
- **Acceptance:**
  - [ ] Education passes the accessibility audit.
- **Test plan:** Screen-reader run of all screens.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic copy reviewed natively.

### LSYN-163 Education after OS upgrade permission loss

- **Parent / sub-features:** PLAT-498, DISC-166.
- **What it does:** Re-teaching after an OS upgrade resets permissions.
- **Rules and edge cases:**
  1. Post-upgrade permission loss reuses the first-run education screens, not a new flow (aligns with PLAT-497) (new rule).
  2. The re-shown screen explains this is a re-grant, not a new request (new rule).
  3. Re-grant education shows once per permission, not once per launch (new rule).
  4. Refused re-grants leave a settings path, never repeated prompts (new rule).
- **Data:** Re-grant shown state.
- **API and events:** None.
- **UI:** Re-grant education screen.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-166, PLAT-497, PLAT-498.
- **Acceptance:**
  - [ ] Re-grants explain without nagging.
- **Test plan:** Post-upgrade permission reset simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Re-grant copy localized.

### LSYN-164 Education metrics honesty

- **Parent / sub-features:** LSYN-133.
- **What it does:** Measuring education effectiveness.
- **Rules and edge cases:**
  1. Metrics record screens shown, skipped and completed, nothing about content engagement (new rule).
  2. Metrics never drive dark patterns; no re-engagement loops from education data (new rule).
  3. Opt-out (LSYN-144) silences education metrics too (new rule).
  4. Metrics aggregate weekly (new rule).
- **Data:** Aggregated metrics.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** LSYN-133, LSYN-144.
- **Acceptance:**
  - [ ] Education metrics stay minimal.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-165 Education for existing users at launch

- **Parent / sub-features:** DISC-164.
- **What it does:** Users who had the app before local sync shipped.
- **Rules and edge cases:**
  1. Existing users get a one-time what-is-new screen for local sync, not the full first-run flow (new rule).
  2. The screen offers enable, learn more, and not-now (new rule).
  3. Not-now leaves a settings entry point, no re-prompt (new rule).
  4. The what-is-new screen version-stamps so it never reshown for the same feature (new rule).
- **Data:** Shown version stamp.
- **API and events:** None.
- **UI:** What-is-new screen.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-164, DISC-165.
- **Acceptance:**
  - [ ] Existing users get one calm intro.
- **Test plan:** Upgrade-from-old-version UX run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Screen localized.

### LSYN-166 Education content versioning

- **Parent / sub-features:** DISC-165.
- **What it does:** Keeping education in step with the product.
- **Rules and edge cases:**
  1. Education copy and screenshots version with releases; stale screenshots are release-blocking (new rule).
  2. A content checklist ties each education claim to its spec entries (new rule).
  3. Localization of updated education ships with the release, not after (new rule).
  4. Removed features remove their education screens in the same release (new rule).
- **Data:** Content version records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Shared education layer (`unknown`).
- **Dependencies:** DISC-165.
- **Acceptance:**
  - [ ] Education never describes a removed feature.
- **Test plan:** Release checklist audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Localization gate includes Arabic.
