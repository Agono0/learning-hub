# 08.365 Ambient focus: a session run while another app plays audio

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session two people hear together on a call is AMB-34100, the sound's own volume is AMB-33000, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-36500 A session run while another app plays audio

- **Parent / sub-features:** child of AMB-34100, children AMB-36500.1 (the other app), AMB-36500.2 (the user), AMB-36500.3 (limits)
- **What it does:** Keeps a session playing while another app plays its own audio, and never pauses either one behind the user's back.
- **Rules and edge cases:**
  - 1. A session keeps playing while another app plays audio, on the rule in AMB-34100.
  - 2. The app never pauses another app's own audio, on the rule in AMB-36504.
  - 3. A user who looks sees the other audio named in plain words, on the rule in AMB-36500.
  - 4. The app never changes the session's own sound for the other app, on the rule in AMB-36500.
  - 5. A user who listens hears both, at the volumes they set, on the rule in AMB-36502.
  - 6. The app never counts the other app as part of the session, on the rule in AMB-36504.
  - 7. A user who turns the other app off sees the session carry on, on the rule in AMB-36501.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: another app playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Both play.
  - [ ] Nothing paused silently.
  - [ ] Other app named.
  - [ ] Session kept.
  - [ ] Carries on.
- **Test plan:** unit (mix path), manual script (start a session and play a podcast beside it).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers another app playing audio.
- **Arabic and RTL:** Direction independent.

### AMB-36501 A phone call that stops the session

- **Parent / sub-features:** child of AMB-36500, children AMB-36501.1 (the call), AMB-36501.2 (the user), AMB-36501.3 (limits)
- **What it does:** Pauses a session for a phone call and picks it up after, and never plays the sound into the call.
- **Rules and edge cases:**
  - 1. A session pauses for a phone call, on the rule in AMB-34100.
  - 2. The app never plays the session into a call, on the rule in AMB-36504.
  - 3. A user who takes the call sees the session paused in plain words, on the rule in AMB-36501.
  - 4. The app never changes the session's own clock for the pause, on the rule in AMB-36501.
  - 5. A user who comes back hears it pick up where it stopped, on the rule in AMB-36500.
  - 6. The app never counts the pause as a finished session, on the rule in AMB-36504.
  - 7. A user who ignores the call sees the session carry on, on the rule in AMB-36501.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: paused for a call.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36500.
- **Acceptance:**
  - [ ] Paused for the call.
  - [ ] Nothing into the call.
  - [ ] State shown.
  - [ ] Clock kept.
  - [ ] Picks up after.
- **Test plan:** unit (call path), manual script (take a call during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a phone call that stops a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36502 A volume balance the user sets between the two

- **Parent / sub-features:** child of AMB-36500, children AMB-36502.1 (the balance), AMB-36502.2 (the user), AMB-36502.3 (limits)
- **What it does:** Lets a user set how loud the session sits beside other audio, and never changes the phone's own volume for the other app.
- **Rules and edge cases:**
  - 1. A user sets how loud the session sits beside other audio, on the rule in AMB-34100.
  - 2. The app never changes the phone's own volume for another app, on the rule in AMB-36504.
  - 3. A user who sets it sees the balance in plain words, on the rule in AMB-36502.
  - 4. The app never changes the sound's own mix for the balance, on the rule in AMB-36502.
  - 5. A user who listens hears the balance they set, on the rule in AMB-36500.
  - 6. The app never counts the balance as a volume change, on the rule in AMB-33000.
  - 7. A user who resets it hears both at their own volumes again, on the rule in AMB-36502.
- **Data:** the session's own sound.
- **API and events:** none.
- **UI:** the session screen; states: balance set.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36500.
- **Acceptance:**
  - [ ] Balance set.
  - [ ] Other app untouched.
  - [ ] Balance named.
  - [ ] Mix kept.
  - [ ] Reset works.
- **Test plan:** unit (balance path), manual script (lower the session under a podcast).
- **Sources:** our design.
- **Baseline:** no rule covers a balance set between a session and other audio at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36503 Another app that takes the whole sound channel

- **Parent / sub-features:** child of AMB-36500, children AMB-36503.1 (the takeover), AMB-36503.2 (the user), AMB-36503.3 (limits)
- **What it does:** Says plainly when another app takes the whole sound channel, and never pretends the session still plays.
- **Rules and edge cases:**
  - 1. An app that takes the sound channel is named plainly, on the rule in AMB-34100.
  - 2. The app never pretends a session plays when the channel is gone, on the rule in AMB-36504.
  - 3. A user who looks sees the session paused with its reason, on the rule in AMB-36503.
  - 4. The app never changes the session's own sound for the takeover, on the rule in AMB-36503.
  - 5. A user who closes the other app sees the session offer to carry on, on the rule in AMB-36500.
  - 6. The app never counts the takeover as an error, on the rule in AMB-36504.
  - 7. A user who carries on sees the time counted from where it stopped, on the rule in AMB-36503.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: channel taken.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36500.
- **Acceptance:**
  - [ ] App named.
  - [ ] Nothing pretended.
  - [ ] Reason shown.
  - [ ] Offer to carry on.
  - [ ] Time counted right.
- **Test plan:** unit (takeover path), manual script (play a video app during a session).
- **Sources:** our design.
- **Baseline:** no rule covers another app taking the sound channel at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36504 What another app's audio never changes

- **Parent / sub-features:** child of AMB-36500, children AMB-36504.1 (the limits), AMB-36504.2 (the user), AMB-36504.3 (limits)
- **What it does:** Keeps another app's audio someone else's sound, and never a change to the session's own settings, clock or history.
- **Rules and edge cases:**
  - 1. Another app's audio never changes the session's own sound, on the rule in AMB-36504.
  - 2. Another app's audio never changes the session's own length, on the rule in AMB-36504.
  - 3. Another app's audio never changes the user's own history of sessions, on the rule in AMB-36504.
  - 4. Another app's audio never changes the phone's own volume, on the rule in AMB-36504.
  - 5. Another app's audio never changes the sound's own layers, on the rule in AMB-36504.
  - 6. Another app's audio never changes the user's own reminders, on the rule in AMB-36504.
  - 7. Another app's audio never changes a shared session's own sound, on the rule in AMB-34100.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any other audio.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36500.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Phone volume kept.
  - [ ] Shared session kept.
- **Test plan:** unit (no stored change), manual script (play another app during a session and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what another app's audio never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
