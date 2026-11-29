# 25. Platform specific: notification failure modes

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per notification failure mode. The notification feature spec lives in 13-notifications; these entries cover denials, Focus modes, badges, actions and rate limits per platform.

### PLAT-514 Notification denial per platform

- **Parent / sub-features:** 13-notifications.
- **What it does:** Behavior when notifications are denied.
- **Rules and edge cases:**
  1. Denial never blocks any feature; notifications are advisory only (new rule).
  2. Denial is detected per platform API and reflected in settings state (unverified per platform) (new rule).
  3. Re-prompting follows the platform's one-prompt rules; the app never nags (new rule).
  4. In-app indicators carry all information notifications would (new rule).
- **Data:** Permission state.
- **API and events:** None.
- **UI:** Settings state.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** 13-notifications entries.
- **Acceptance:**
  - [ ] Denial leaves the app fully functional.
- **Test plan:** Deny per platform, walk all flows.
- **Sources:** Permission APIs unverified per version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings strings localized.

### PLAT-515 Focus and Do Not Disturb interaction

- **Parent / sub-features:** PLAT-514.
- **What it does:** Notifications under Focus and DND modes.
- **Rules and edge cases:**
  1. The app never requests Focus or DND bypass; user modes win (new rule).
  2. Time-sensitive classification is used only for genuinely time-sensitive events, per platform policy (unverified enforcement) (new rule).
  3. Sync status never classifies as time-sensitive (new rule).
  4. DND state is never read or displayed; it is none of the app's business (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** PLAT-514.
- **Acceptance:**
  - [ ] No bypass requests ever appear.
- **Test plan:** Policy review plus behavior pass.
- **Sources:** Classification enforcement unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-516 Notification grouping and summaries

- **Parent / sub-features:** PLAT-514.
- **What it does:** Grouping behavior on iOS and Android.
- **Rules and edge cases:**
  1. Notifications group by context (sync, reminders, sharing) with stable group keys (new rule).
  2. Collapsed summaries show counts honestly (new rule).
  3. Group behavior degrades gracefully on platforms without grouping (new rule).
  4. Group keys never include content, so collapsed groups leak nothing (new rule).
- **Data:** Group keys.
- **API and events:** None.
- **UI:** Notification presentation.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** PLAT-514.
- **Acceptance:**
  - [ ] Groups stay stable and leak-free.
- **Test plan:** Notification burst inspection per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Summary strings localized.

### PLAT-517 Badge count accuracy

- **Parent / sub-features:** PLAT-514.
- **What it does:** App icon badge management.
- **Rules and edge cases:**
  1. Badges reflect actionable items only; sync activity never badges (new rule).
  2. Badge counts clear when the underlying items are handled in-app (new rule).
  3. Platforms without badges degrade silently (new rule).
  4. A mismatch between badge and in-app counts is a bug; tests compare them (new rule).
- **Data:** Badge count.
- **API and events:** None.
- **UI:** Icon badge.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** PLAT-514.
- **Acceptance:**
  - [ ] Badge and in-app counts always agree.
- **Test plan:** Badge reconciliation test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Numerals per locale rules.

### PLAT-518 Notification actions and deep links

- **Parent / sub-features:** PLAT-514, 15-deep-links.
- **What it does:** Tapping notifications and their action buttons.
- **Rules and edge cases:**
  1. Every notification tap lands on the relevant in-app surface via the deep-link rules (15-deep-links) (new rule).
  2. Action buttons (reply, complete) work from the notification where the platform supports them (new rule).
  3. A tapped notification whose target no longer exists lands on a graceful fallback view, never an error (new rule).
  4. Notification taps on a locked app route through unlock first (aligns with 17-app-lock-and-protection) (new rule).
- **Data:** None.
- **API and events:** Deep link events.
- **UI:** Notification actions.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** PLAT-514, 15-deep-links entries.
- **Acceptance:**
  - [ ] Every tap lands somewhere sensible.
- **Test plan:** Stale-target tap test.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Action strings localized.

### PLAT-519 Notification rate limits and fatigue

- **Parent / sub-features:** PLAT-514.
- **What it does:** Keeping notification volume humane.
- **Rules and edge cases:**
  1. Sync notifications throttle to at most one per hour (proposal); everything else batches (new rule).
  2. Reminder notifications follow user schedule settings; no global cap overrides them (new rule).
  3. Notification settings expose per-category toggles (new rule).
  4. Volume is reviewed in release testing against the fatigue budget (proposal: under 3 per day typical) (new rule).
- **Data:** Throttle state.
- **API and events:** None.
- **UI:** Settings toggles.
- **Repo placement:** Shared notification layer (`unknown`).
- **Dependencies:** PLAT-514.
- **Acceptance:**
  - [ ] Throttles hold under sync storms.
- **Test plan:** Notification storm simulation.
- **Sources:** Budgets are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings strings localized.

### PLAT-520 Notification content privacy

- **Parent / sub-features:** PLAT-514.
- **What it does:** What notifications may reveal.
- **Rules and edge cases:**
  1. Lock-screen notification content follows the user's privacy setting: full, sender-only, or hidden (new rule).
  2. Hidden mode shows a generic count, never content (new rule).
  3. Sync notifications never include item content regardless of mode (new rule).
  4. Screenshots and screen-sharing protections follow 22-security-hardening where supported (new rule).
- **Data:** Privacy setting.
- **API and events:** None.
- **UI:** Settings toggle.
- **Repo placement:** Platform notification layers (`unknown`).
- **Dependencies:** PLAT-514, 22-security-hardening entries.
- **Cross-references:** Overlapping but distinct: PLAT-911 is canonical for the general case; this entry records its own edge-file angle.
- **Acceptance:**
  - [ ] Hidden mode leaks nothing.
- **Test plan:** Lock-screen inspection per mode.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Generic strings localized.

### PLAT-521 Notification localization and RTL

- **Parent / sub-features:** PLAT-514.
- **What it does:** Notification text in every supported language.
- **Rules and edge cases:**
  1. All notification strings localize through the same keys as in-app text (new rule).
  2. RTL languages render notification content correctly, including mixed-direction strings (new rule).
  3. Truncation in system notification UIs keeps meaning; critical words never tail-truncate (proposal: front-load key info) (new rule).
  4. Notification strings ship with the same localization review as UI strings (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Notification presentation.
- **Repo placement:** Shared localization (`unknown`).
- **Dependencies:** PLAT-514.
- **Acceptance:**
  - [ ] RTL and long-string locales render acceptably.
- **Test plan:** Locale sweep of notification copy.
- **Sources:** Front-loading is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Arabic notifications reviewed natively.
