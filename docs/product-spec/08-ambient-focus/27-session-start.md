# 08.27 Ambient focus: starting a session

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-session.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/app/planner/page.tsx` and `packages/core/src/circadian/`. Everything below is our design unless a Sources line says otherwise.

### AMB-2700 The start screen states what will happen

- **Parent / sub-features:** child of AMB-500, children AMB-2700.1 (summary), AMB-2700.2 (edits), AMB-2700.3 (limits)
- **What it does:** Before a session starts, one screen states its length, scene, sound, break rhythm and what will be recorded, so nothing about the next hour is a surprise.
- **Rules and edge cases:**
  - 1. The summary lists: planned length, scene, soundscape and volume, break interval, and whether records and notes will be kept.
  - 2. Every line in the summary is editable in place; nothing requires a trip to settings.
  - 3. The summary reflects the last used choices for this mode, so a repeat session is one action.
  - 4. A change made here applies to this session only unless the user chooses to save it as the mode's default.
  - 5. The start action is the primary control and is reachable by keyboard as the first focusable element.
  - 6. The screen never starts a session on its own, on a timer or on a wake, without the user acting.
  - 7. The summary line about records uses plain words, not the word tracking, and states exactly what is kept (AMB-900).
- **Data:** session draft settings.
- **API and events:** none.
- **UI:** start screen with editable summary lines.
- **Repo placement:** focus page start view.
- **Dependencies:** AMB-500, AMB-2505.
- **Acceptance:**
  - [ ] Five summary lines.
  - [ ] Each editable in place.
  - [ ] Start is the first focusable control.
  - [ ] Never auto starts.
- **Test plan:** UI (edit each line), a11y (focus order), unit (session only vs default).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/start-summary.ts` holds the five summary lines in order (length, scene, sound, breaks, records), each editable in place, the session-only versus saved-default edit scope, start as the first focusable control and the refusal of any automatic start; `SessionDraft.keepRecords` in `focus/session.ts` already carried the record choice; the start page itself is not built.
- **Arabic and RTL:** Summary labels translated; the screen mirrors; durations use locale digits.

### AMB-2701 The countdown before the sound begins

- **Parent / sub-features:** child of AMB-2700, children AMB-2701.1 (length), AMB-2701.2 (skip), AMB-2701.3 (sound)
- **What it does:** Gives an optional few seconds between pressing start and the session beginning, so a user can put the phone down or settle before the timer runs.
- **Rules and edge cases:**
  - 1. The countdown is off by default, and can be set to 3, 5 or 10 seconds.
  - 2. Any key or tap during the countdown starts the session immediately.
  - 3. The countdown never plays a sound unless the user chose a countdown chime, which is a separate toggle.
  - 4. The timer does not run during the countdown, and the countdown time is not part of the session.
  - 5. The countdown is announced to a screen reader as a live count when it is on.
  - 6. Leaving the screen during the countdown cancels the start with no session created.
  - 7. The countdown cannot be longer than 10 seconds, so it never becomes a waiting screen.
- **Data:** countdown length preference.
- **API and events:** none.
- **UI:** a countdown overlay with skip.
- **Repo placement:** focus page start view.
- **Dependencies:** AMB-2700.
- **Acceptance:**
  - [ ] Off by default, three lengths.
  - [ ] Any input starts immediately.
  - [ ] Timer not running during countdown.
  - [ ] Cancelled on leaving.
- **Test plan:** UI (each length), a11y (live count), unit (no session created on cancel).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/countdown.ts` holds the three offered lengths with off as the default, any input starting the session immediately, the timer held during the countdown, the cancel that creates no session, the optional chime, the live announcement and the ten second ceiling; `focus/session.ts` already held the countdown option list; the overlay is not built.
- **Arabic and RTL:** The count is announced in the user's language; numerals follow locale digits.

### AMB-2702 Starting from a planner block

- **Parent / sub-features:** child of AMB-2700, children AMB-2702.1 (handoff), AMB-2702.2 (prefill), AMB-2702.3 (return)
- **What it does:** Starts a session directly from a planned block, carrying its subject and length, so the plan and the session are the same thing rather than two records.
- **Rules and edge cases:**
  - 1. A planner block with a subject and a length opens the start screen with both prefilled.
  - 2. The subject is shown on the start screen and can be changed for this session without editing the plan.
  - 3. Starting from a block marks the block as started; finishing the session marks it done only when the session reached at least half the planned length.
  - 4. A session that ends early leaves the block started, with the actual time recorded on it.
  - 5. The start screen shows the block's planned time window when the block is scheduled for later today, and warns once when starting outside that window.
  - 6. The return from a session to the planner is one action, and the block is visible with its outcome.
  - 7. A deleted planner block does not cancel a running session; the session keeps the subject as text.
- **Data:** planner block reference, started and done states.
- **API and events:** block state change.
- **UI:** start from block action, block outcome line.
- **Repo placement:** planner, focus page.
- **Dependencies:** AMB-2700, AMB-1800.
- **Acceptance:**
  - [ ] Subject and length prefilled.
  - [ ] Done only at half the planned length.
  - [ ] Outside window warning once.
  - [ ] Deleted block keeps the subject as text.
- **Test plan:** integration (plan, start, finish, check the block), unit (half length rule).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/planner-handoff.ts` holds the subject and length prefill, the started and done block states with the half-length rule and the real time recorded, the single outside-window warning and the subject kept as text after a block is deleted; the planner page handoff is not built.
- **Arabic and RTL:** Subject keeps its own direction; the outcome line is translated.

### AMB-2703 Starting in a room or with a partner

- **Parent / sub-features:** child of AMB-2700, children AMB-2703.1 (room start), AMB-2703.2 (sync), AMB-2703.3 (limits)
- **What it does:** Lets a session start together with other people while keeping each person's scene, sound and breaks their own.
- **Rules and edge cases:**
  - 1. A room start shares only the planned length and the start moment; nothing else is shared.
  - 2. Each participant's scene, soundscape, volume and break rhythm stay local (AMB-2404, AMB-2503).
  - 3. The start is synchronised to the second when everyone is ready, with a 3 second count that each device renders in its own language.
  - 4. A participant who joins late starts their own session at the moment they join, and the room shows their own start time, not the room's.
  - 5. Nobody can start a session on another person's device; each person confirms on their own device.
  - 6. The room start never creates a session for someone who did not confirm.
  - 7. Leaving the room does not end a session; the session continues locally.
- **Data:** room start request, per device confirmation.
- **API and events:** room start event.
- **UI:** a ready state and a shared count, per device.
- **Repo placement:** room client, focus page.
- **Dependencies:** AMB-2700, AMB-1200.
- **Acceptance:**
  - [ ] Only length and start moment shared.
  - [ ] Per device confirmation required.
  - [ ] Late joiners start at their own moment.
  - [ ] Leaving the room keeps the session.
- **Test plan:** manual script (two devices, one joins late), payload inspection (only length and start time).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/room-start.ts` holds the payload of planned length and start moment only, the per-device ready check, the three second count, the late joiner's own start moment, the refusal of a session for a device that did not confirm and the session kept when the room is left; the room client is not built.
- **Arabic and RTL:** Count text translated per device; no shared artwork carries words.

### AMB-2704 Starting when the environment is not ready

- **Parent / sub-features:** child of AMB-2700, children AMB-2704.1 (audio), AMB-2704.2 (network), AMB-2704.3 (offline)
- **What it does:** Settles what happens when sound cannot play, the network is down or the workspace data has not loaded, so a start never fails silently.
- **Rules and edge cases:**
  - 1. If audio cannot start because the browser requires a gesture, the start action itself is the gesture and audio begins with it.
  - 2. If audio still fails, the session starts silently with a note naming the reason and a retry action.
  - 3. If the network is down, the session starts from local state and the start screen says records will sync later.
  - 4. If the planner data has not loaded, starting from a block is disabled with a loading state, and a plain session start remains available.
  - 5. A failed scene load falls back to the default scene and says so, rather than showing a blank screen.
  - 6. No condition blocks a session start except a missing user action.
  - 7. Every degraded start is recorded in the session record as a note, not as an error.
- **Data:** start diagnostics per session.
- **API and events:** none.
- **UI:** notes and retry actions on the start screen.
- **Repo placement:** focus page, audio engine.
- **Dependencies:** AMB-2700, AMB-2000.
- **Acceptance:**
  - [ ] Silent start with a reason and retry.
  - [ ] Offline start from local state.
  - [ ] Scene fallback stated.
  - [ ] Degraded start noted in the record.
- **Test plan:** offline test, manual script (blocked audio), unit (fallback scene).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/degraded-start.ts` holds the silent start with a reason and a retry, the offline start that says it will sync later, the default scene fallback, the plain start that stays available while the plan loads, and the degraded start recorded as a note; the start page notes and retry controls are not built.
- **Arabic and RTL:** Notes and retry labels translated; the screen mirrors.

### AMB-2705 Starting the same session again

- **Parent / sub-features:** child of AMB-2700, children AMB-2705.1 (repeat), AMB-2705.2 (presets), AMB-2705.3 (limits)
- **What it does:** Makes repeating a session one action, using the last session of that mode or a saved preset, without re-answering the start screen.
- **Rules and edge cases:**
  - 1. A repeat action starts a session with the last session's settings for that mode.
  - 2. A saved preset can be started from the start screen by name, and the preset's settings are shown before starting.
  - 3. Repeating never copies a subject from a previous session; the subject is asked for only when the mode requires one.
  - 4. Up to 10 presets can be saved, and saving an 11th requires removing one first.
  - 5. A preset stores length, scene, sound, volume, break rhythm and countdown, and nothing about records.
  - 6. Editing a preset never changes a running session.
  - 7. Deleting a preset asks once, and a deleted preset cannot be recovered, which the dialog says.
- **Data:** last session settings per mode, presets.
- **API and events:** none.
- **UI:** repeat action and a preset list.
- **Repo placement:** focus page, settings.
- **Dependencies:** AMB-2700, AMB-2505.
- **Acceptance:**
  - [ ] Repeat uses last settings for the mode.
  - [ ] Preset settings shown before start.
  - [ ] 10 preset cap.
  - [ ] Deletion is final and says so.
- **Test plan:** UI (repeat, preset start), unit (cap and deletion).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/focus/session.ts` already holds the ten preset cap, `addPreset` and `repeatDraft` with the subject never copied; a preset picker, the preset edit and the final delete confirmation are not built.
- **Arabic and RTL:** Preset names are user text and keep their direction; labels translated.

### AMB-2706 Starting is never a commitment

- **Parent / sub-features:** child of AMB-2700, children AMB-2706.1 (cancelling), AMB-2706.2 (records), AMB-2706.3 (no penalty)
- **What it does:** States that a started session can be discarded with no record, no streak loss and no notice to anyone, so starting is cheap.
- **Rules and edge cases:**
  - 1. Any session can be discarded from the session view in one action, with no confirmation below 2 minutes.
  - 2. A discarded session leaves no record, no note and no planner change.
  - 3. No streak, score or counter is affected by discarding, and there is no streak feature to affect.
  - 4. Discarding in a room leaves the room, with the room told only that the person left, not why.
  - 5. A discarded session's notes are kept as unattached notes, since they are the user's writing (AMB-2602).
  - 6. The discard action is available during a focus lock block only when the block is not strict (AMB-1302).
  - 7. Nothing about discarded sessions is counted anywhere, including in aggregate statistics.
- **Data:** none kept on discard, apart from unattached notes.
- **API and events:** none.
- **UI:** discard action in the session menu.
- **Repo placement:** focus page, session state.
- **Dependencies:** AMB-2700, AMB-1600.
- **Acceptance:**
  - [ ] One action discard, no confirmation under 2 minutes.
  - [ ] No record or planner change.
  - [ ] Notes kept as unattached.
  - [ ] Nothing counted.
- **Test plan:** integration (discard and check records and planner), unit (strict block path).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/start/discard.ts` holds the one action discard with no confirmation below two minutes, the empty record and planner change, the notes kept as unattached, the room message that says only that the person left and the refusal while a strict focus lock block runs; the session menu is not built.
- **Arabic and RTL:** Discard labels translated; the room message is translated and says only that the person left.
