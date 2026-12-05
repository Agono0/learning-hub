# 08.20 Ambient focus: audio interruptions and output devices

**Status:** reachable - `apps/web/src/components/ambient/SceneAudioControl.tsx` exists and the import graph reaches it; `packages/core/tests/audio-context-recovery.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/web/src/lib/audio-graph.ts`, `apps/web/src/components/ambient/SceneAudioControl.tsx` and `packages/core/src/focus-soundscape.ts`. Corrected 2026-12-02: the `SoundscapeBar.tsx` this header used to name does not exist in this repo and never did. Everything below is our design unless a Sources line says otherwise. Platform behavior for audio focus and output routing is marked unverified where it depends on the platform.

### AMB-2000 Audio focus and interruptions

- **Parent / sub-features:** child of AMB-1003, children AMB-2000.1 (events), AMB-2000.2 (response), AMB-2000.3 (resume)
- **What it does:** A call, a voice assistant or another app taking audio focus pauses the soundscape and resumes it only when the interruption was short and the user did not pause.
- **Rules and edge cases:**
  - 1. Interruption classes: transient (under 30 seconds, such as a notification sound), ducking (a navigation prompt), and permanent (a call or another media app).
  - 2. Transient pauses and resumes automatically; ducking lowers gain by 12 dB and restores; permanent pauses and does not resume.
  - 3. A resume never happens if the user pressed pause during the interruption.
  - 4. The interruption cause is recorded locally for the session record, without any detail about the other app.
  - 5. Two interruptions within 2 seconds are treated as one, so audio does not stutter.
  - 6. The soundscape resumes at the previous gain, not at full volume, and fades in over 400 ms.
  - 7. Which interruption events a platform reports is unverified per platform; the app must handle a missing event without breaking.
- **Data:** playback state, interruption log.
- **API and events:** none.
- **UI:** the soundscape bar shows a paused state with the reason in words.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended).
- **Dependencies:** AMB-1003, AMB-1902.
- **Acceptance:**
  - [ ] Three interruption classes handled differently.
  - [ ] User pause wins.
  - [ ] Debounce of 2 seconds.
  - [ ] Missing platform event is not fatal.
- **Test plan:** manual script (simulated call, notification, another media app), unit (state machine).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/recovery/interruption.ts` classifies transient, ducking (-12 dB) and permanent events, absorbs a second event inside 2 s, lets a user pause win, resumes at the previous gain with a 400 ms fade, names the reason in a catalog key and treats a missing event as no-op, with `packages/core/tests/audio-interruption.test.ts`; the web player that feeds it real platform events is not built.
- **Arabic and RTL:** Reason text is translated; the bar mirrors.

### AMB-2001 Output device changes

- **Parent / sub-features:** child of AMB-2000, children AMB-2001.1 (switch), AMB-2001.2 (confirm), AMB-2001.3 (fallback)
- **What it does:** When headphones are unplugged or a Bluetooth device disconnects, the app pauses and tells the user where audio went, instead of blasting from a speaker.
- **Rules and edge cases:**
  - 1. A device change away from the active output pauses playback immediately.
  - 2. The app then asks once whether to continue on the new device, naming it ("speakers", "headphones", "Bluetooth").
  - 3. No confirmation is asked when the new device is headphones or a Bluetooth device the user connected in this session.
  - 4. Resuming always fades in over 400 ms at the previous gain.
  - 5. The chosen device is remembered per device pair for the session only.
  - 6. A device that disappears mid playback pauses and never silently switches.
  - 7. Device change detection is unverified per platform; where unavailable, the app pauses on any audio route error.
- **Data:** last output device label, session preference.
- **API and events:** none.
- **UI:** a one line prompt with continue and stay paused.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended).
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Immediate pause on route change.
  - [ ] Named device in the prompt.
  - [ ] No prompt for headphones.
  - [ ] Fade in on resume.
- **Test plan:** manual script (unplug headphones, disconnect Bluetooth), unit (state machine).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/recovery/device-change.ts` pauses at once on a route change, names the new device in a catalog-keyed prompt, skips the prompt for headphones and for Bluetooth connected in this session, fades in over 400 ms, keeps the choice for the session and returns no device when one disappears, with `packages/core/tests/audio-device-change.test.ts`; the web output-device listener is not built.
- **Arabic and RTL:** Device names are the system's own labels; the prompt is translated and mirrors.

### AMB-2002 Recovering after a lost audio context

- **Parent / sub-features:** child of AMB-2000, children AMB-2002.1 (detect), AMB-2002.2 (rebuild), AMB-2002.3 (state)
- **What it does:** If the browser suspends or closes the audio context, the app rebuilds the graph and restores the same soundscape and mix without a gap in the session timer.
- **Rules and edge cases:**
  - 1. A suspended or closed context is detected within 1 second and rebuilt from the stored soundscape, gains and loop positions.
  - 2. Rebuild requires a user gesture on browsers that block autoplay; the bar then shows a single resume control rather than failing silently.
  - 3. The loop position is restored approximately (within 2 seconds), which is acceptable for ambient audio and is stated in the code comment.
  - 4. The session timer never pauses or resets because of an audio problem.
  - 5. Three rebuild failures in 10 minutes stop retrying and show a plain message with a retry action.
  - 6. Rebuild never changes the user's gain settings.
  - 7. The rebuild is logged locally with a count, so a recurring device problem is visible in the diagnostics export (DSG-1405 rules apply).
- **Data:** audio context state, rebuild count.
- **API and events:** none.
- **UI:** a resume control when a gesture is required.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` (extended), `audio-graph.ts`.
- **Dependencies:** AMB-2000, AMB-1902.
- **Acceptance:**
  - [ ] Rebuild within 1 second of detection.
  - [ ] Timer unaffected.
  - [ ] Retry limit with a clear message.
  - [ ] Gains preserved.
- **Test plan:** manual script (force suspend the context), unit (rebuild from state), performance (rebuild time).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/audio/recovery/context-recovery.ts` plans a rebuild from the stored snapshot, asks for a gesture where autoplay is blocked, keeps the user's gains and loop position, stops after three failures in 10 minutes, counts rebuilds for diagnostics and leaves the session timer alone, with `packages/core/tests/audio-context-recovery.test.ts`; the web graph rebuild and the diagnostics export are not built.
- **Arabic and RTL:** Messages are translated; the control mirrors.

### AMB-2003 Audio during phone calls and screen lock

- **Parent / sub-features:** child of AMB-2000, children AMB-2003.1 (calls), AMB-2003.2 (lock), AMB-2003.3 (resume)
- **What it does:** During a phone call or with the screen locked, audio behavior is predictable: paused for a call, continued for a locked screen where the platform allows it.
- **Rules and edge cases:**
  - 1. A call pauses playback and never resumes until the call ends and the user is back in the app.
  - 2. Screen lock does not pause playback where background audio is allowed; where it is not, the app pauses and shows the reason on return.
  - 3. Playback never resumes during a call, even if the platform reports the interruption as ended early.
  - 4. The session keeps running in both cases, and the timer stays accurate.
  - 5. A locked screen with audio playing keeps the session visible on the lock surface (AMB-1002) where available.
  - 6. Resuming after a call fades in over 400 ms at the previous gain.
  - 7. Platform background audio support is unverified per platform and must be tested before the app claims it.
- **Data:** call state, last pause reason.
- **API and events:** none.
- **UI:** a paused state with the reason on return.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`, shell integration.
- **Dependencies:** AMB-2000, AMB-1003.
- **Acceptance:**
  - [ ] No resume during a call.
  - [ ] Session unaffected.
  - [ ] Fade in after a call.
  - [ ] No unverified claim in the UI.
- **Test plan:** manual script (call during playback, lock the screen), review of UI copy for unverified claims.
- **Sources:** our design.
- **Baseline:** `[ ]` no call handling.
- **Arabic and RTL:** Reason text is translated; nothing else on this path.

### AMB-2004 Volume keys and system volume

- **Parent / sub-features:** child of AMB-2000, children AMB-2004.1 (system), AMB-2004.2 (app), AMB-2004.3 (sync)
- **What it does:** The app respects system volume changes, keeps its own volume separate, and never fights the user over which one wins.
- **Rules and edge cases:**
  - 1. System volume is read only; the app never sets it.
  - 2. App volume is a multiplier on top of system volume and is stored per soundscape.
  - 3. A hardware volume key change is reflected in the app's display within 200 ms where the platform reports it.
  - 4. The app never restores a volume the user lowered with the hardware keys.
  - 5. Muting the app is separate from muting the device, and the app says which is muted.
  - 6. A volume of zero from the system shows a muted state in the bar, not a broken player.
  - 7. Volume changes never restart the soundscape or reset the loop.
- **Data:** app volume per soundscape.
- **API and events:** none.
- **UI:** an app volume slider with a mute, and a muted indicator.
- **Repo placement:** `apps/web/src/components/ambient/SceneAudioControl.tsx` (extended).
- **Dependencies:** AMB-2000, AMB-1902.
- **Acceptance:**
  - [ ] System volume never written.
  - [ ] Hardware changes reflected.
  - [ ] No volume restore.
  - [ ] Zero volume shows muted.
- **Test plan:** manual script (hardware keys, system mute), UI (slider and mute).
- **Sources:** our design.
- **Baseline:** `[ ]` corrected 2026-12-02: no volume control exists. `apps/web/src/components/ambient/SceneAudioControl.tsx` has play, pause and a resume banner only, and the `SoundscapeBar.tsx` this line used to name does not exist in this repo. System volume interaction is untested.
- **Arabic and RTL:** The slider mirrors; percentages use locale digits.

### AMB-2005 Audio diagnostics the user can read

- **Parent / sub-features:** child of AMB-2002, children AMB-2005.1 (log), AMB-2005.2 (export), AMB-2005.3 (privacy)
- **What it does:** A local audio log records interruptions, device changes and rebuilds, and the user can export it to diagnose a problem without sharing anything else.
- **Rules and edge cases:**
  - 1. The log records time, event type, and a short reason; it never records audio, device names beyond the type, or app usage outside audio.
  - 2. The log keeps 200 entries and drops the oldest.
  - 3. Export writes a small text file with the entries and the app version, and nothing else.
  - 4. The log is off until the user turns it on in settings, and it clears when turned off.
  - 5. Export requires an explicit action and shows the file contents in a preview before saving.
  - 6. The log never leaves the device unless the user exports and shares it themselves.
  - 7. A support conversation can ask for the export, and the app offers it in one click from the audio settings.
- **Data:** local audio log entries.
- **API and events:** none.
- **UI:** an audio diagnostics section with a toggle, a preview and an export.
- **Repo placement:** audio settings, diagnostics module.
- **Dependencies:** AMB-2002.
- **Acceptance:**
  - [ ] 200 entry cap.
  - [ ] Off by default and cleared when off.
  - [ ] Preview before export.
  - [ ] Nothing leaves the device automatically.
- **Test plan:** unit (log trimming), manual script (enable, trigger an interruption, export and read the file).
- **Sources:** our design.
- **Baseline:** `[ ]` no audio diagnostics.
- **Arabic and RTL:** The preview and file header are translated; entries stay in a fixed left to right format for readability.
