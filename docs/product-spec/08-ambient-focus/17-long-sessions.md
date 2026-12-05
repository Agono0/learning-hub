# 08.17 Ambient focus: long sessions and overtime

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-day-boundary.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `packages/core/src/focus-soundscape.ts`, `apps/web/app/planner/page.tsx` and the session records described in AMB-900. Everything below is our design unless a Sources line says otherwise.

### AMB-1700 Session length presets and custom lengths

- **Parent / sub-features:** child of AMB-030, children AMB-1700.1 (presets), AMB-1700.2 (custom), AMB-1700.3 (limits)
- **What it does:** Sessions start from a short list of lengths plus one custom length, with a sane upper limit and no pressure to pick the longest.
- **Rules and edge cases:**
  - 1. Presets: 15, 25, 45, 60 and 90 minutes, plus a custom value from 5 to 180 minutes.
  - 2. The last used length is preselected, not the longest.
  - 3. A custom length above 120 minutes shows a one line note about taking a break, shown once per session, never blocking.
  - 4. Length is per session and never changes an existing preset.
  - 5. A scene may carry a length preset (AMB-1200); the scene value wins when the session starts from the scene.
  - 6. Length is stored in minutes and displayed with locale digits; a 90 minute session reads as 1 hour 30 minutes in the summary.
  - 7. Changing the length mid session is not possible; the user ends and starts a new session instead.
- **Data:** session `plannedMinutes`.
- **API and events:** none.
- **UI:** a length row with five presets and a custom field.
- **Repo placement:** session start components, session store.
- **Dependencies:** AMB-030, AMB-1200.
- **Acceptance:**
  - [ ] Last used preselected.
  - [ ] Range 5 to 180 enforced.
  - [ ] Note above 120 shown once.
  - [ ] Length cannot change mid session.
- **Test plan:** UI (presets, custom bounds), unit (locale duration formatting).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/length.ts` holds the five presets with a custom range of 5 to 180, the last used length preselected, the single break note above 120 minutes, the scene's own length winning, the locale length text and the rule that length is fixed once the session runs; `SessionDraft.plannedMinutes` in `focus/session.ts` already carried the length; the picker is not built.
- **Arabic and RTL:** Durations use locale digits and locale unit names; the row mirrors.

### AMB-1701 Overtime after the planned end

- **Parent / sub-features:** child of AMB-1700, children AMB-1701.1 (counting), AMB-1701.2 (display), AMB-1701.3 (limits)
- **What it does:** When the planned time runs out and the user keeps going, the timer counts overtime upward, clearly marked, and the session can be ended at any moment.
- **Rules and edge cases:**
  - 1. At zero the timer switches to counting up with a small "overtime" label, and the chime plays once.
  - 2. Overtime never auto ends the session; the user decides.
  - 3. The wrap up records planned and actual minutes separately.
  - 4. Overtime is capped in display at 999 minutes, after which the timer shows "over 16 hours" and stops counting up.
  - 5. A session left in overtime for more than 60 minutes with no input shows one prompt asking whether to keep going, and does nothing if ignored.
  - 6. Overtime counts toward focus time but the stats screen distinguishes overtime minutes from planned minutes.
  - 7. No message ever implies the user should have stopped earlier.
- **Data:** `plannedMinutes`, `actualMinutes`.
- **API and events:** events `session.overtime.started`.
- **UI:** an overtime label and an upward timer.
- **Repo placement:** session timer component.
- **Dependencies:** AMB-1700, AMB-1600.
- **Acceptance:**
  - [ ] No auto end.
  - [ ] Planned and actual recorded separately.
  - [ ] Display cap handled.
  - [ ] No judgmental copy.
- **Test plan:** unit (timer transition, cap), UI (60 minute idle prompt), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/overtime.ts` holds the countdown that becomes an overtime count with its label, the 999 minute display cap, no automatic end, planned and actual recorded apart, overtime in focus time shown separately, the single prompt after an hour of overtime and idling, and a check that refuses judgemental copy; the timer UI is not built.
- **Arabic and RTL:** The label is translated; the timer mirrors its position, digits use the locale setting.

### AMB-1702 Extending a session

- **Parent / sub-features:** child of AMB-1701, children AMB-1702.1 (extend), AMB-1702.2 (presets), AMB-1702.3 (record)
- **What it does:** Before or after zero the user can extend by a preset amount, and the extension is recorded as part of the same session rather than a new one.
- **Rules and edge cases:**
  - 1. Extension options: 5, 10, 15 and 25 minutes, available from the timer menu at any time during the session.
  - 2. Extending adds to the planned end and updates the overtime boundary without restarting the timer.
  - 3. The session can be extended at most 3 times, and the limit message states the count.
  - 4. Extensions are recorded as a list with times, so the wrap up can show them.
  - 5. Extending during the last minute cancels the end chime and schedules it for the new end.
  - 6. An extension never changes the scene or the task.
  - 7. The total planned length after extensions cannot exceed 180 minutes; the limit message names the cap.
- **Data:** `extensions: {at, minutes}[]`.
- **API and events:** events `session.extended` with minutes.
- **UI:** an extend action with four choices in the timer menu.
- **Repo placement:** session timer component, session store.
- **Dependencies:** AMB-1701.
- **Acceptance:**
  - [ ] Timer never restarts on extend.
  - [ ] Three extension limit enforced.
  - [ ] Chime rescheduled.
  - [ ] Total capped at 180.
- **Test plan:** unit (extension math, chime rescheduling), UI (extend in the last minute).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/extension.ts` holds the four extension amounts, the planned end moved without restarting the timer, the three extension limit with its message, the chime moved to the new end, the list of extensions with their times and the 180 minute total cap; the timer menu is not built.
- **Arabic and RTL:** Choices use locale digits; the menu mirrors.

### AMB-1703 Long session health prompts

- **Parent / sub-features:** child of AMB-1701, children AMB-1703.1 (prompts), AMB-1703.2 (timing), AMB-1703.3 (dismissal)
- **What it does:** In a long session the app offers a break, water or a stretch at gentle intervals, and never nags.
- **Rules and edge cases:**
  - 1. Prompts at 50 minutes and 100 minutes of continuous focus, and no more than twice per session.
  - 2. A prompt is a single line in the wrap up style, not a modal, and disappears after 20 seconds if ignored.
  - 3. Prompts are off by default for sessions under 45 minutes and on by default above that; both states are visible in settings.
  - 4. Any prompt can be turned off permanently from the prompt itself with one click.
  - 5. Prompts never pause the timer and never play a sound beyond the session chime.
  - 6. Prompt text is neutral and contains no health claims, no medical advice and no body shaming.
  - 7. A dismissed prompt is not shown again in the same session.
- **Data:** prompt state per session, global setting.
- **API and events:** none.
- **UI:** a one line prompt with a dismiss and a turn off action.
- **Repo placement:** focus screen, settings.
- **Dependencies:** AMB-1701, AMB-1100.
- **Acceptance:**
  - [ ] At most two prompts per session.
  - [ ] No modal, no sound.
  - [ ] Turn off in one click.
  - [ ] No health claims in copy.
- **Test plan:** UI (a 120 minute session), copy review, manual script (dismiss then continue).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/health-prompts.ts` holds the prompts at 50 and 100 minutes with a two prompt ceiling, the off-by-default rule below 45 minutes, the twenty second life, the one-click permanent off, no sound, no modal and a copy check that refuses health and body talk; the prompt line itself is not built.
- **Arabic and RTL:** Prompts are translated with neutral wording; the line mirrors.

### AMB-1704 Very long sessions and day boundaries

- **Parent / sub-features:** child of AMB-1701, children AMB-1704.1 (midnight), AMB-1704.2 (stats), AMB-1704.3 (time zone)
- **What it does:** A session that crosses midnight is split correctly for daily totals and never double counts, and a time zone change mid session is handled predictably.
- **Rules and edge cases:**
  - 1. Daily totals split the session at local midnight, so minutes land on the day they were spent.
  - 2. The session record keeps one row with the full duration; the split applies to daily aggregates only.
  - 3. A time zone change mid session keeps the original start's zone for the split and notes the change in the record.
  - 4. A daylight saving change is handled by the same rule, with no negative or doubled minutes.
  - 5. The wrap up shows the total, and the daily total note appears only when the session crossed midnight.
  - 6. Splitting never affects streaks, which count the day the session started.
  - 7. A session longer than 8 hours shows a one time note in the journal that the record looks unusually long, with no accusation.
- **Data:** session start and end with zone offsets.
- **API and events:** events `session.ended` with `crossesMidnight`.
- **UI:** a note in the wrap up when the session crossed midnight.
- **Repo placement:** session store, stats aggregation.
- **Dependencies:** AMB-1701, AMB-900.
- **Acceptance:**
  - [ ] Split at local midnight for aggregates.
  - [ ] One session row only.
  - [ ] DST never produces negative minutes.
  - [ ] Streak counts the start day.
- **Test plan:** unit (midnight, DST, zone change), UI (wrap up note).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/day-boundary.ts` holds the split at local midnight for daily totals, the single session row, the start's zone kept for the split, slices that can never be negative, the streak counted on the start day and the one neutral note for a session over eight hours; the aggregates are not wired.
- **Arabic and RTL:** Dates and times use the locale calendar and digits; the note is translated.

### AMB-1705 Pausing for a long time

- **Parent / sub-features:** child of AMB-1701, children AMB-1705.1 (pause), AMB-1705.2 (long pause), AMB-1705.3 (end)
- **What it does:** A paused session stays paused indefinitely without counting time, and a very long pause asks once whether to keep or end the session.
- **Rules and edge cases:**
  - 1. Paused time never counts toward focus minutes, however long it lasts.
  - 2. After 30 minutes paused the app shows one prompt in the session chip asking whether to resume or end.
  - 3. The prompt never ends the session by itself and disappears if ignored.
  - 4. A pause that crosses midnight is recorded with the pause interval in the session record.
  - 5. Resuming after a long pause keeps the remaining time as it was; nothing is forfeited.
  - 6. A paused session that the app finds on next open after more than 12 hours is offered as "end and keep the focused time" with the default being keep.
  - 7. The pause button and the resume button are the same control in the same place, so a paused session is obvious.
- **Data:** pause intervals per session.
- **API and events:** events `session.paused`, `session.resumed`.
- **UI:** one control that toggles and a chip prompt after 30 minutes.
- **Repo placement:** session store, session chip.
- **Dependencies:** AMB-1701, AMB-1604.
- **Acceptance:**
  - [ ] Paused time never counts.
  - [ ] 30 minute prompt is a prompt only.
  - [ ] Nothing forfeited on resume.
  - [ ] Long pause recovery keeps the time by default.
- **Test plan:** unit (pause accounting across midnight), manual script (pause for an hour).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/long-pause.ts` holds paused time that never counts, the thirty minute prompt that ends nothing, the remaining time kept on resume, the twelve hour recovery offer that keeps the focused time by default, the recorded pause interval and the single pause control; the session chip is not built.
- **Arabic and RTL:** Prompt text is translated; the toggle keeps its position and mirrors with the layout.

### AMB-1706 Honest reporting for long sessions

- **Parent / sub-features:** child of AMB-1701, children AMB-1706.1 (stats), AMB-1706.2 (records), AMB-1706.3 (no inflation)
- **What it does:** Long sessions are reported with their real length and never inflate a streak, a total or a record through rounding or duplication.
- **Rules and edge cases:**
  - 1. Totals sum actual focused minutes, rounded down to the minute, with no rounding up per session.
  - 2. A session split at midnight contributes to two days but to one streak day only (the start day).
  - 3. The longest session record uses actual minutes and names the date.
  - 4. Overtime minutes appear in totals but are labelled in the breakdown, never counted twice.
  - 5. Interrupted sessions count their checkpointed minutes once (AMB-1605).
  - 6. A manual edit of a session record is not offered at all, so numbers cannot be inflated by hand.
  - 7. The stats screen states in one line how minutes are counted, so the numbers can be trusted.
- **Data:** aggregate tables only.
- **API and events:** none.
- **UI:** a one line counting note on the stats screen.
- **Repo placement:** stats aggregation.
- **Dependencies:** AMB-1704, AMB-1605.
- **Acceptance:**
  - [ ] No per session rounding up.
  - [ ] Streak counts the start day only.
  - [ ] Overtime never double counted.
  - [ ] No manual editing path exists.
- **Test plan:** unit (aggregation fixtures across midnight and overtime), UI (counting note).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/long/honest-reporting.ts` holds the floored per session minutes, the totals summed from floors, two days but one streak day for a midnight crossing, the longest session with its date, overtime counted once, the interrupted contribution counted once, no manual edit path and the one line statement of how minutes are counted; the stats screen is not built.
- **Arabic and RTL:** The note is translated; totals use locale digits and grouping.
