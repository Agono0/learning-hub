# 13.57 Notification channels depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: NCH-001, NCH-002, NCH-003, NCH-004, NCH-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### NCH-001 Channel registry

- **Parent / sub-features:** NTF-001.
- **What it does:** all notifications route through named channels: reviews due, streak, exam countdowns, workspace activity, share requests, product news.
- **Rules and edge cases:**
  1. The channel list generates from a registry so new notification types cannot bypass settings.
  2. Each channel shows its delivery modes (push, email digest, in-app) as separate toggles.
  3. Product news defaults to off; everything else defaults on with quiet hours applied (NTF block).
  4. The registry maps each channel to its permission scope so revoked OS permissions show per channel.
  5. Channel states sync per account.
- **Data:** Channel registry in code; flags in settings store.
- **API and events:** Notification routes.
- **UI:** Channel list.
- **Repo placement:** Settings; notifications.
- **Dependencies:** NTF-001.
- **Acceptance:**
  - [ ] Registry and list match (unit test).
  - [ ] Disabled channel delivers nothing (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Research (gap6, gap6b); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Channel names are catalog entries.

### NCH-002 Per-channel quiet hours override

- **Parent / sub-features:** NCH-001.
- **What it does:** quiet hours (NTF block) apply to all channels by default, with per-channel exceptions for exam countdowns.
- **Rules and edge cases:**
  1. The exception list is explicit per channel; no global urgent bypass exists.
  2. Exam countdown exceptions still respect the final-reminder timing rules (ARE-158).
  3. Quiet hours follow device timezone changes immediately (TWF block).
  4. The settings preview shows the next 24 hours of scheduled notifications under current rules.
  5. Preview data comes from the real scheduler, not a mock.
- **Data:** Exception list in settings store.
- **API and events:** Notification scheduler.
- **UI:** Exception toggles; preview.
- **Repo placement:** Settings; notifications.
- **Dependencies:** ARE-158, NCH-001, TWF-001.
- **Acceptance:**
  - [ ] Preview matches scheduler output (unit test).
  - [ ] Exception channel fires in quiet hours (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Research (gap6); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview times localize.

### NCH-003 Notification content privacy levels

- **Parent / sub-features:** NCH-001.
- **What it does:** each channel sets its lock-screen content level: full text, generic (you have reviews due), or badge only.
- **Rules and edge cases:**
  1. The default is generic for all channels, per the WID-002 glanceable privacy guarantee.
  2. Badge only shows counts without text.
  3. The setting states that platform-level hiding overrides app settings.
  4. Exam countdown notifications never show exam names at generic level.
  5. Levels apply to grouped notifications consistently.
- **Data:** Per-channel level enum in settings store.
- **API and events:** Platform bridge.
- **UI:** Level picker per channel.
- **Repo placement:** Settings; notifications.
- **Dependencies:** NCH-001, WID-002.
- **Acceptance:**
  - [ ] Generic level shows no content strings (manual check).
  - [ ] Badge-only renders count (manual check).
- **Test plan:** Manual.
- **Sources:** Research (gap6b); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Generic strings localize.

### NCH-004 Email digest composition

- **Parent / sub-features:** NCH-001.
- **What it does:** the email digest bundles enabled channels into one mail at a chosen time, never separate mails per channel.
- **Rules and edge cases:**
  1. Digest time options: morning, evening, weekly Sunday (`proposal`), in the learner's timezone.
  2. An empty digest (nothing happened) sends nothing and logs the skip.
  3. Digest content mirrors in-app notification copy, same strings.
  4. Unsubscribe per channel works from the mail and from settings, same store.
  5. Delivery failures surface in the sync status (OFF-003) after 3 consecutive failures.
- **Data:** Digest preferences in settings store.
- **API and events:** Notification routes; mail sender.
- **UI:** Digest picker.
- **Repo placement:** Settings; notifications.
- **Dependencies:** NCH-001, OFF-003, TWF-001.
- **Acceptance:**
  - [ ] Empty period sends no mail (handler test).
  - [ ] Mail and settings unsubscribe agree (handler test).
- **Test plan:** Handler.
- **Sources:** Research (gap6); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest renders RTL when the UI locale is Arabic.

### NCH-005 Workspace notification scope

- **Parent / sub-features:** NCH-001.
- **What it does:** workspace activity notifications (ARE-192 block) are scoped per workspace, not global.
- **Rules and edge cases:**
  1. Each workspace row in settings carries its own activity toggle.
  2. Leaving a workspace clears its notification rows and stops delivery immediately.
  3. Teachers and members have separate default sets; the defaults are listed in the channel description.
  4. Mute-for-24-hours exists per workspace alongside the full toggle.
  5. Share request notifications cannot be muted; the UI explains they are transactional.
- **Data:** Per-workspace flags.
- **API and events:** Share routes; notification routes.
- **UI:** Workspace rows.
- **Repo placement:** Settings; notifications; workspaces.
- **Dependencies:** ARE-191, ARE-192, NCH-001.
- **Acceptance:**
  - [ ] Leaving stops delivery (handler test).
  - [ ] Share requests bypass mute (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
