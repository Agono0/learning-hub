# 19.18 Time zones, travel and long-distance study

**Status:** reachable - `packages/core/src/exam-prep/model.ts` exists and the import graph reaches it; `packages/core/tests/timezone-planning.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..267. Grounded in `packages/core/src/streaks.ts` (`localDayKey(d, offsetMinutes)`, `isWeekend(d, offsetMinutes)`, `dateKeyOf`), `packages/core/src/reminders/index.ts` (`isQuietHours`, `extractTimeHHMM`), `packages/core/src/notification-center/index.ts` (`localDayBoundsIso`, `DND_PRESETS`), and the calendar sync entry PLN-170..177 in this folder, where CAL-004 carries the time zone rules. The user's own zone in this account is Africa/Cairo, so every test below names a second zone as well.

### PLN-270 The time zone is a setting, not a guess from the device

- **Parent / sub-features:** PLN-141, area 19. Children PLN-271 (day boundary), PLN-273 (reminders).
- **What it does:** A person chooses a time zone for their planning day, and the app states which zone it is using wherever a day or a time is shown.
- **Rules and edge cases:**
  - 1. The planning zone is a named IANA zone stored on the profile, defaulting to the device zone at first run and then never changing without the person's action.
  - 2. Every screen that shows a day boundary or a reminder time states the zone it uses, in words rather than an abbreviation alone.
  - 3. A device zone change, such as travel, raises one prompt offering to keep the planning zone or switch it, and does nothing until answered.
  - 4. Keeping the planning zone while travelling means a "today" that may not match the local calendar day, and the planner says so in one line.
  - 5. Switching the zone re-renders days using `localDayKey` with the new offset and does not rewrite stored records.
  - 6. Stored timestamps stay in UTC and are rendered in the chosen zone, so a switch changes display and not data.
  - 7. A zone that does not exist in the runtime's zone list is refused, and the person is offered the nearest listed zone by name.
  - 8. A test switches from Africa/Cairo to Europe/London and asserts stored instants are unchanged and the displayed day keys change.
- **Data:** `profiles.planning_timezone` (`new` column).
- **API and events:** `PATCH /api/profile/timezone`. Events: `timezone.changed` (`new`).
- **UI:** zone line on the planner and the setting in profile settings.
- **Repo placement:** `packages/core/src/planner/timezone.ts` (`new`).
- **Dependencies:** PLN-141, PLN-271.
- **Acceptance:**
  - [ ] The planning zone is a stored IANA name and is stated on day and time surfaces.
  - [ ] A device zone change prompts once and changes nothing until answered.
  - [ ] Switching the zone leaves stored instants unchanged.
  - [ ] An unknown zone is refused with a listed alternative.
- **Test plan:** the Cairo to London switch; a device-change prompt test; an unknown-zone refusal test.
- **Sources:** `localDayKey` is read from `packages/core/src/streaks.ts`; the calendar time zone rules are CAL-004 as cited in PLN-170..177.
- **Baseline:** `[ ]` no planning zone setting.
- **Arabic and RTL:** The zone line shows the city name in the interface language and the zone stays left-to-right; times follow the user's 12 or 24 hour choice.

### PLN-271 A day boundary during travel

- **Parent / sub-features:** PLN-270, PLN-242.
- **What it does:** When a person travels east or west, the app states how the day boundary moved and never counts a day twice or drops one silently.
- **Rules and edge cases:**
  - 1. The day key comes from `localDayKey` with the offset in effect at the time of the record, so a record made before a flight keeps its own day.
  - 2. A westward flight that repeats an hour does not create two days, and an eastward flight that skips hours does not delete one; the app states the shorter or longer day.
  - 3. A day with fewer than 24 hours is shown with its real length when a person opens that day, in one line.
  - 4. A streak day is counted once per calendar day key, and a repeated hour cannot make two days count, per PLN-242.
  - 5. A daily target set in minutes is not scaled by the length of the day, and the app does not adjust it during travel.
  - 6. A record created offline during a flight uses the device time at creation and keeps it after sync, with the offset stored beside it.
  - 7. The planner marks a day whose length is not 24 hours with a short note, and the note is not shown for ordinary days.
  - 8. A test creates records either side of a westward flight and asserts one day key per calendar day and no duplicate streak day.
- **Data:** records keep an `offset_minutes` field (`new`) beside their timestamp.
- **API and events:** none new beyond the record shape.
- **UI:** the day note in the planner.
- **Repo placement:** `packages/core/src/planner/day-boundary.ts` (`new`).
- **Dependencies:** PLN-270, PLN-242.
- **Acceptance:**
  - [ ] Each record keeps the offset in effect at its creation.
  - [ ] A repeated hour cannot create two streak days.
  - [ ] A short or long day is stated when opened.
  - [ ] A daily target is not rescaled during travel.
- **Test plan:** a westward flight fixture; an eastward flight fixture; an offline record sync test.
- **Sources:** `localDayKey`, `isWeekend` and `dateKeyOf` are read from `packages/core/src/streaks.ts`; the streak rules are PLN-242.
- **Baseline:** `[ ]` no offset stored per record and no day-length note.
- **Arabic and RTL:** The note is a sentence in both languages; the day length uses the user's numerals.

### PLN-272 An exam in a different zone from the person taking it

- **Parent / sub-features:** PLN-120, PLN-270.
- **What it does:** An exam carries its own zone, the countdown uses that zone, and the app shows both the exam time and the person's local time.
- **Rules and edge cases:**
  - 1. An exam row stores its start time with a zone, and the exam date comes from `examDates` (`packages/db/src/schema.ts` line 612) extended with a zone field (`new`).
  - 2. The countdown from PLN-120 counts to the exam instant, not to a local midnight, so a zone change does not move the exam.
  - 3. The exam screen shows the exam time in its own zone and the same instant in the person's planning zone, labelled.
  - 4. The day the exam falls on in the person's zone is shown separately when the two zones put it on different days.
  - 5. A plan generated for the exam uses the exam instant as its horizon, so the last study day is the day before the exam in the person's own zone.
  - 6. A reminder for the exam fires at a time computed in the person's zone and states the exam's zone in its body.
  - 7. An exam with no zone stated is treated as the planning zone and the screen says the zone was not stated.
  - 8. A test sets an exam in Asia/Tokyo for a person in Africa/Cairo and asserts the countdown target instant and both displayed times.
- **Data:** `exam_dates.timezone` (`new` column).
- **API and events:** `POST /api/exams` with a zone. Events: `exam.zone.set` (`new`).
- **UI:** exam screen with both times and the day line.
- **Repo placement:** Real: `listExamDates` and `createExamDate` in `packages/db/src/repos/exam-dates.ts`. Not built: any timezone or offset in `packages/core/src/exam-prep/`, so the cross-zone display rule has no code.
- **Dependencies:** PLN-120, PLN-270.
- **Acceptance:**
  - [ ] The countdown targets the exam instant, not a local midnight.
  - [ ] Both times are shown and labelled.
  - [ ] A different-day case is stated.
  - [ ] An unstated zone is labelled as such.
- **Test plan:** the Tokyo and Cairo case; a different-day case; an unstated-zone case.
- **Sources:** the `examDates` table is read from `packages/db/src/schema.ts` line 612; the countdown is PLN-120.
- **Baseline:** `[x]` exam dates exist without a zone. `[ ]` no zone field and no dual-time display.
- **Arabic and RTL:** Both times mirror and each zone label is a city name in the interface language; the countdown numerals follow the user's choice.

### PLN-273 Reminders across a zone change

- **Parent / sub-features:** PLN-270, REL-1602.
- **What it does:** A reminder set for 8 in the morning stays at 8 in the morning in the planning zone after travel, and quiet hours follow the same zone.
- **Rules and edge cases:**
  - 1. A reminder time is stored as a wall-clock time with the planning zone, not as a fixed instant.
  - 2. Quiet hours use `isQuietHours` with the planning zone, so a person who travels keeps their own night protected.
  - 3. Do not disturb presets from `DND_PRESETS` are instants, so a preset set before a flight expires at the same real moment, and the app states that.
  - 4. The daily notification cap counts against the local day from `localDayBoundsIso` in the planning zone, so a flight cannot produce two days of cap.
  - 5. A reminder that would fall inside quiet hours after a zone change is suppressed with the reason from REL-1602, not moved silently.
  - 6. The settings screen states the zone the reminder times use, beside the times.
  - 7. A person who switches the planning zone sees their reminder times unchanged as wall-clock times, and the screen says the underlying instants moved.
  - 8. A test sets a reminder at 08:00 in Cairo, switches to London, and asserts the reminder still reads 08:00 and fires at the London instant.
- **Data:** reminder times keep a wall-clock field and the zone (`new`).
- **API and events:** none new beyond the settings shape.
- **UI:** reminder settings with the zone line.
- **Repo placement:** `DND_PRESETS`, `isQuietHours` and `localDayBoundsIso` in `packages/core/src/notification-center/index.ts`.
- **Dependencies:** PLN-270, REL-1602, PLN-141.
- **Acceptance:**
  - [ ] Reminder times are wall-clock times in the planning zone.
  - [ ] Quiet hours follow the planning zone.
  - [ ] The cap counts the planning zone's local day.
  - [ ] A suppressed reminder states its reason.
- **Test plan:** the Cairo to London reminder case; a cap-across-flight test; a quiet-hours-after-change test.
- **Sources:** `isQuietHours` is read from `packages/core/src/reminders/index.ts`; `DND_PRESETS` and `localDayBoundsIso` are read from `packages/core/src/notification-center/index.ts`.
- **Baseline:** `[x]` quiet hours, presets and the cap exist. `[ ]` no zone-aware reminder rule.
- **Arabic and RTL:** Times follow the user's 12 or 24 hour choice and the zone line is a city name in the interface language.

### PLN-274 A study plan that spans a flight

- **Parent / sub-features:** PLN-271, PLN-122.
- **What it does:** A plan with study days either side of a long flight keeps its shape, and the app marks the days it cannot plan for instead of filling them.
- **Rules and edge cases:**
  - 1. A person can mark a period as unavailable (travel, holiday), and the plan treats those days as having no capacity.
  - 2. A marked period is stated in the plan as a range with its dates, and the plan's daily load rises on the remaining days only up to the per-day ceiling.
  - 3. If the remaining capacity cannot meet the plan, the app shows the shortfall in cards and days, per PLN-264, rather than planning into the marked days.
  - 4. Marking a period does not delete blocks already on those days; it marks them as outside the plan and the person decides whether to move them.
  - 5. A marked period that spans a zone change keeps its dates in the planning zone, and the plan states that.
  - 6. Removing the mark restores the original plan shape where the records still exist, and the app says what was restored.
  - 7. The mark is not a leave of absence from a course and changes no completion rule.
  - 8. A test marks five days inside a ten day plan and asserts no blocks are scheduled on those days and the shortfall is stated.
- **Data:** `plan_unavailable` (`new`): id, plan_id, from_date, to_date, reason_code.
- **API and events:** `POST /api/plans/:id/unavailable`. Events: `plan.unavailable.set`, `plan.unavailable.cleared` (`new`).
- **UI:** unavailable period control on the plan screen.
- **Repo placement:** `packages/core/src/planner/availability.ts` (`new`).
- **Dependencies:** PLN-271, PLN-122, PLN-264.
- **Acceptance:**
  - [ ] No block is scheduled inside a marked period.
  - [ ] A shortfall is stated rather than planned into the marked days.
  - [ ] Existing blocks are marked, not deleted.
  - [ ] Clearing the mark states what was restored.
- **Test plan:** the five-in-ten case; a shortfall case; a clear-and-restore test.
- **Sources:** our design; the plan bounds are read from `packages/core/src/exam-prep/model.ts` and the horizon rule is PLN-264.
- **Baseline:** `[ ]` no availability model.
- **Arabic and RTL:** The range is shown in the user's date format and the screen mirrors.

### PLN-275 Two devices in two zones

- **Parent / sub-features:** PLN-270, PLN-212.
- **What it does:** A phone in one zone and a laptop in another agree about which day it is, because both use the planning zone and not their own.
- **Rules and edge cases:**
  - 1. Both devices read the planning zone from the account, so the day boundary is the same on each.
  - 2. A record created on a device uses the planning zone offset at creation, not the device offset, and the device offset is stored beside it for diagnosis.
  - 3. The offline queue from PLN-212 syncs records with their own timestamps and offsets, and the receiving device does not rewrite them.
  - 4. The app shows a line when the device zone differs from the planning zone, so a person understands why the app's day differs from their phone's clock.
  - 5. A conflict between two devices about the same day's target is resolved by the plan record, not by the last device to sync.
  - 6. The day key is computed the same way on both devices for the same instant, and a test asserts identical keys from two offsets.
  - 7. A device with a wrong clock is detected by a stated drift bound (`proposal`: 5 minutes against the server time) and warned, without blocking work.
  - 8. No record is created twice because two devices computed different day keys; the record identity is the record id, not the day key.
- **Data:** `records.device_offset_minutes` (`new` column).
- **API and events:** none new beyond the record shape.
- **UI:** the device-versus-planning zone line.
- **Repo placement:** Real: `localDayKey` in `packages/core/src/notification-center/index.ts`, `packages/core/src/planning-zones/index.ts` and `packages/core/src/streaks.ts`. Not built: a device offset field (no `deviceOffset` anywhere), so the two-device rule has no data.
- **Dependencies:** PLN-270, PLN-212.
- **Acceptance:**
  - [ ] Both devices use the planning zone for day keys.
  - [ ] Records keep their own offset through sync.
  - [ ] The device-zone line appears when the two differ.
  - [ ] A clock drift warning exists and blocks nothing.
- **Test plan:** a two-offset day-key equality test; an offline sync test; a drift warning test.
- **Sources:** the offline queue rules are PLN-212 and the day key is `localDayKey` in `packages/core/src/streaks.ts`.
- **Baseline:** `[x]` the offline queue exists. `[ ]` no planning-zone rule across devices.
- **Arabic and RTL:** The warning line mirrors and names both zones as city names.

### PLN-276 A daylight-saving hour, and the reminder inside it

- **Parent / sub-features:** PLN-271, PLN-273.
- **What it does:** When a zone moves its clocks, a reminder set inside the missing or repeated hour is handled in a stated way rather than vanishing or firing twice.
- **Rules and edge cases:**
  - 1. A reminder at a wall-clock time that does not exist on a given day fires at the first valid time after it, and the app states that on the day.
  - 2. A reminder in a repeated hour fires once, at its first occurrence, and never twice.
  - 3. Quiet hours that span the transition keep their wall-clock boundaries and therefore a shorter or longer protected period, which the app states.
  - 4. A streak day that is 23 or 25 hours long still counts once, per PLN-271.
  - 5. An exam whose zone transitions on the exam day is displayed with its zone's offset at the exam instant, not the offset at midnight.
  - 6. The transition dates for the planning zone are shown in the settings screen for the current year, so a person can see them.
  - 7. Africa/Cairo's own transition dates are included in the tests, and so are a European zone's, because those are the two zones this user is most likely to use.
  - 8. A test runs a reminder across a spring-forward and an autumn-back date in both zones and asserts one fire each.
- **Data:** no new table.
- **API and events:** none.
- **UI:** the transition note on the affected day and the dates in settings.
- **Repo placement:** `packages/core/src/planner/dst.ts` (`new`).
- **Dependencies:** PLN-271, PLN-273.
- **Acceptance:**
  - [ ] A missing wall-clock time fires at the first valid time and is stated.
  - [ ] A repeated hour fires once.
  - [ ] The year's transition dates are shown in settings.
  - [ ] Both named zones are covered by tests.
- **Test plan:** spring-forward and autumn-back tests in Africa/Cairo and Europe/London; a quiet-hours transition test.
- **Sources:** the quiet hours rule is `isQuietHours` in `packages/core/src/reminders/index.ts`; the day key is `localDayKey` in `packages/core/src/streaks.ts`.
- **Baseline:** `[~]` built in core: `packages/core/src/planner/dst.ts` (`resolveWall` naming `exact`, `gap` or `repeated` for a wall time, `reminderFires` firing a missing time at the jump instant and a repeated one once, `zonedDayLength`, `quietWindowLength`, `offsetLabel`, `examOffsetAt`, `zoneTransitions`, `transitionDayNote`), tested for Africa/Cairo and Europe/London in `packages/core/tests/planner-dst.test.ts`, with the same rules carried into the export's `VTIMEZONE` in `planner/ics.ts`. Not built: the transition dates in the settings screen (rule 6) and the day note on the planner screen; nothing calls `transitionDayNote` from a surface yet.
- **Arabic and RTL:** The note and the transition dates mirror; dates use the user's format.

### PLN-277 What the app cannot know about where you are

- **Parent / sub-features:** PLN-270, PLN-276.
- **What it does:** The app states that it uses the planning zone and the device clock, that it does not track location for planning, and what that means on a day that does not match the phone.
- **Rules and edge cases:**
  - 1. The statement lists what the app uses: the planning zone setting, the device clock, and the offset stored with each record.
  - 2. It states that the app does not use location to decide the study day and does not ask for location for that purpose.
  - 3. It states that a wrong device clock can make a record land on a neighbouring day, and that the drift warning exists for that reason.
  - 4. It states that a person who travels without changing the planning zone will see the app's day differ from the local calendar.
  - 5. Each limit names what the person can do instead: change the planning zone, or correct a record through PLN-255.
  - 6. The statement sits in the time zone section of settings and is linked from the planner's zone line.
  - 7. It is reviewed when a zone-related feature ships, and the review is a checklist item.
  - 8. A test asserts every limit line has its paired line.
- **Data:** none.
- **API and events:** none.
- **UI:** the limits block in the time zone settings section.
- **Repo placement:** `packages/core/src/planner/timezone-limits.ts` (`new`) holding the text keys.
- **Dependencies:** PLN-270, PLN-275.
- **Acceptance:**
  - [ ] The four limits are stated.
  - [ ] Every limit has a paired action line.
  - [ ] The block is linked from the planner zone line.
  - [ ] A test enforces the pairing.
- **Test plan:** a text-key pairing test; a link presence test.
- **Sources:** our design; the honesty stance matches the limits entries in SOC-1508 and REL-1708.
- **Baseline:** `[ ]` no limits statement.
- **Arabic and RTL:** The block is written in both languages by a person and mirrors; the link text is a full phrase.
