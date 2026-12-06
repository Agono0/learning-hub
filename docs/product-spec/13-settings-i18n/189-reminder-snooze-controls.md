# 13.189 Reminder snooze controls (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SNP-001, SNP-002, SNP-003, SNP-004, SNP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SNP block: snoozing reminders from their notification or in-app surface, the snooze choices, caps and the quiet-hours interaction. Reminder scheduling itself lives in the RMD block; this file covers the snooze surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SNP-001 Snooze choices contract

- **Parent / sub-features:** Parent surface: Settings -> Reminders -> Snooze.
- **What it does:** snoozing offers a fixed set of delays plus a custom pick; the set is small and documented, never a free-form scheduler.
- **Rules and edge cases:**
  1. Fixed choices: 15 minutes, 1 hour, this evening, tomorrow morning; plus a custom time pick, documented.
  2. The labels render in the learner's locale with exact derived times shown beside relative labels, tested.
  3. This evening and tomorrow morning resolve against the learner's day-boundary settings (RMD rules), stated.
  4. The choice set is the same on the notification actions and the in-app reminder surface, tested.
  5. Snooze always reschedules a single reminder; repeating reminders follow RMD recurrence rules, documented.
- **Data:** Snooze choice config.
- **API and events:** Local persistence.
- **UI:** Snooze picker.
- **Repo placement:** Notification actions; reminder surface.
- **Dependencies:** RMD-001, STG-001.
- **Acceptance:**
  - [ ] Choice parity (UI test).
  - [ ] Derived time display (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Relative labels localize; times follow locale formats.

### SNP-002 Snooze caps and repeat limits

- **Parent / sub-features:** Parent surface: Settings -> Reminders -> Snooze.
- **What it does:** a reminder can snooze a bounded number of times before the surface says so plainly; the cap avoids infinite deferral without punishing the learner.
- **Rules and edge cases:**
  1. The cap is nine snoozes per reminder instance; the count shows after the fifth snooze, documented.
  2. Reaching the cap keeps the reminder visible with a note that snoozing is done; dismissing or rescheduling stays available.
  3. The cap resets when the learner edits the reminder's time, stated.
  4. The cap count never surfaces in stats or anywhere judgmental, enforced.
  5. The docs explain the cap as an anti-hoarding measure in neutral copy.
- **Data:** Snooze count per instance.
- **API and events:** Local persistence.
- **UI:** Reminder surface.
- **Repo placement:** Reminder surface.
- **Dependencies:** RMD-001, SNP-001.
- **Acceptance:**
  - [ ] Cap behavior (unit tests).
  - [ ] Neutral copy (release process check).
- **Test plan:** Unit; release process.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cap note localizes.

### SNP-003 Snooze and quiet hours

- **Parent / sub-features:** Parent surface: Settings -> Reminders -> Snooze.
- **What it does:** a snooze that lands inside quiet hours moves to the end of quiet hours; the picker says when this happens before confirming.
- **Rules and edge cases:**
  1. When a chosen delay lands in quiet hours, the picker shows the adjusted delivery time before the learner confirms, tested.
  2. Reminder categories the learner marked as allowed during quiet hours deliver at the original time (NTF rules), documented.
  3. The adjustment follows the learner's quiet-hours settings, never a hardcoded window, tested.
  4. The picker never hides the adjustment; the original and adjusted times both show, enforced.
  5. Help documents the interaction with one worked example per locale.
- **Data:** Quiet-hours settings.
- **API and events:** Local persistence.
- **UI:** Snooze picker.
- **Repo placement:** Snooze picker; quiet-hours settings.
- **Dependencies:** NTF-001, SNP-001.
- **Acceptance:**
  - [ ] Adjustment display (UI test).
  - [ ] Allowed categories (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Adjustment text localizes; example localized.

### SNP-004 Snooze state visibility

- **Parent / sub-features:** Parent surface: Settings -> Reminders -> Snooze.
- **What it does:** snoozed reminders show their snoozed state and new time wherever reminders list, so nothing appears lost.
- **Rules and edge cases:**
  1. Lists show a snoozed badge with the new delivery time beside the original time, tested.
  2. The badge clears automatically when the snoozed reminder fires, tested.
  3. Snoozed reminders sort by their new time in time-ordered lists, documented.
  4. A snoozed reminder can be un-snoozed back to its original time in one action, tested.
  5. Sync carries snooze state across devices (SYN rules), tested.
- **Data:** Snooze state rows.
- **API and events:** Local persistence; sync.
- **UI:** Reminder lists.
- **Repo placement:** Reminder surfaces.
- **Dependencies:** SNP-001, SYN-001.
- **Acceptance:**
  - [ ] Badge rendering (UI test).
  - [ ] Sync carry (integration test).
- **Test plan:** UI; integration.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Badge text localizes; times follow locale formats.

### SNP-005 Snooze from notifications

- **Parent / sub-features:** Parent surface: Settings -> Reminders -> Snooze.
- **What it does:** notification snooze actions mirror the in-app picker and confirm their effect; failures fall back to opening the in-app picker.
- **Rules and edge cases:**
  1. Notification actions offer the two shortest fixed delays and a more action that opens the in-app picker, documented.
  2. A successful notification snooze confirms with a quiet acknowledgment showing the new time, tested.
  3. If the notification action cannot complete (app state conflict), the reminder opens in-app with the picker instead, never failing silently, tested.
  4. Notification snooze respects quiet-hours adjustment exactly as the in-app picker (SNP-003).
  5. The behaviors list in the notification help article.
- **Data:** Snooze state rows.
- **API and events:** Local persistence.
- **UI:** Notification actions.
- **Repo placement:** System notifications.
- **Dependencies:** NTF-001, SNP-001, SNP-003.
- **Acceptance:**
  - [ ] Action behavior (manual device pass).
  - [ ] Fallback (manual device pass).
- **Test plan:** Manual.
- **Sources:** Platform notification knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Action labels localize.
