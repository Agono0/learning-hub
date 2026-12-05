# 08.25 Ambient focus: breaks and movement

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-breaks-movement.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `packages/core/src/circadian/` and `apps/web/src/lib/audio-engine.ts`. Everything below is our design unless a Sources line says otherwise. Nothing here measures a body, a posture or a health outcome; it only times reminders the user asked for.

### AMB-2500 A break the session actually takes

- **Parent / sub-features:** child of AMB-500, children AMB-2500.1 (timing), AMB-2500.2 (state), AMB-2500.3 (resume)
- **What it does:** A session can be set to pause itself at an interval the user chose, dim the ambient scene and stop the timer, so a break is a real state rather than a notification the user ignores.
- **Rules and edge cases:**
  - 1. The interval is chosen up front from 20, 30, 45, 60 or 90 minutes, or off.
  - 2. On a break the focus timer pauses, the scene dims to a break scene, and the soundscape either continues quietly or stops, per the user's choice.
  - 3. The break length is chosen from 3, 5 or 10 minutes, or open ended with the user resuming by hand.
  - 4. A break never ends on its own without telling the user; a countdown is shown when the length is fixed.
  - 5. Resuming returns to the exact timer position and the previous scene, with the same 400 ms audio ramp (AMB-2401).
  - 6. A break taken during a session counts as part of the session for records, with break time recorded separately (AMB-900).
  - 7. Turning breaks off mid session takes effect at the next boundary, never retroactively.
- **Data:** break interval, break length, break time per session.
- **API and events:** none.
- **UI:** break scene with countdown and a resume action.
- **Repo placement:** focus page, session state.
- **Dependencies:** AMB-500, AMB-900.
- **Acceptance:**
  - [ ] Timer pauses on break.
  - [ ] Break time recorded separately.
  - [ ] Resume restores position and scene.
  - [ ] Disabling applies at the next boundary.
- **Test plan:** integration (run a short session with a break), unit (timer accounting).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/break-state.ts` holds the interval choices (20, 30, 45, 60, 90 or off), the length choices (3, 5, 10 or open ended), the paused timer and dimmed break scene with the soundscape quiet or stopped, the countdown on a fixed break, the resume to the exact position and previous scene with the 400 ms ramp, break time recorded apart from session time, and a disable taking effect at the next boundary; `apps/web/app/focus/page.tsx` still runs only a timer and the break scene is not built.
- **Arabic and RTL:** The countdown uses locale digits (DSG-1703); the break scene is mirrored.

### AMB-2501 The nudge, and how quiet it is

- **Parent / sub-features:** child of AMB-2500, children AMB-2501.1 (forms), AMB-2501.2 (no nagging), AMB-2501.3 (snooze)
- **What it does:** A break reminder appears in the calmest form that still works for the user: a chime, a scene change, a small banner, or nothing at all.
- **Rules and edge cases:**
  - 1. Four forms the user can choose: chime only, scene change only, small banner, or both chime and banner.
  - 2. The default is a scene change with no chime, so a reminder never interrupts a quiet room by sound.
  - 3. A reminder is shown once per boundary. It never repeats or escalates if ignored.
  - 4. If the user ignores the reminder and keeps working, the app does not raise a second one until the next boundary, and never changes the scene again.
  - 5. Snooze offers 5 minutes once per boundary; a second snooze on the same boundary is not offered.
  - 6. A reminder is announced to a screen reader once, politely, and the banner is dismissible by keyboard.
  - 7. Reminders never appear during a focus lock block that the user set as strict (AMB-1302), where the block itself already enforces the pause.
- **Data:** reminder form per user.
- **API and events:** none.
- **UI:** banner, scene change, chime.
- **Repo placement:** focus page, notification layer.
- **Dependencies:** AMB-2500, AMB-1903.
- **Acceptance:**
  - [ ] Four forms.
  - [ ] Default is silent.
  - [ ] No repeats or escalation.
  - [ ] Announced politely.
- **Test plan:** UI (each form), a11y (announcement), manual script (ignore a reminder).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/nudge.ts` holds the four forms, the scene change default with no chime, one reminder per boundary that never repeats or escalates when ignored, one five minute snooze per boundary, the single polite screen reader announcement with a keyboard dismissible banner, and no reminder under a strict lock; the banner and chime surfaces are not built.
- **Arabic and RTL:** Banner text translated and mirrored; the chime is language neutral.

### AMB-2502 Movement prompts the user opted into

- **Parent / sub-features:** child of AMB-2500, children AMB-2502.1 (opt in), AMB-2502.2 (content), AMB-2502.3 (no inference)
- **What it does:** Off by default, a break can suggest a short movement or stretch with one plain sentence, never a routine and never a claim about the body.
- **Rules and edge cases:**
  - 1. Off by default and enabled only by the user in break settings.
  - 2. A prompt is one sentence naming a simple action, such as standing up or looking across the room.
  - 3. Prompts rotate from a fixed list of 20 and never repeat twice in a row.
  - 4. No prompt mentions calories, weight, posture correction, pain, injury or any health outcome.
  - 5. No prompt assumes ability; every prompt has a seated alternative shown alongside it.
  - 6. Prompts are never timed, scored, tracked or counted, and no completion is recorded.
  - 7. The app never infers a need for movement from location, language, activity or device sensors.
- **Data:** the fixed prompt list and the enabled flag.
- **API and events:** none.
- **UI:** one line on the break scene.
- **Repo placement:** focus page, strings file.
- **Dependencies:** AMB-2500.
- **Acceptance:**
  - [ ] Off by default.
  - [ ] Seated alternative on every prompt.
  - [ ] No health or ability assumptions.
  - [ ] Nothing tracked.
- **Test plan:** copy review against the prohibited terms list, unit (rotation without repeats).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/movement.ts` holds prompts off by default, a fixed list of 20 with no immediate repeat, the prohibited terms check (calories, weight, posture, pain, injury, health, burn, strain), the required seated alternative on every prompt, nothing timed, scored or counted, and no inference from location, language, activity or sensors; the prompt line on the break scene and the 20 translated sentences are not built.
- **Arabic and RTL:** All 20 prompts and their alternatives are translated, not transliterated; each is a standalone sentence.

### AMB-2503 Breaks in rooms and on shared displays

- **Parent / sub-features:** child of AMB-2500, children AMB-2503.1 (rooms), AMB-2503.2 (shared display), AMB-2503.3 (privacy)
- **What it does:** In a room or on a shared screen, a break is per person and is never announced to anyone else, so stepping away is not visible to the group.
- **Rules and edge cases:**
  - 1. Each participant's break timer runs on their own device and their break is not shown in the room.
  - 2. The room scene does not change when one participant takes a break.
  - 3. On a shared display the break scene appears only if the display is the one running the session, and it carries no personal text.
  - 4. A shared display break scene shows the session's neutral break art and nothing about the person.
  - 5. A room host cannot set or see anyone's break settings.
  - 6. A participant who leaves on a break stays in the room unless they leave it.
  - 7. Break state is never sent to the room service.
- **Data:** local break state only.
- **API and events:** none.
- **UI:** break scene on the device that runs the session.
- **Repo placement:** room client, focus page.
- **Dependencies:** AMB-2500, AMB-2200.
- **Acceptance:**
  - [ ] Break is per device.
  - [ ] Room scene unchanged.
  - [ ] Shared display carries no personal text.
  - [ ] Nothing sent to the room service.
- **Test plan:** manual script (two devices in a room), payload inspection.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/room-breaks.ts` holds the per device break timer, the room scene unchanged by one participant's break, the shared display break scene only when that display runs the session and carrying neutral art with no personal text, a host neither setting nor seeing break settings, a participant staying in the room during a break, and an empty payload to the room service; the room client is not built.
- **Arabic and RTL:** Shared display break art is language free; any label is translated.

### AMB-2504 Breaks that fall across a session end

- **Parent / sub-features:** child of AMB-2500, children AMB-2504.1 (boundary), AMB-2504.2 (record), AMB-2504.3 (limits)
- **What it does:** Settles what happens when a break is due at the same moment the session is ending or the user is leaving, so nothing is lost and nothing double counts.
- **Rules and edge cases:**
  - 1. If the session ends during a break, the break is closed at the end time and the session ends normally.
  - 2. If a break is due within 2 minutes of the planned end, the break is skipped and the session ends, with no reminder.
  - 3. A break that runs past the planned end extends the session by the break length only if the user chose an open ended break; a fixed length break never extends it.
  - 4. Break time is capped at 40 percent of session time in records, so a long idle break does not distort the session length; the excess is recorded as away time.
  - 5. A break interrupted by the app closing is closed at the last recorded moment, not at reopen.
  - 6. Ending a session during a break asks once whether to keep the session or discard it.
  - 7. A skipped break is not recorded as a missed break anywhere.
- **Data:** break intervals, away time, session end.
- **API and events:** none.
- **UI:** one confirmation when ending during a break.
- **Repo placement:** session state, session records.
- **Dependencies:** AMB-2500, AMB-1600.
- **Acceptance:**
  - [ ] Boundary within 2 minutes skips the break.
  - [ ] Break capped at 40 percent in records.
  - [ ] App close closes the break at the last moment.
  - [ ] Nothing recorded as missed.
- **Test plan:** unit (boundary cases), integration (end during a break).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/break-boundary.ts` holds the 2 minute boundary that skips a break with no reminder, the break closed at the session end time with the session ending normally, extension only for an open ended break, break time capped at 40 percent of session time with the excess recorded as away time, a break closed at the last recorded moment after an app close, one question when ending during a break, and no missed break recorded anywhere; the session record write path is not built.
- **Arabic and RTL:** The confirmation is translated; numbers locale formatted.

### AMB-2505 Break settings and their defaults

- **Parent / sub-features:** child of AMB-2500, children AMB-2505.1 (defaults), AMB-2505.2 (per mode), AMB-2505.3 (reset)
- **What it does:** Keeps break settings in one place with honest defaults, and lets a different rhythm apply per session mode without surprise.
- **Rules and edge cases:**
  - 1. Defaults: breaks on, 45 minutes, 5 minute length, scene change reminder, movement prompts off.
  - 2. Settings can differ per session mode (study, work, reading), and the mode's settings are shown when the mode starts.
  - 3. Changing a mode's settings never changes another mode's settings.
  - 4. The session start screen shows the interval and length that will apply, in one line.
  - 5. A reset returns every mode to the defaults and asks once before doing it.
  - 6. Settings are per device and local; there is no sync of break rhythm across devices.
  - 7. A mode with breaks off shows "no breaks" on the start screen rather than nothing, so the absence is visible.
- **Data:** per mode break settings, local.
- **API and events:** none.
- **UI:** break settings section, one line summary on the start screen.
- **Repo placement:** focus page, settings.
- **Dependencies:** AMB-2500, AMB-1200.
- **Acceptance:**
  - [ ] Stated defaults.
  - [ ] Per mode isolation.
  - [ ] Summary line on start.
  - [ ] Reset confirmed once.
- **Test plan:** unit (settings isolation), UI (start screen summary).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/break-settings.ts` holds the stated defaults (on, 45 minutes, 5 minute length, scene change reminder, movement prompts off), per mode settings that never change another mode, the one line summary on the start screen with "No breaks." said out loud, a reset that asks once, and local only settings with no cross device sync; the settings screen is not built.
- **Arabic and RTL:** Settings labels translated; the summary line mirrors correctly with numbers embedded.

### AMB-2506 What break features never claim

- **Parent / sub-features:** child of AMB-2500, children AMB-2506.1 (no claims), AMB-2506.2 (wording), AMB-2506.3 (review)
- **What it does:** States plainly that breaks are a timing feature, not a health measure, and keeps the app out of medical or productivity-guilt territory.
- **Rules and edge cases:**
  - 1. The app never claims that breaks improve focus, prevent strain, or are medically advised.
  - 2. No copy describes a user as having worked too long, being overdue, or failing a routine.
  - 3. Break statistics, when shown, are neutral counts of time, with no score or streak.
  - 4. The help text says the user sets the rhythm and the app only keeps time.
  - 5. No notification uses urgency words or a count of missed breaks.
  - 6. Wording is checked by the same prohibited terms test used for accessibility statements (MKT-1306 rules applied locally).
  - 7. Nothing about breaks is used to compute any other metric in the app.
- **Data:** help text.
- **API and events:** none.
- **UI:** two sentences in break settings, neutral stats.
- **Repo placement:** settings, strings file.
- **Dependencies:** AMB-2500, AMB-900.
- **Acceptance:**
  - [ ] No health or productivity claims.
  - [ ] No guilt wording.
  - [ ] No streak or score.
  - [ ] Breaks excluded from other metrics.
- **Test plan:** copy review, unit (wording test), review (metric dependencies).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/breaks/break-statement.ts` holds the prohibited claims list, no copy describing the user as failing anything, neutral time counts with no score and no streak, the sentence that the user sets the rhythm, the wording check over the prohibited list, and breaks feeding no other metric; the two sentences in break settings are not built.
- **Arabic and RTL:** The two sentences are translated with the same restraint; no advice is added in translation.
