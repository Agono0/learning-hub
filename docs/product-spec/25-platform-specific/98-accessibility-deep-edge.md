# 25. Platform: accessibility second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per accessibility failure mode beyond the first round. Basics live in 17-accessibility (PLAT-487, PLAT-489, PLAT-493, PLAT-495, PLAT-171, PLAT-383); these entries cover dynamic content announcements, focus management under async updates, reduced motion and platform screen-reader quirks.

### PLAT-914 Dynamic content announcements

- **Parent / sub-features:** PLAT-489.
- **What it does:** Async updates reaching screen readers.
- **Rules and edge cases:**
  1. Content changes that matter announce via live regions per PLAT-489 (new rule).
  2. Decorative or duplicate changes never announce (new rule).
  3. Announcement storms rate-limit per PLAT-493-class focus rules (proposal: one per 2s) (new rule).
  4. Announcement priority (polite versus assertive) follows content urgency, never marketing (aligns with PLAT-103) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Live regions.
- **Repo placement:** `apps/web/` a11y layer (`unknown`).
- **Dependencies:** PLAT-489, PLAT-493, PLAT-103.
- **Acceptance:**
  - [ ] Every meaningful change announces once.
- **Test plan:** Screen-reader matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Announcements localized.

### PLAT-915 Focus management under async updates

- **Parent / sub-features:** PLAT-171, PLAT-493.
- **What it does:** Focus when the UI re-renders.
- **Rules and edge cases:**
  1. Re-renders preserve focus position per PLAT-171 (new rule).
  2. Removed focused elements move focus to a logical parent, never to body (aligns with PLAT-493) (new rule).
  3. New content never steals focus without user action (new rule).
  4. Modal and dialog focus traps audit per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Focus behavior.
- **Repo placement:** `apps/web/` a11y layer (`unknown`).
- **Dependencies:** PLAT-171, PLAT-493, PLAT-495.
- **Acceptance:**
  - [ ] Focus never disappears or jumps.
- **Test plan:** Focus matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Focus order mirrors RTL.

### PLAT-916 Reduced motion honoring

- **Parent / sub-features:** PLAT-495.
- **What it does:** Animations under reduced-motion settings.
- **Rules and edge cases:**
  1. OS reduced-motion settings disable non-essential animation everywhere (new rule).
  2. Essential state changes use instant or fade transitions, never motion (new rule).
  3. Parallax and auto-playing motion never ship behind the setting (new rule).
  4. Reduced-motion coverage audits per PLAT-495 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Animation.
- **Repo placement:** `apps/web/` and `apps/native/` UI layers (`unknown`).
- **Dependencies:** PLAT-495.
- **Acceptance:**
  - [ ] Reduced motion means reduced motion.
- **Test plan:** Motion audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-917 Narrator and UIA quirks on Windows

- **Parent / sub-features:** PLAT-487.
- **What it does:** Windows screen-reader specifics.
- **Rules and edge cases:**
  1. UIA properties set for every interactive element per PLAT-487 (new rule).
  2. WebView2 content exposes UIA correctly (aligns with PLAT-431 runtime rules) (new rule).
  3. Narrator scan-mode quirks record in the lab matrix per PLAT-777-class rules (new rule).
  4. UIA tree changes announce per PLAT-914 rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Windows UI.
- **Repo placement:** `apps/desktop/` Windows layer (`unknown`).
- **Dependencies:** PLAT-487, PLAT-431, PLAT-777, PLAT-914.
- **Acceptance:**
  - [ ] Narrator reads every control correctly.
- **Test plan:** Narrator matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** UIA localized strings.

### PLAT-918 VoiceOver and TalkBack divergences

- **Parent / sub-features:** PLAT-006.
- **What it does:** Mobile screen readers differing.
- **Rules and edge cases:**
  1. Custom controls expose roles and actions on both platforms per PLAT-006-class rules (new rule).
  2. Gesture conflicts between the app and screen readers resolve in favor of the screen reader (new rule).
  3. Reading order audits per release per PLAT-495 (new rule).
  4. Platform divergences document per device in the lab matrix (aligns with PLAT-917) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Mobile UI.
- **Repo placement:** `apps/native/` a11y layer (`unknown`).
- **Dependencies:** PLAT-006, PLAT-495, PLAT-917.
- **Acceptance:**
  - [ ] Both screen readers navigate every screen.
- **Test plan:** VoiceOver and TalkBack matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Reading order mirrors RTL.

### PLAT-919 External keyboard discovery

- **Parent / sub-features:** PLAT-383.
- **What it does:** Keyboards connecting and disconnecting.
- **Rules and edge cases:**
  1. External keyboard detection switches shortcut hints per PLAT-383 (new rule).
  2. Disconnect mid-session restores touch affordances without losing state (new rule).
  3. Keyboard layout changes remap shortcuts per PLAT-281 locale rules (new rule).
  4. Shortcut conflicts with OS-level keys document per platform (aligns with PLAT-170) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Shortcut hints.
- **Repo placement:** `apps/native/` input layer (`unknown`).
- **Dependencies:** PLAT-383, PLAT-281, PLAT-170.
- **Acceptance:**
  - [ ] Keyboard changes never trap the user.
- **Test plan:** Keyboard matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Hints localized.

### PLAT-920 Accessibility audit scope

- **Parent / sub-features:** PLAT-495.
- **What it does:** What each audit must cover.
- **Rules and edge cases:**
  1. Every release audit covers new screens plus a rotating sample of old ones per PLAT-495 (new rule).
  2. Audit findings file as tracked issues with severity (new rule).
  3. Regression findings block release per the gates in 83-release-testing in folder 26 (aligns with DISC-292-class gates) (new rule).
  4. Audit scope and results publish in release notes per PLAT-850-class revalidation (new rule).
- **Data:** Audit records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `docs/` process (`unknown`).
- **Dependencies:** PLAT-495, PLAT-850, DISC-292.
- **Acceptance:**
  - [ ] No release ships with untested new screens.
- **Test plan:** Audit checklist.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-921 Contrast and theming edge cases

- **Parent / sub-features:** PLAT-495.
- **What it does:** Themes breaking contrast.
- **Rules and edge cases:**
  1. All themes meet contrast ratios (unverified exact WCAG targets) (aligns with PLAT-495) (new rule).
  2. Forced-colors mode on Windows renders correctly per PLAT-487-class rules (new rule).
  3. Custom accent colors validate contrast before applying (new rule).
  4. Contrast failures report per element in the audit per PLAT-920 (new rule).
- **Data:** Theme records.
- **API and events:** None.
- **UI:** Themes.
- **Repo placement:** `apps/web/` theme layer (`unknown`).
- **Dependencies:** PLAT-495, PLAT-487, PLAT-920.
- **Acceptance:**
  - [ ] No theme ships with failing contrast.
- **Test plan:** Contrast matrix.
- **Sources:** WCAG targets unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
