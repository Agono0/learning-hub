# 13.210 Notification preview content display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HZM-001, HZM-002, HZM-003, HZM-004, HZM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the HZM block: how much content notifications show on the lock screen and banners (full, sender only, or hidden), per category overrides and sensitive-content rules. Delivery rules live in the NTF block; this file covers preview content. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HZM-001 Preview level choices

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Previews.
- **What it does:** the learner chooses how much notification text shows: full content, title only, or nothing until unlocked.
- **Rules and edge cases:**
  1. Choices: full, title only, hidden until unlocked; default full where the platform allows, documented.
  2. The choice applies to all app notifications unless a category override exists (HZM-002).
  3. The setting mirrors the platform's own preview setting where the platform governs it; the docs explain the interaction per platform.
  4. Changes apply to future notifications only, tested.
  5. The choice persists per device and never syncs, documented.
- **Data:** Per-device preview level.
- **API and events:** Platform notification APIs.
- **UI:** Preview picker.
- **Repo placement:** Settings -> Notifications.
- **Dependencies:** NTF-001, STG-001.
- **Acceptance:**
  - [ ] Choice behavior (manual device pass).
  - [ ] No sync (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Platform notification knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize.

### HZM-002 Per-category preview overrides

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Previews.
- **What it does:** sensitive categories (locked section, private shares) have their own stricter defaults that the learner can only tighten, not loosen past the global choice.
- **Rules and edge cases:**
  1. The locked section's notifications default to hidden-until-unlocked regardless of the global choice (LCK rules), enforced.
  2. Category overrides list under the global setting with their current levels, tested.
  3. An override can be stricter than the global choice, never looser, enforced.
  4. The override list names categories in plain language, localized.
  5. Resetting overrides returns them to follow the global choice, tested.
- **Data:** Per-category override rows.
- **API and events:** Platform notification APIs.
- **UI:** Override list.
- **Repo placement:** Settings -> Notifications.
- **Dependencies:** HZM-001, LCK-001, NTF-001.
- **Acceptance:**
  - [ ] Stricter-only (unit test).
  - [ ] Reset behavior (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Category names localize.

### HZM-003 Preview content construction

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Previews.
- **What it does:** notification text builds from safe fields first: titles and counts, with body text included only at the full level.
- **Rules and edge cases:**
  1. Title-only previews show the notification category and a count, never body text, tested.
  2. Full previews include the first documented number of characters of body text.
  3. Hidden previews show the app's generic label only (for example: new activity), tested.
  4. Body text never includes media thumbnails at any level beyond platform defaults, documented.
  5. The construction rules list in the notification help article per level.
- **Data:** None.
- **API and events:** Platform notification APIs.
- **UI:** Notification content.
- **Repo placement:** System notifications.
- **Dependencies:** HZM-001, NTF-001.
- **Acceptance:**
  - [ ] Per-level content (manual device pass).
  - [ ] No media at strict levels (manual device pass).
- **Test plan:** Manual.
- **Sources:** Platform notification knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview text localizes; RTL rendering correct.

### HZM-004 Previews on shared and watched devices

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Previews.
- **What it does:** the docs explain that lock-screen previews are visible to anyone holding the device, and recommend levels for shared devices; watch and car mirrors follow platform settings.
- **Rules and edge cases:**
  1. Help recommends title-only or hidden for shared devices, in plain language.
  2. Watch, car and other mirrors follow the platform's preview propagation, documented per platform.
  3. The app cannot detect who sees the lock screen; the docs state this plainly.
  4. A one-time note about shared-device previews shows when the learner first lowers a sensitive override, with a do-not-show-again choice, tested.
  5. The recommendations never enforce; the choice stays the learner's, stated.
- **Data:** Per-device note flag.
- **API and events:** Platform notification APIs.
- **UI:** Help article; note.
- **Repo placement:** Settings; help.
- **Dependencies:** GST-001, HZM-001, HZM-002.
- **Acceptance:**
  - [ ] Note behavior (UI test).
  - [ ] Help accuracy (copy review).
- **Test plan:** UI; release process.
- **Sources:** Platform notification knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note and help text localize.

### HZM-005 Preview state in notification history

- **Parent / sub-features:** Parent surface: Settings -> Notifications -> Previews.
- **What it does:** the in-app notification center always shows full content regardless of preview level; preview levels govern the lock screen and banners only.
- **Rules and edge cases:**
  1. The in-app center shows full notification content to the unlocked app session, tested.
  2. The docs state the distinction: previews govern outside-app surfaces only.
  3. Notification history retention follows the notification rules (NTF), unaffected by preview level, documented.
  4. Clearing notification history does not change preview settings, tested.
  5. The behaviors list in the notification help article.
- **Data:** Notification history rows.
- **API and events:** Local persistence.
- **UI:** Notification center.
- **Repo placement:** Notification center.
- **Dependencies:** HZM-001, NTF-001, RCL-002.
- **Acceptance:**
  - [ ] Center content (UI test).
  - [ ] History independence (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.
