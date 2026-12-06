# 13.68 App icon and badge settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BDG-001, BDG-002, BDG-003, BDG-004, BDG-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BDG-001 Badge count choice

- **Parent / sub-features:** NTF-001.
- **What it does:** the app icon badge shows due count, unseen notifications, or nothing, per learner choice.
- **Rules and edge cases:**
  1. Due count uses the same computation as the widget (WID-001) so numbers always agree.
  2. Unseen-notifications count clears on opening the notification list, not on app open.
  3. The badge never shows a marketing nudge count; only real data.
  4. Where the OS controls badges, the settings row shows the OS state with a link.
  5. The choice syncs per account.
- **Data:** Badge enum in settings store.
- **API and events:** Platform bridge.
- **UI:** Badge picker.
- **Repo placement:** Settings; notifications.
- **Dependencies:** NTF-001, WID-001.
- **Acceptance:**
  - [ ] Badge equals widget number (unit test).
  - [ ] OS-denied state shown (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits follow the digit-shape setting where the OS allows.

### BDG-002 Alternate app icons

- **Parent / sub-features:** BDG-001.
- **What it does:** where the platform supports alternate icons, the app ships a small set (default, dark, minimal, Arabic-calligraphy variant) with previews.
- **Rules and edge cases:**
  1. Previews render at real sizes, not upscaled.
  2. The icon choice is per device; the screen says so.
  3. The Arabic variant renders its calligraphy correctly at the smallest size; a failing render drops the variant rather than shipping a blurry one.
  4. No seasonal or promotional icons exist.
  5. The choice never affects notification icons, which follow the OS.
- **Data:** Icon choice on device.
- **API and events:** Platform bridge.
- **UI:** Icon picker.
- **Repo placement:** Settings; appearance.
- **Dependencies:** BDG-001, THM-001.
- **Acceptance:**
  - [ ] Picker changes the icon (manual check).
  - [ ] Smallest-size render verified (manual check).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The Arabic variant is the point of this entry.

### BDG-003 Status bar and in-app badges

- **Parent / sub-features:** BDG-001.
- **What it does:** in-app badge dots (new content, sync attention) follow one rule: they mark items needing action, never engagement bait.
- **Rules and edge cases:**
  1. Every in-app badge links to a list of what it marks; tapping the badge opens that list.
  2. Badges clear only when the underlying items resolve, not on view.
  3. Sync-attention badges show the OFF-003 state detail.
  4. A single toggle disables all in-app badges; the setting syncs.
  5. Badge counts follow locale number formatting (FMT block).
- **Data:** Badge states computed from data.
- **API and events:** Local.
- **UI:** Badge dots; toggle.
- **Repo placement:** Global; settings.
- **Dependencies:** FMT-001, OFF-003, BDG-001.
- **Acceptance:**
  - [ ] Badge items list matches data (unit test).
  - [ ] Badges persist until resolved (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counts localize.

### BDG-004 Notification dot on app icon versus badge

- **Parent / sub-features:** BDG-001.
- **What it does:** on platforms that show dots instead of numbers, the dot follows the badge choice's unseen-notifications semantics.
- **Rules and edge cases:**
  1. The dot appears only for unseen actionable notifications, matching NCH-001 channels the learner enabled.
  2. Muted channels (NCH-005) never light the dot.
  3. The settings screen explains dot-versus-number behavior per platform, marked `proposal` where platform behavior varies.
  4. No setting creates a persistent dot; disabling badges removes it.
  5. Behavior notes live in help (HLP block) too.
- **Data:** As BDG-001.
- **API and events:** Platform bridge.
- **UI:** Explanation rows.
- **Repo placement:** Settings; notifications.
- **Dependencies:** BDG-001, HLP-001, NCH-001, NCH-005.
- **Acceptance:**
  - [ ] Muted channels light nothing (manual check).
  - [ ] Explanation matches platform (manual check).
- **Test plan:** Manual.
- **Sources:** Research (gap6b); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### BDG-005 First-run badge education

- **Parent / sub-features:** BDG-001.
- **What it does:** the first badge that ever appears triggers a one-time explanation of what it marks and how to change it.
- **Rules and edge cases:**
  1. The explanation is a small card near the badge, not a blocking dialog.
  2. Dismissing it never disables the badge; it links settings instead.
  3. The card shows once per device and never returns.
  4. The copy exists in both locales from day one.
  5. The card respects reduced motion (ARE-323 pattern) with no animation.
- **Data:** Shown flag on device.
- **API and events:** Local.
- **UI:** Education card.
- **Repo placement:** Global; first run.
- **Dependencies:** BDG-001, FRO-001.
- **Acceptance:**
  - [ ] Card shows once (UI test).
  - [ ] Dismissal keeps badge behavior (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship together.
