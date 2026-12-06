# 13.6 Notification channels (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. The 12 channels and 4 categories below exist in `packages/core/src/notification-center/index.ts` (verified). This file gives each channel its own entry with trigger, cadence, cap behavior and deep link, and upgrades the short NTF entries from `02-notifications-reminders-calendar-sync.md`. Every channel passes the single delivery gate (NTF-001).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### NTF-002 Suppression history feed

- **Parent / sub-features:** NTF-001.
- **What it does:** every suppressed notification appears in an in-app history with the plain reason it was held, so nothing fails silently.
- **Rules and edge cases:**
  1. Each suppressed item writes a history row with the decision code and its human reason (reasons exist as `DELIVERY_DECISION_REASON`, verified).
  2. Rows keep for 30 days (`proposal`) and then delete; the retention is stated in the UI.
  3. The feed groups by day in the user's zone (CAL-004).
  4. Delivered items are not logged in this feed; it answers only 'why did I not get X'.
  5. The feed is local to the device and account and never leaves the sync scope of notification prefs.
- **Data:** Append-only `notification_log` table (exists, verified).
- **API and events:** Log route returns entries with reasons; retention sweeper.
- **UI:** History tab on the notifications page; empty state explains the feed.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing), repo `packages/db/src/repos/notification-center.ts` (existing).
- **Dependencies:** NTF-001, CAL-004.
- **Acceptance:**
  - [ ] A suppressed item shows its exact reason string (test per decision code).
  - [ ] Rows older than retention are swept (test).
- **Test plan:** Unit per decision code; handler; manual DND trigger.
- **Sources:** Repo code (verified).
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `packages/db/src/repos/notification-center.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Reason strings are catalog entries; the feed is RTL in Arabic UI.

### NTF-005 Time-sensitive notification class

- **Parent / sub-features:** NTF-001.
- **What it does:** a small class of notifications that may bypass the daily cap but never do-not-disturb or quiet hours: a running focus timer ending, an exam starting within the hour.
- **Rules and edge cases:**
  1. Class membership is declared per channel in the channel registry and shown in the channel's settings row.
  2. The class bypasses only the cap; master, DND, quiet hours and the channel switch still apply, in the NTF-001 order.
  3. OS-level time-sensitive flags are used only where the platform offers them and the user granted the level.
  4. Whether any channel may bypass the cap at all is a product decision marked `[unverified]`; the default is that none do until that decision lands.
- **Data:** Channel registry gains `timeSensitive: boolean`.
- **API and events:** Delivery gate reads the flag after the DND and quiet checks.
- **UI:** Channel row shows a 'time-sensitive' badge.
- **Repo placement:** Notification center module.
- **Dependencies:** NTF-001, NTF-004.
- **Acceptance:**
  - [ ] A time-sensitive item under DND is still suppressed with the DND reason (test).
  - [ ] The badge renders on exactly the flagged channels.
- **Test plan:** Unit gate order; UI.
- **Sources:** Our design; bypass demand `[unverified]`.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Badge string is a catalog entry.

### NTF-006 Per-channel allowed hours

- **Parent / sub-features:** NTF-001.
- **What it does:** a channel can carry its own allowed-hours window inside the global quiet hours, so study nudges can be daytime-only while focus events fire anytime.
- **Rules and edge cases:**
  1. Per-channel hours narrow, never widen, the global quiet hours.
  2. A channel window that crosses midnight follows the same rule as global quiet hours (NTF-003).
  3. Channels without a window inherit the global one.
  4. Demand for per-channel windows is `[unverified]`; build after the gate and feed prove out.
- **Data:** Channel prefs gain optional {start, end}.
- **API and events:** Prefs route.
- **UI:** Channel row expander with the window picker.
- **Repo placement:** Notification center module.
- **Dependencies:** NTF-001, NTF-003.
- **Acceptance:**
  - [ ] A narrowing window suppresses outside it with a channel reason (test).
- **Test plan:** Unit; manual.
- **Sources:** Our design; demand unverified.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Time pickers follow the numeral setting.

### NTF-007 Channel transparency rows

- **Parent / sub-features:** NTF-001.
- **What it does:** each channel in the notification center states what it sends, the most it can send, and what is lost when off, before the user toggles it.
- **Rules and edge cases:**
  1. The three facts come from the channel registry, not hand-written copy, so a new channel cannot ship without them.
  2. 'What is lost' is one plain sentence, no fear copy.
  3. The maximum frequency stated matches the enforced cadence in the channel's entry below.
- **Data:** Registry fields: descriptionKey, maxFrequencyKey, offConsequenceKey.
- **API and events:** Prefs payload includes them.
- **UI:** Channel rows on the notifications page.
- **Repo placement:** Notification center module.
- **Dependencies:** NTF-001.
- **Acceptance:**
  - [ ] Registry build test fails on a channel missing any of the three fields.
- **Test plan:** Unit registry test; UI snapshot.
- **Sources:** Our design.
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** All three strings are catalog entries with Arabic translations.

### NTF-008 No-permission fallback to in-app

- **Parent / sub-features:** NTF-008 relates to PRM-060.
- **What it does:** when the OS notification permission is missing or denied, delivery falls back to in-app and the channel row says so with a path to fix it.
- **Rules and edge cases:**
  1. The fallback is per device: the account-level channel switch stays on.
  2. The channel row shows 'in-app only on this device' with a link to the permission center (PRM-060).
  3. In-app fallback items still respect quiet hours and the cap, counted separately from OS deliveries.
  4. Regaining permission returns delivery to OS without user reconfiguration.
- **Data:** Per-device permission state read at delivery time, not stored as a pref.
- **API and events:** Delivery dispatcher (`apps/web/src/platform/reminders.ts`, existing).
- **UI:** Channel row badge; permission center link.
- **Repo placement:** Notification center; platform dispatcher.
- **Dependencies:** NTF-001, PRM-060.
- **Acceptance:**
  - [ ] Denied permission yields in-app delivery with the badge (test with a stubbed platform).
- **Test plan:** Unit with platform stub; manual on one OS.
- **Sources:** Repo code (dispatcher file verified).
- **Baseline:** [~] at 68a0b66a `apps/web/src/platform/reminders.ts` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Badge and link strings are catalog entries.

### NTF-009 Snooze

- **Parent / sub-features:** NTF-001.
- **What it does:** a delivered notification can be snoozed; it re-arms once and counts once toward the daily cap.
- **Rules and edge cases:**
  1. Snooze presets: 1 hour, 3 hours, tomorrow morning (matching the DND presets, verified).
  2. A snoozed item re-enters the gate as a new evaluation and can be suppressed then; the history shows both decisions.
  3. Only the first delivery counts toward the cap; the snooze re-delivery does not.
  4. Snooze is unavailable on time-sensitive items (NTF-005).
- **Data:** Snooze record on the log entry: snoozeUntil.
- **API and events:** Snooze route on the notification center.
- **UI:** Snooze action on in-app items; OS items use platform actions where offered.
- **Repo placement:** Notification center module.
- **Dependencies:** NTF-001, NTF-004, NTF-005.
- **Acceptance:**
  - [ ] Cap counting test: one delivery plus one snooze re-delivery counts once.
- **Test plan:** Unit; handler.
- **Sources:** Repo code (DND presets verified).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** Preset labels are plural-sensitive catalog strings (I18N-005).

### NTF-010 Notification deep links and dead targets

- **Parent / sub-features:** NTF-001.
- **What it does:** tapping a notification opens the exact review queue, card, page or task; a deleted target opens a clear message instead of a blank screen.
- **Rules and edge cases:**
  1. Every channel declares its deep-link builder in the registry; a notification without a resolvable link is not sent.
  2. A dead target (deleted or revoked content) lands on a named empty state with a path back, never an error toast only.
  3. Deep links win over the landing-page setting (SET-027) on cold start.
  4. Links resolve through the router, not string concatenation, so route changes stay safe.
- **Data:** Registry field deepLink builder per channel.
- **API and events:** None new.
- **UI:** Dead-target state per surface.
- **Repo placement:** Notification center; router under `apps/web/app/` (existing).
- **Dependencies:** NTF-001, SET-027.
- **Acceptance:**
  - [ ] Each channel's link builder has a test resolving to a real route.
  - [ ] A deleted target shows the named state (UI test).
- **Test plan:** Unit per channel; UI.
- **Sources:** Our design.
- **Baseline:** [~] at 68a0b66a `apps/web/app` exists; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Dead-target messages are catalog entries.

### NTF-040 Review due channel

- **Parent / sub-features:** NTF-001. Category: reviews. Channel key `review_due` (verified in `notification-center/index.ts`).
- **What it does:** tells the learner reviews are waiting, with the count due.
- **Rules and edge cases:**
  1. Trigger: the due count crosses from zero, checked on app open and on a periodic local tick (`proposal`: hourly while the app runs).
  2. Cadence: at most one OS delivery per day while due stays nonzero; re-fires only after the queue empties and refills.
  3. Deep link: the review queue filtered to due cards. (builder per NTF-010).
  4. Off consequence: learner loses the nudge; the queue badge in-app still shows the count.
  5. The count in the message is computed at send time, so it never promises a stale number.
  6. Quiet hours and cap apply normally; this channel is not time-sensitive.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-041 Streak saver channel

- **Parent / sub-features:** NTF-001. Category: reviews. Channel key `streak_saver` (verified in `notification-center/index.ts`).
- **What it does:** warns that today's streak is about to break because no review happened yet.
- **Rules and edge cases:**
  1. Trigger: evening check (default 20:00 local, user-adjustable) when the streak is alive and no review is recorded today.
  2. Cadence: at most one per day.
  3. Deep link: the quickest review session (due cards, shortest first). (builder per NTF-010).
  4. Off consequence: no warning; the streak still breaks or survives exactly the same.
  5. Fires only when a streak of 2 days or more exists, so new users never get guilt copy.
  6. Streak pause ranges (CAL-005) suppress this channel entirely during the pause.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-042 Break reminder channel

- **Parent / sub-features:** NTF-001. Category: focus. Channel key `break_reminder` (verified in `notification-center/index.ts`).
- **What it does:** suggests a break after long continuous focus.
- **Rules and edge cases:**
  1. Trigger: continuous focus past the user's interval (from the focus settings, folder 08) with no break logged.
  2. Cadence: at most one per focus session.
  3. Deep link: the running focus screen with the break action. (builder per NTF-010).
  4. Off consequence: no break nudges; session stats still record continuous time.
  5. Never fires during a running exam attempt (ARE-022).
  6. In-app only while the focus screen is foregrounded; OS delivery only when backgrounded.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-043 Curriculum nudge channel

- **Parent / sub-features:** NTF-001. Category: curriculum. Channel key `curriculum_nudge` (verified in `notification-center/index.ts`).
- **What it does:** reminds about the next step in an active curriculum or course path.
- **Rules and edge cases:**
  1. Trigger: the next curriculum unit has been untouched for the nudge interval (default 3 days, `proposal`).
  2. Cadence: at most one per curriculum per week.
  3. Deep link: the exact next unit, not the course root. (builder per NTF-010).
  4. Off consequence: no nudges; the course page still shows the next step.
  5. Paused or completed courses never nudge.
  6. One nudge per send even with several stale courses: the stalest wins, the rest wait.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-044 Idea resurface channel

- **Parent / sub-features:** NTF-001. Category: curriculum. Channel key `idea_resurface` (verified in `notification-center/index.ts`).
- **What it does:** brings back an older note or idea the user marked as worth revisiting.
- **Rules and edge cases:**
  1. Trigger: a resurfacing schedule over flagged notes (folder 23 original ideas owns the resurfacing model).
  2. Cadence: at most one per day and only on days with no review-due delivery, so it never competes with study work.
  3. Deep link: the resurfaced note. (builder per NTF-010).
  4. Off consequence: no resurfacing notifications; notes stay searchable as usual.
  5. The picked note avoids anything surfaced in the last 90 days (`proposal`).
  6. The message names the note's age in plain words, not a raw timestamp.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-045 Friction check-in channel

- **Parent / sub-features:** NTF-001. Category: curriculum. Channel key `friction_checkin` (verified in `notification-center/index.ts`).
- **What it does:** asks a one-question check-in when the learner repeatedly fails the same material.
- **Rules and edge cases:**
  1. Trigger: a card or skill lapses past the friction threshold owned by folder 10's scheduler.
  2. Cadence: at most one per week per user.
  3. Deep link: the struggling items view with the check-in sheet. (builder per NTF-010).
  4. Off consequence: no check-ins; lapse stats still accrue.
  5. The check-in is one tap to answer; nothing longer.
  6. Answers feed the learner's own stats only and are never shared.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-046 Exam countdown channel

- **Parent / sub-features:** NTF-001. Category: curriculum. Channel key `exam_countdown` (verified in `notification-center/index.ts`).
- **What it does:** counts down to a registered exam date: a week out, three days, the day before, and the morning of.
- **Rules and edge cases:**
  1. Trigger: the exam date anchor (ARE-037); each milestone fires once in the user's zone.
  2. Cadence: four fixed milestones per exam; the morning-of one is time-sensitive class only when the user enabled that class (NTF-005).
  3. Deep link: the exam-prep plan for that date. (builder per NTF-010).
  4. Off consequence: no countdown; the dashboard chip still shows days left.
  5. Milestones compute against the exam's stored zone id, not the device's current zone (CAL-024).
  6. A deleted exam date retracts pending milestones where the platform allows.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-047 Focus complete channel

- **Parent / sub-features:** NTF-001. Category: focus. Channel key `focus_complete` (verified in `notification-center/index.ts`).
- **What it does:** confirms a focus session ended and shows its length.
- **Rules and edge cases:**
  1. Trigger: a focus session reaches its target end while the app is backgrounded.
  2. Cadence: one per completed session.
  3. Deep link: the session summary. (builder per NTF-010).
  4. Off consequence: no completion ping; the summary is still in history.
  5. Time-sensitive class member: it may bypass the cap when that decision lands (NTF-005), never DND.
  6. Foreground completion shows the in-app sheet instead; no OS item.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-048 Break complete channel

- **Parent / sub-features:** NTF-001. Category: focus. Channel key `break_complete` (verified in `notification-center/index.ts`).
- **What it does:** tells the learner a scheduled break ended and the next focus block can start.
- **Rules and edge cases:**
  1. Trigger: the break timer ends while backgrounded.
  2. Cadence: one per break.
  3. Deep link: the focus screen ready to start the next block. (builder per NTF-010).
  4. Off consequence: no ping; the timer screen still shows the break over on return.
  5. Same time-sensitive handling as focus_complete.
  6. If the user already returned to the app, the pending OS item retracts where the platform allows.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-049 Max focus milestone channel

- **Parent / sub-features:** NTF-001. Category: focus. Channel key `max_focus` (verified in `notification-center/index.ts`).
- **What it does:** celebrates a new personal longest focus day or week.
- **Rules and edge cases:**
  1. Trigger: a focus total passes the previous record, checked when a session closes.
  2. Cadence: at most one per day.
  3. Deep link: the focus stats page. (builder per NTF-010).
  4. Off consequence: no milestone pings; records still update in stats.
  5. Fires only for records after at least 7 days of history, so day-one users never get a hollow record.
  6. Copy stays factual ('new longest week: 6 h 20 m'), no hype words.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-050 Achievement channel

- **Parent / sub-features:** NTF-001. Category: system. Channel key `achievement` (verified in `notification-center/index.ts`).
- **What it does:** announces unlocked achievements.
- **Rules and edge cases:**
  1. Trigger: an achievement rule fires (folder 08 owns the achievement rules).
  2. Cadence: at most two per day; the rest queue to the in-app inbox.
  3. Deep link: the achievements page at the unlocked one. (builder per NTF-010).
  4. Off consequence: achievements still unlock silently and wait in the inbox.
  5. Queued achievements never send OS items later; the inbox is their only surface after the cap.
  6. Progress-style achievements (50 percent of a deck) are in-app only, never OS.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.

### NTF-051 League channel

- **Parent / sub-features:** NTF-001. Category: system. Channel key `league` (verified in `notification-center/index.ts`).
- **What it does:** league and group events: promotion, demotion risk, group challenge results.
- **Rules and edge cases:**
  1. Trigger: league week close, rank changes, or a group event the user joined (folder 21 owns league rules).
  2. Cadence: at most one per day.
  3. Deep link: the league or group page. (builder per NTF-010).
  4. Off consequence: no league pings; the league page shows everything.
  5. Fires only when the user joined a league or group; spectating never notifies.
  6. Rank-change copy states the fact and the position; no shame copy on demotion.
- **Data:** Channel registry entry with the three transparency fields (NTF-007); per-channel enabled and viaOs in prefs JSON (verified shape).
- **API and events:** Delivery through the gate (NTF-001); prefs route for toggles.
- **UI:** Channel row in its category group with the badge states from NTF-005 and NTF-008.
- **Repo placement:** `packages/core/src/notification-center/index.ts` (existing module, registry extension); dispatcher `apps/web/src/platform/reminders.ts` (existing).
- **Dependencies:** NTF-001, NTF-004, NTF-007, NTF-010.
- **Acceptance:**
  - [ ] The channel's cadence rule has a unit test.
  - [ ] The deep link resolves to a real route (test).
  - [ ] The transparency row renders all three facts (UI test).
- **Test plan:** Unit per rule; handler for the toggle; manual send pass.
- **Sources:** Repo code (channel key verified); cadence numbers are proposals.
- **Baseline:** [~] at 68a0b66a `packages/core/src/notification-center/index.ts`, `apps/web/src/platform/reminders.ts` exist; no test proves the entry's own behavior. (kept from the 37105ab pass)
- **Arabic and RTL:** Message strings are catalog entries; counts are plural-sensitive (I18N-005); numerals per LAN-006.
