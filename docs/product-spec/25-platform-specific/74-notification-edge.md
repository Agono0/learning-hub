# 25. Platform: notification edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per notification failure mode. Basics live in 13-notifications (PLAT-180..183) and 48-notification-failure-modes (PLAT-514..521); these entries cover channel drift, badge drift, grouping, action failures and privacy interactions.

### PLAT-722 Notification channel drift

- **Parent / sub-features:** 13-notifications.
- **What it does:** Users changing or deleting channels.
- **Rules and edge cases:**
  1. Missing channels recreate on next post with the original settings (aligns with PLAT-180) (new rule).
  2. User-renamed channels keep their id; the app never recreates a duplicate (new rule).
  3. Channel importance demotion by the user is respected permanently (new rule).
  4. Channel audit runs on upgrade to reconcile definitions (new rule).
- **Data:** Channel registry.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-180.
- **Acceptance:**
  - [ ] Channel drift never duplicates or loses notifications.
- **Test plan:** Channel mutation tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Channel names localized per PLAT-521.

### PLAT-723 Badge count drift

- **Parent / sub-features:** PLAT-183.
- **What it does:** Badges disagreeing with reality.
- **Rules and edge cases:**
  1. Badge recomputes from source of truth on app open and on sync completion (aligns with PLAT-517) (new rule).
  2. Negative or overflow badge values clamp and log (new rule).
  3. Badge clears when its triggering items resolve from any device (new rule).
  4. Platforms without badges degrade silently (new rule).
- **Data:** None.
- **API and events:** Badge updates.
- **UI:** Badge.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-183, PLAT-517.
- **Acceptance:**
  - [ ] Badges never lie for long.
- **Test plan:** Drift injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-724 Notification action failures

- **Parent / sub-features:** PLAT-518.
- **What it does:** Tap actions whose target is gone.
- **Rules and edge cases:**
  1. Actions resolve their deep link at tap time; stale targets fall back per PLAT-542 (new rule).
  2. Inline actions (reply, mark done) validate state before applying and no-op with a log when stale (new rule).
  3. Action failures never leave a phantom loading state (new rule).
  4. Spoofed or malformed action intents follow PLAT-543 resistance rules (new rule).
- **Data:** None.
- **API and events:** Action events.
- **UI:** None.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-518, PLAT-542, PLAT-543.
- **Acceptance:**
  - [ ] Stale actions degrade without confusion.
- **Test plan:** Stale action tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Action labels localized.

### PLAT-725 Grouping and summary accuracy

- **Parent / sub-features:** PLAT-516.
- **What it does:** Grouped notifications summarizing wrong.
- **Rules and edge cases:**
  1. Group summaries recompute from live members; stale summaries never show counts of resolved items (aligns with PLAT-516) (new rule).
  2. Group keys are stable per notification class (new rule).
  3. Privacy rules for summaries follow PLAT-520 (hide content on lock screen per setting) (new rule).
  4. RTL and localized summaries follow PLAT-521 (new rule).
- **Data:** Group state.
- **API and events:** None.
- **UI:** Grouped notifications.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-516, PLAT-520, PLAT-521.
- **Acceptance:**
  - [ ] Summaries never misstate contents.
- **Test plan:** Group churn tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Summaries localized.

### PLAT-726 Rate limit and fatigue interaction

- **Parent / sub-features:** PLAT-519.
- **What it does:** Bursty syncs flooding notifications.
- **Rules and edge cases:**
  1. Burst detection collapses similar notifications into one summary (aligns with PLAT-519) (new rule).
  2. Per-class caps (proposal: 5 per hour) apply with logged drops (new rule).
  3. Critical classes (security, pairing) bypass caps but document why (new rule).
  4. Fatigue settings surface in notification settings per PLAT-149 timing rules (new rule).
- **Data:** Post counters.
- **API and events:** None.
- **UI:** Notification settings.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-149, PLAT-519.
- **Acceptance:**
  - [ ] Floods collapse without losing signal.
- **Test plan:** Flood tests per class.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-727 Denial state honesty

- **Parent / sub-features:** PLAT-514.
- **What it does:** Features assuming notifications exist.
- **Rules and edge cases:**
  1. Every notification-dependent feature checks permission state before promising delivery (aligns with PLAT-514) (new rule).
  2. Denial shows in settings with per-class impact listed (new rule).
  3. Re-prompting follows PLAT-149 fatigue guard (new rule).
  4. Denial never breaks the underlying feature; only its alerts (new rule).
- **Data:** Permission state.
- **API and events:** None.
- **UI:** Settings notice.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-149, PLAT-514.
- **Acceptance:**
  - [ ] Denial degrades honestly.
- **Test plan:** Denial matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### PLAT-728 Lock screen and privacy interactions

- **Parent / sub-features:** PLAT-520.
- **What it does:** Sensitive content on locked devices.
- **Rules and edge cases:**
  1. Content visibility follows the per-platform lock screen setting (aligns with PLAT-520) (new rule).
  2. With app lock enabled (PLAT-220), notifications default to hidden content (new rule).
  3. Widget-style persistent notifications follow PLAT-595 rules (new rule).
  4. Screenshots of notification content follow PLAT-222 protection where supported (new rule).
- **Data:** Visibility settings.
- **API and events:** None.
- **UI:** Privacy settings.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-220, PLAT-222, PLAT-520, PLAT-595.
- **Acceptance:**
  - [ ] Locked devices never leak content by default.
- **Test plan:** Lock screen matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### PLAT-729 Focus and quiet hours edge cases

- **Parent / sub-features:** PLAT-182.
- **What it does:** Focus modes across platforms.
- **Rules and edge cases:**
  1. Focus detection uses platform signals where available and never guesses (aligns with PLAT-182) (new rule).
  2. Time-sensitive classification requests only for classes that qualify (new rule).
  3. Quiet-hours bypass requires explicit user opt-in per class (new rule).
  4. Focus state changes log for debugging notification complaints (new rule).
- **Data:** Focus signals.
- **API and events:** Focus events.
- **UI:** None.
- **Repo placement:** `apps/native/` notification layer (`unknown`).
- **Dependencies:** PLAT-182.
- **Acceptance:**
  - [ ] Focus behavior matches platform intent.
- **Test plan:** Focus matrix per platform.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
