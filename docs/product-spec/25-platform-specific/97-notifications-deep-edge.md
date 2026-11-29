# 25. Platform: notifications second-round edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per notification failure mode beyond the first round. Basics live in 05-notifications (PLAT-003, PLAT-022, PLAT-065, PLAT-083, PLAT-140, PLAT-180, PLAT-181, PLAT-182); these entries cover revocation recovery, channel drift, delivery honesty and cross-device notification behavior.

### PLAT-906 Permission revocation recovery

- **Parent / sub-features:** PLAT-140, PLAT-181.
- **What it does:** Users revoking notification permission.
- **Rules and edge cases:**
  1. Revocation detects on next event, not by polling (aligns with PLAT-140) (new rule).
  2. Features depending on notifications degrade with an explanation per PLAT-727-class rules (new rule).
  3. Re-request timing follows PLAT-181, never nags (new rule).
  4. OS-level revocation mid-session follows DISC-113 and folder-26 permission-loss rules (new rule).
- **Data:** Permission state.
- **API and events:** None.
- **UI:** Degradation notes.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-140, PLAT-181, PLAT-727, DISC-113.
- **Acceptance:**
  - [ ] Revocation never breaks the app silently.
- **Test plan:** Revocation matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notes localized.

### PLAT-907 Channel drift on Android

- **Parent / sub-features:** PLAT-180, PLAT-003.
- **What it does:** Notification channels changing across versions.
- **Rules and edge cases:**
  1. Channel definitions migrate across app updates without losing user settings (aligns with PLAT-180) (new rule).
  2. User-modified channel settings are never reset by updates (aligns with PLAT-850-class revalidation) (new rule).
  3. New channels announce once with honest copy (aligns with PLAT-103) (new rule).
  4. Deleted channels route their notifications to a documented fallback channel (new rule).
- **Data:** Channel records.
- **API and events:** None.
- **UI:** Channel settings.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-180, PLAT-003, PLAT-850, PLAT-103.
- **Acceptance:**
  - [ ] Updates never reset notification preferences.
- **Test plan:** Upgrade matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-908 Delivery honesty in metrics

- **Parent / sub-features:** PLAT-761.
- **What it does:** What delivery stats may claim.
- **Rules and edge cases:**
  1. Delivered means shown to the user, not handed to the OS (aligns with PLAT-761) (new rule).
  2. Focus-filtered and battery-deferred deliveries count separately per PLAT-880 rules (new rule).
  3. Metrics never count test notifications (aligns with PLAT-164 debug-honesty rules) (new rule).
  4. Delivery stats surface in diagnostics per LSYN-041-class health rules (new rule).
- **Data:** Delivery records.
- **API and events:** None.
- **UI:** Diagnostics.
- **Repo placement:** `apps/native/` diagnostics layer (`unknown`).
- **Dependencies:** PLAT-761, PLAT-880, PLAT-164, LSYN-041.
- **Acceptance:**
  - [ ] Delivery metrics match user experience.
- **Test plan:** Metrics audit.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-909 Web push failure recovery

- **Parent / sub-features:** PLAT-083.
- **What it does:** Push subscriptions expiring or failing.
- **Rules and edge cases:**
  1. Expired subscriptions detect on send failure and re-subscribe with consent (aligns with PLAT-083) (new rule).
  2. Push failures fall back to in-app surfaces per PLAT-085-class rules (new rule).
  3. Browser-specific push quirks record in the lab matrix per PLAT-842-class rules (new rule).
  4. Subscription state syncs across the user's sessions without leaking content (aligns with LSYN-014) (new rule).
- **Data:** Subscription records.
- **API and events:** None.
- **UI:** Push prompts.
- **Repo placement:** `apps/web/` push layer (`unknown`).
- **Dependencies:** PLAT-083, PLAT-085, LSYN-014.
- **Acceptance:**
  - [ ] Push failures always have a fallback surface.
- **Test plan:** Browser matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### PLAT-910 Exact alarm degradation on Android

- **Parent / sub-features:** PLAT-003.
- **What it does:** Exact-alarm permission and OEM killers.
- **Rules and edge cases:**
  1. Exact-alarm denial degrades to inexact windows with honest copy per PLAT-003 (new rule).
  2. OEM aggressive killers follow the OEM records in 40-android-oem-variants (new rule).
  3. Battery-optimization prompts follow PLAT-003 timing rules, never dark-pattern (aligns with PLAT-103) (new rule).
  4. Missed alarms recover on next launch with a visible catch-up per PLAT-706-class rules (new rule).
- **Data:** Alarm records.
- **API and events:** None.
- **UI:** Alarm states.
- **Repo placement:** `apps/native/` Android layer (`unknown`).
- **Dependencies:** PLAT-003, PLAT-103, PLAT-706.
- **Acceptance:**
  - [ ] Alarm degradation is always visible.
- **Test plan:** OEM matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Copy localized.

### PLAT-911 Notification content privacy

- **Parent / sub-features:** PLAT-180.
- **What it does:** What shows on the lock screen.
- **Rules and edge cases:**
  1. Lock-screen content follows the user's privacy setting per PLAT-180 channel rules (new rule).
  2. Sensitive content redacts on lock screens by default (aligns with LSYN-014 privacy floor) (new rule).
  3. Notification history retention follows LSYN-176-class bounds (new rule).
  4. Notification payloads carry IDs, not content, where the platform allows (unverified per platform) (new rule).
- **Data:** Notification records.
- **API and events:** None.
- **UI:** Lock screen.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-180, LSYN-014, LSYN-176.
- **Cross-references:** Overlapping but distinct: PLAT-520 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Lock screens never leak sensitive content by default.
- **Test plan:** Privacy matrix.
- **Sources:** Payload limits unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-912 Quiet hours and focus composition

- **Parent / sub-features:** PLAT-182.
- **What it does:** Our quiet rules meeting OS focus modes.
- **Rules and edge cases:**
  1. In-app quiet hours compose with OS focus modes per PLAT-182, never double-suppress (new rule).
  2. Urgent categories bypass only with explicit user opt-in per PLAT-729-class rules (new rule).
  3. Battery saver interaction follows PLAT-182 and LSYN-111 rules (new rule).
  4. Suppressed notifications surface in a catch-up view (aligns with PLAT-910 recovery rules) (new rule).
- **Data:** Suppression records.
- **API and events:** None.
- **UI:** Quiet settings.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-182, PLAT-729, PLAT-910.
- **Acceptance:**
  - [ ] Suppression never loses a notification.
- **Test plan:** Composition matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-913 Cross-device notification coordination

- **Parent / sub-features:** PLAT-140.
- **What it does:** The same event notifying on many devices.
- **Rules and edge cases:**
  1. Duplicate notifications across the user's devices dedupe where the platform allows (unverified per platform) (new rule).
  2. Actioned notifications dismiss on paired devices via sync rules in folder 26 (aligns with LSYN-005) (new rule).
  3. Device-specific notifications (this device only) mark clearly (new rule).
  4. Coordination failures degrade to independent notifications, never silence (new rule).
- **Data:** Notification state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/` notification coordination (`unknown`).
- **Dependencies:** PLAT-140, LSYN-005.
- **Acceptance:**
  - [ ] Coordination never silences a notification.
- **Test plan:** Multi-device matrix.
- **Sources:** Dedupe support unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
