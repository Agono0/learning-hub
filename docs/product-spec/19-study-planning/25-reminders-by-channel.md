# 19.25 Reminders by channel

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/notification-center/index.ts` (`NOTIFICATION_CHANNEL_IDS` line 31, `NOTIFICATION_CATEGORIES` reviews, focus, curriculum and system at line 49, `REMINDER_KIND_TO_CHANNEL` line 175, `notificationPrefsSchema` line 199, `defaultNotificationPrefs` line 225, `parseNotificationPrefs` line 244). The module exists in core; no plan-specific wiring was found by search of `packages/core/src` for plan reminders. Entries below say what plan reminders must do on top of it.

### PLN-326 A plan reminder uses a named channel

- **Parent / sub-features:** PLN-318 area 19, notification centre in `packages/core/src/notification-center/index.ts`.
- **What it does:** Every reminder a plan produces is sent on one named channel so the learner can mute it alone.
- **Rules and edge cases:**
  - 1. 1. A plan reminder kind is mapped to a channel through `REMINDER_KIND_TO_CHANNEL`, and an unmapped kind is a build error.
  - 2. 2. The channel belongs to one of the four categories: reviews, focus, curriculum, system.
  - 3. 3. A reminder for an exam countdown goes on a channel in curriculum, `proposal`, since no exam kind is verified in the map.
  - 4. 4. A muted channel suppresses the reminder and the suppression is counted, not dropped silently.
  - 5. 5. A reminder never carries a score, a rank or a streak count.
  - 6. 6. The reminder text names the plan item and the time, and nothing else about the learner.
  - 7. 7. Turning a channel off never turns off the item in the Today list.
  - 8. 8. A test lists every reminder kind and asserts each has a channel, and a test mutes one channel and asserts the count rises.
- **Data:** existing prefs blob; a suppressed counter per channel (`new`).
- **API and events:** no new route. Events: `reminder.suppressed` (`new`).
- **UI:** a per-channel switch list in settings.
- **Repo placement:** `packages/core/src/notification-center/index.ts`, `packages/core/src/planning/reminders.ts` (`new`).
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Every plan reminder kind maps to a channel.
  - [ ] A muted channel is counted.
- **Test plan:** a map-completeness test; a mute test; a no-score text test.
- **Sources:** `packages/core/src/notification-center/index.ts:175`.
- **Baseline:** `[~]` the channel module exists, plan reminders are not wired `[unverified]`.
- **Arabic and RTL:** Channel names have Arabic labels and the switch list mirrors.

### PLN-327 Default channel settings for a new learner

- **Parent / sub-features:** PLN-326.
- **What it does:** A new learner starts with safe defaults, and the defaults are stated.
- **Rules and edge cases:**
  - 1. 1. `defaultNotificationPrefs` returns the starting state and the spec records its values after reading them at implementation time, `[unverified]` here.
  - 2. 2. A learner with no stored prefs gets the defaults, and an unreadable blob also gets the defaults.
  - 3. 3. `parseNotificationPrefs` never throws on bad input.
  - 4. 4. A default never enables a channel that sends outside the device without the learner asking.
  - 5. 5. Changing a default in a later version does not change a learner who already saved prefs.
  - 6. 6. The settings page can reset to defaults and states what that does.
  - 7. 7. Reset keeps the learner's quiet hours unless they choose otherwise.
  - 8. 8. A test feeds three corrupt blobs and asserts defaults and no throw.
- **Data:** the stored prefs blob.
- **API and events:** none new.
- **UI:** a reset button with a stated effect.
- **Repo placement:** `packages/core/src/notification-center/index.ts`.
- **Dependencies:** PLN-326.
- **Acceptance:**
  - [ ] Corrupt input yields defaults.
  - [ ] Saved prefs survive a default change.
- **Test plan:** a corrupt-input test; a version-stability test; a reset test.
- **Sources:** `packages/core/src/notification-center/index.ts:225` and `:244`.
- **Baseline:** `[x]` default and parse functions exist.
- **Arabic and RTL:** The reset text is in both languages.

### PLN-328 Quiet hours for reminders

- **Parent / sub-features:** PLN-326.
- **What it does:** A learner sets hours when no reminder sounds, and a reminder inside them waits.
- **Rules and edge cases:**
  - 1. 1. Quiet hours are a start and end in local time, and may cross midnight.
  - 2. 2. A reminder due inside quiet hours is held and delivered at the end, once.
  - 3. 3. A held reminder that is no longer relevant by the end is dropped and the drop is counted.
  - 4. 4. A DST change inside quiet hours uses the zone rules in the time zone file, not a fixed offset.
  - 5. 5. System reminders about data safety may break quiet hours only if the learner allowed it.
  - 6. 6. Held reminders are limited to 20 per channel, `proposal`, and the oldest are dropped first.
  - 7. 7. Quiet hours do not alter the plan itself.
  - 8. 8. A test crosses midnight and a DST day and asserts delivery at the end.
- **Data:** `quiet_hours` in the prefs blob (`new`) `[unverified]` whether the schema has it.
- **API and events:** none new. Events: `reminder.held` (`new`).
- **UI:** a time-range picker.
- **Repo placement:** `packages/core/src/notification-center/index.ts`.
- **Dependencies:** PLN-326.
- **Acceptance:**
  - [ ] A held reminder fires once at the end.
  - [ ] A stale held reminder is dropped and counted.
- **Test plan:** a midnight test; a DST test; a stale-drop test.
- **Sources:** `packages/core/src/notification-center/index.ts:199`.
- **Baseline:** `[ ]` not found in `notificationPrefsSchema`, read at line 199 only in part.
- **Arabic and RTL:** Times show in the user's numerals and 12 or 24 hour choice.

### PLN-329 Reminder grouping so one burst is one notice

- **Parent / sub-features:** PLN-326.
- **What it does:** Several reminders due together are shown as one notice with a count.
- **Rules and edge cases:**
  - 1. 1. Reminders due inside the same minute on the same channel group into one notice.
  - 2. 2. The notice lists up to 3 items and then a count of the rest.
  - 3. 3. Opening the notice opens the Today list, not one item.
  - 4. 4. A group never mixes channels.
  - 5. 5. A group is built at delivery time from the pending set, so a cancelled item is absent.
  - 6. 6. The grouping rule is a pure function with a fixed order.
  - 7. 7. Grouping never delays a single reminder.
  - 8. 8. A test with five due reminders asserts one notice with three items and a count of two.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a grouped notice layout.
- **Repo placement:** `packages/core/src/planning/reminders.ts` (`new`).
- **Dependencies:** PLN-326.
- **Acceptance:**
  - [ ] Five reminders make one notice.
  - [ ] A cancelled item is absent.
- **Test plan:** a five-reminder test; a cross-channel test; a cancelled-item test.
- **Sources:** `packages/core/src/notification-center/index.ts:175`.
- **Baseline:** `[ ]` no grouping found.
- **Arabic and RTL:** The count uses the user's numerals.

### PLN-330 A reminder that cannot be delivered

- **Parent / sub-features:** PLN-326.
- **What it does:** When the platform refuses notifications, the learner is told once and the Today list still works.
- **Rules and edge cases:**
  - 1. 1. The app checks permission state at start and on return to the foreground.
  - 2. 2. A denied state shows one banner with how to change it, and the banner can be dismissed for 30 days.
  - 3. 3. In a denied state the reminders become in-app badges only.
  - 4. 4. A web or desktop surface that cannot schedule reminders states that plainly.
  - 5. 5. The check never prompts again without a learner action.
  - 6. 6. No reminder text is lost: undelivered ones show in an in-app list for 7 days, `proposal`.
  - 7. 7. The list is cleared by the learner at any time.
  - 8. 8. A test sets denied and asserts one banner and the in-app list.
- **Data:** an in-app undelivered list (`new`).
- **API and events:** none.
- **UI:** a banner and an undelivered list.
- **Repo placement:** `packages/core/src/planning/reminders.ts` (`new`).
- **Dependencies:** PLN-326.
- **Acceptance:**
  - [ ] Denied state shows one banner.
  - [ ] Undelivered reminders are listed.
- **Test plan:** a denied-state test; a dismiss test; a list-expiry test.
- **Sources:** `packages/core/src/notification-center/index.ts:31`.
- **Baseline:** `[ ]` no denied-state handling found.
- **Arabic and RTL:** The banner text is in both languages.

### PLN-331 Testing reminders without waiting

- **Parent / sub-features:** PLN-326.
- **What it does:** A reminder can be previewed and a fake clock drives tests.
- **Rules and edge cases:**
  - 1. 1. A preview sends a test notice on one channel now and labels it as a test.
  - 2. 2. Core reminder code takes the clock as an argument, never reads the wall clock directly.
  - 3. 3. Tests advance a fake clock across a day and assert the exact delivery times.
  - 4. 4. A preview is limited to one per minute.
  - 5. 5. A preview does not create a plan item.
  - 6. 6. A preview does not count in suppression statistics.
  - 7. 7. The preview text names the channel.
  - 8. 8. A test calls preview twice in a minute and asserts the second is refused.
- **Data:** none.
- **API and events:** none. Events: `reminder.previewed` (`new`).
- **UI:** a Send a test button.
- **Repo placement:** `packages/core/src/planning/reminders.ts` (`new`).
- **Dependencies:** PLN-326.
- **Acceptance:**
  - [ ] A preview is labelled.
  - [ ] A second preview within a minute is refused.
- **Test plan:** a clock-injection test; a rate test; a label test.
- **Sources:** `packages/core/src/notification-center/index.ts:225`.
- **Baseline:** `[ ]` no preview action found.
- **Arabic and RTL:** The label shows in the user's language.
