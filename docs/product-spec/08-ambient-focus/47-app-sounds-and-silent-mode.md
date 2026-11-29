# 08.47 Ambient focus: the app's own sounds and silent mode

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and `apps/web/src/lib/speech.ts`. Everything below is our design unless a Sources line says otherwise. Scene and pack sound is AMB-1000s; this covers the sounds the app itself makes.

### AMB-4500 The sounds the app makes on its own

- **Parent / sub-features:** child of AMB-3900, children AMB-4500.1 (list), AMB-4500.2 (volume), AMB-4500.3 (limits)
- **What it does:** Names every sound the app makes outside a scene, so a user knows what will make noise and when.
- **Rules and edge cases:**
  - 1. The app's own sounds are three: a session start cue, a session end cue, and a timer milestone cue if the user turned milestones on.
  - 2. No other sound exists: no click sounds, no notification chimes, no success jingles, no error sounds.
  - 3. Each of the three can be turned off individually, and all three are on by default only where the platform's silent mode allows.
  - 4. The app's sounds use one volume level, separate from the soundscape volume, and it never exceeds the peak cap.
  - 5. No app sound plays outside the focus session screen.
  - 6. Every app sound has a visual counterpart (AMB-3904).
  - 7. A test asserts the app ships exactly three sound assets for cues and no others.
- **Data:** cue settings.
- **API and events:** none.
- **UI:** a cues section listing the three.
- **Repo placement:** focus session, audio engine.
- **Dependencies:** AMB-3900.
- **Acceptance:**
  - [ ] Three sounds only.
  - [ ] Each can be off.
  - [ ] One volume, under the cap.
  - [ ] No sound outside the session screen.
- **Test plan:** unit (asset inventory), manual check of each cue.
- **Sources:** our design.
- **Baseline:** `[ ]` no cue inventory.
- **Arabic and RTL:** Cue labels are translated; the list mirrors.

### AMB-4501 Respecting the device's silent mode

- **Parent / sub-features:** child of AMB-4500, children AMB-4501.1 (respect), AMB-4501.2 (override), AMB-4501.3 (limits)
- **What it does:** Keeps the app quiet when the device is on silent, and lets a user override that for a session only.
- **Rules and edge cases:**
  - 1. On a device reported as silent, no app sound plays and no soundscape plays through the speaker.
  - 2. Headphones are not affected by silent mode, and a session plays through them normally.
  - 3. A user can allow sound during a session with one action on the session screen, and the allowance ends with the session.
  - 4. The allowance is never remembered as a setting.
  - 5. Where the platform does not report silent mode, the app assumes sound is allowed and says nothing.
  - 6. Silent mode never stops a session or changes the timer.
  - 7. A test asserts no speaker output while the device reports silent and no allowance is set.
- **Data:** silent mode state, per session allowance.
- **API and events:** none.
- **UI:** a one action allowance on the session screen.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] Silent means quiet through the speaker.
  - [ ] Headphones unaffected.
  - [ ] Allowance per session only.
  - [ ] Session continues silently.
- **Test plan:** unit (silent guard), manual check with headphones and without.
- **Sources:** our design.
- **Baseline:** `[ ]` no silent mode handling.
- **Arabic and RTL:** The allowance label is translated.

### AMB-4502 Sound while the app is in the background

- **Parent / sub-features:** child of AMB-4500, children AMB-4502.1 (background), AMB-4502.2 (stop), AMB-4502.3 (limits)
- **What it does:** Decides what happens to a session's sound when the user leaves the app, since an ambient sound playing from a hidden screen is confusing.
- **Rules and edge cases:**
  - 1. Leaving the app keeps the soundscape playing and the timer running, since a focus session often runs alongside other work.
  - 2. The app's own cues do not play while the app is in the background, to avoid a sound from an app the user is not looking at.
  - 3. A session continues to be recorded normally while in the background.
  - 4. If the platform stops background audio, the session pauses rather than ending, and the session screen says so on return.
  - 5. A pause caused by the platform is not counted as focused time (AMB-4000 rule 2).
  - 6. No sound plays when the session has ended, including a scene's tail, beyond the 300 millisecond fade out.
  - 7. A test asserts no cue plays in the background and no sound after session end.
- **Data:** background state.
- **API and events:** none.
- **UI:** a line on return explaining a platform pause.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] Soundscape continues in the background.
  - [ ] No cues in the background.
  - [ ] Platform stop becomes a pause.
  - [ ] Nothing plays after the session ends.
- **Test plan:** unit (cue suppression), manual background check on each platform.
- **Sources:** our design.
- **Baseline:** `[ ]` no background sound rules.
- **Arabic and RTL:** The return line is translated.

### AMB-4503 Speech and the app's sounds

- **Parent / sub-features:** child of AMB-4500, children AMB-4503.1 (speech), AMB-4503.2 (ducking), AMB-4503.3 (limits)
- **What it does:** Keeps spoken features from fighting with a scene, since the app can speak text and a soundscape can be running.
- **Rules and edge cases:**
  - 1. When the app speaks, the soundscape is lowered by 12 dB for the duration of the speech and returns over 500 milliseconds.
  - 2. The app's own cues are muted while speech is playing.
  - 3. Speech never starts on its own during a session; it plays only when the user asks for it.
  - 4. If speech is unavailable on the device, the app says so once and does not fall back to a recorded voice.
  - 5. Speech volume follows the app's sound volume and never exceeds the peak cap.
  - 6. No speech is played in the background.
  - 7. A test asserts the ducking and restore levels.
- **Data:** speech state.
- **API and events:** none.
- **UI:** none beyond the existing speech action.
- **Repo placement:** audio engine, speech.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] 12 dB duck, 500 ms restore.
  - [ ] Cues muted during speech.
  - [ ] Never automatic.
  - [ ] No recorded voice fallback.
- **Test plan:** unit (duck levels), manual check with speech over a scene.
- **Sources:** our design.
- **Baseline:** `[ ]` no ducking rules.
- **Arabic and RTL:** Speech uses the device's voice for the text's language.

### AMB-4504 What the app's sounds do not promise

- **Parent / sub-features:** child of AMB-4500, children AMB-4504.1 (no alarm), AMB-4504.2 (wording), AMB-4504.3 (limits)
- **What it does:** States that the app's sounds are cues, not alarms, and that a session end is not guaranteed to reach the user.
- **Rules and edge cases:**
  - 1. No copy calls a cue an alarm, a reminder or a notification.
  - 2. The help text says a cue is a short sound and that a session end is shown on screen as well, in one sentence.
  - 3. No copy promises a cue will be heard, since silent mode, volume and headphones all affect it.
  - 4. No copy says the app will wake the user or get their attention.
  - 5. No copy offers a louder mode or a persistent alert.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string calls a cue an alarm or a reminder.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the cues section.
- **Repo placement:** strings.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] Not called an alarm or reminder.
  - [ ] Visual counterpart stated.
  - [ ] No promise a cue is heard.
  - [ ] No louder mode.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
