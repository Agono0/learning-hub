# 08.65 Ambient focus: a system alarm or timer during a session

Repo checked at commit 509c8bcd. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and the session code. Everything below is our design unless a Sources line says otherwise. Calls are AMB-5502 and notifications are AMB-3400s; this covers an alarm the device raises itself.

### AMB-6300 The device's alarm sounding during a session

- **Parent / sub-features:** child of AMB-3400, children AMB-6300.1 (sound), AMB-6300.2 (session), AMB-6300.3 (limits)
- **What it does:** Keeps the app out of the way of an alarm the user set, since an alarm the app quietens would be a real harm.
- **Rules and edge cases:**
  - 1. The app never lowers, pauses or ducks its own sound to compete with an alarm, and never raises it either.
  - 2. Where the platform ducks other audio for the alarm, the app lets it and does not fight the ducking.
  - 3. The session keeps running and its elapsed time keeps counting through the alarm.
  - 4. The session screen does not show an alarm notice, since the alarm has its own.
  - 5. The app never silences an alarm, changes its volume or asks the user to turn it off.
  - 6. A test asserts the app never writes an alarm's volume and that elapsed time keeps counting.
  - 7. A test asserts no notice is shown for an alarm.
- **Data:** audio focus state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-3400.
- **Acceptance:**
  - [ ] Never fights an alarm.
  - [ ] Session keeps counting.
  - [ ] No alarm notice.
  - [ ] Never touches alarm settings.
- **Test plan:** unit (audio focus), manual check with an alarm.
- **Sources:** our design.
- **Baseline:** `[ ]` no alarm rule.
- **Arabic and RTL:** Not applicable.

### AMB-6301 A timer the user set in another app

- **Parent / sub-features:** child of AMB-6300, children AMB-6301.1 (sound), AMB-6301.2 (chime), AMB-6301.3 (limits)
- **What it does:** Handles a short timer from another app during a session, since the two sounds can arrive together.
- **Rules and edge cases:**
  - 1. Another app's timer sound is not ducked by the app and is not treated as part of the scene.
  - 2. The app's own chimes are not played within two seconds of another app's timer sound, so the user does not hear two at once (AMB-4700).
  - 3. The session does not pause for another app's timer.
  - 4. The app never offers to take over another app's timer and never reads its state.
  - 5. The session screen shows nothing about the other timer.
  - 6. A test asserts the app's chime is suppressed near another app's sound and that the session keeps running.
  - 7. A test asserts no notice about another timer appears.
- **Data:** audio focus state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-6300, AMB-4700.
- **Acceptance:**
  - [ ] Never ducks another timer.
  - [ ] Own chime suppressed within two seconds.
  - [ ] Session keeps running.
  - [ ] No takeover offer.
- **Test plan:** unit (chime suppression), manual check with a timer.
- **Sources:** our design.
- **Baseline:** `[ ]` no timer rule.
- **Arabic and RTL:** Not applicable.

### AMB-6302 An alarm that ends a session's quiet stretch

- **Parent / sub-features:** child of AMB-6300, children AMB-6302.1 (record), AMB-6302.2 (time), AMB-6302.3 (limits)
- **What it does:** Keeps the session record honest about a stretch where the user was woken rather than working.
- **Rules and edge cases:**
  - 1. The session record never marks a stretch as focused because the phone was in a session, and the user is the one who ends a session (AMB-4000 rule 4).
  - 2. Where the user ends the session after an alarm, the record ends there and states nothing about the alarm.
  - 3. An alarm never pauses the session and never adds a pause reason.
  - 4. The session's elapsed time is not adjusted for an alarm.
  - 5. No copy says a session ended because of an alarm.
  - 6. A test asserts an alarm adds no pause reason and adjusts no time.
  - 7. A test asserts the record says nothing about an alarm.
- **Data:** session record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** session records.
- **Dependencies:** AMB-6300.
- **Acceptance:**
  - [ ] No pause reason from an alarm.
  - [ ] No time adjustment.
  - [ ] Record silent on alarms.
  - [ ] No alarm claim.
- **Test plan:** unit (record path), manual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no record rule.
- **Arabic and RTL:** Not applicable.

### AMB-6303 What the app never claims about alarms

- **Parent / sub-features:** child of AMB-6300, children AMB-6303.1 (no alarm feature), AMB-6303.2 (wording), AMB-6303.3 (limits)
- **What it does:** Keeps the app from presenting itself as an alarm or a timer, since it does not raise one.
- **Rules and edge cases:**
  - 1. The app has no alarm, no wake up time and no countdown timer of its own.
  - 2. The session's planned length is not an alarm and no copy calls it one.
  - 3. The app never promises to wake the user, to notify at the end when the app is closed, or to sound at a set time.
  - 4. No copy says a session replaces a timer or an alarm.
  - 5. The help states that the end of a session is shown in the app and that alarms come from the device, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no alarm or timer route exists and no wake promise string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6300.
- **Acceptance:**
  - [ ] No alarm or timer.
  - [ ] Planned length not called an alarm.
  - [ ] No wake promise.
  - [ ] Device alarms stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
