# 25. Platform-specific: widgets and quick actions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per home-screen surface.

### PLAT-210 Android home screen widget

- **Parent / sub-features:** PLAT-001.
- **What it does:** The Android widget showing due items.
- **Rules and edge cases:**
  1. The widget shows due and overdue reminders, read-only, with a tap opening the item in the app (scope for v1; no interactive checkboxes in v1).
  2. Refresh happens on app sync and on a system-scheduled interval no more frequent than the platform's widget update budget (platform API; exact budget unverified).
  3. The widget works signed out by showing a sign-in prompt state, never stale personal data (new rule).
  4. Widget sizes supported: the two smallest standard sizes; layout adapts, content truncates with ellipses (proposal).
- **Data:** Read model from the reminder store.
- **API and events:** None.
- **UI:** Widget layouts.
- **Repo placement:** `apps/android` (`unknown`: confirm module path).
- **Dependencies:** PLAT-003 for background update limits.
- **Acceptance:**
  - [ ] Signed-out widget shows no personal data.
  - [ ] Truncation is clean at both sizes.
- **Test plan:** Widget walkthroughs.
- **Sources:** Android widget conventions; budget unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Widget mirrors in RTL; truncation respects Arabic shaping.

### PLAT-211 iOS home screen widget

- **Parent / sub-features:** PLAT-020.
- **What it does:** The iOS widget showing due items.
- **Rules and edge cases:**
  1. Content and behavior mirror PLAT-210: read-only due list, tap to open, sign-in state when signed out (new rule).
  2. Timeline refresh stays within the platform's widget budget; stale content shows its age when older than proposal 1 hour (new rule).
  3. Lock screen widgets are out of scope for v1 (scope rule).
  4. The widget never shows content the user has hidden in the app (respects in-app visibility rules; new).
- **Data:** Shared app-group read model.
- **API and events:** None.
- **UI:** Widget layouts.
- **Repo placement:** `apps/ios` (`unknown`: confirm module path).
- **Dependencies:** PLAT-021.
- **Acceptance:**
  - [ ] Stale content shows its age.
  - [ ] Hidden content never appears.
- **Test plan:** Widget walkthroughs.
- **Sources:** iOS widget conventions; budget unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Mirrors and truncates correctly in Arabic.

### PLAT-212 Home screen quick actions

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Long-press shortcuts on the app icon.
- **Rules and edge cases:**
  1. Actions: new item, search, due today; the same three on Android and iOS (proposal).
  2. Actions open the app directly into the flow, skipping the home screen (new rule).
  3. Quick actions never expose content: labels are static, no dynamic counts or titles (new rule).
  4. Signed out, every action opens sign-in first and continues after (aligns with PLAT-200 rule 2).
- **Data:** None.
- **API and events:** None.
- **UI:** Quick action menu.
- **Repo placement:** `apps/android`, `apps/ios` (`unknown`: confirm module paths).
- **Dependencies:** PLAT-200.
- **Acceptance:**
  - [ ] Actions deep-link into their flow.
  - [ ] No dynamic content in labels.
- **Test plan:** Walkthroughs on both platforms.
- **Sources:** Platform quick-action conventions; set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Labels localized.

### PLAT-213 Haptics and sound

- **Parent / sub-features:** PLAT-001, PLAT-020.
- **What it does:** Where the app uses haptic feedback and sounds.
- **Rules and edge cases:**
  1. Haptics only for: successful pairing, sync completion, destructive confirmations; never for navigation or scrolling (proposal set).
  2. Every haptic has a single light intensity; no custom patterns in v1 (new rule).
  3. All app sounds respect the device mute switch and silent mode; no sound plays when the device is muted (new rule).
  4. A settings toggle disables all app haptics (new setting; default on, boolean, fallback on invalid value).
- **Data:** `user_settings.haptics_enabled` (`new`).
- **API and events:** None.
- **UI:** Settings toggle.
- **Repo placement:** Platform UI layers (`unknown`: confirm).
- **Dependencies:** LSYN-021 settings storage pattern.
- **Acceptance:**
  - [ ] Muted devices stay silent.
  - [ ] The toggle disables all haptics.
- **Test plan:** Haptics walkthrough.
- **Sources:** Platform haptics conventions; set is our proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
