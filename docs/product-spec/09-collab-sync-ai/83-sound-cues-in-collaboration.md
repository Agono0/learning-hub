# 09.83 Sound cues in collaboration

Repo facts checked at commit 37105ab against COL-203 (reduced motion and calm mode) and COL-009 (presence accessibility). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Optional short sounds can mark events in a room or on a shared page. Everything is off by default.

### COL-860 Which events can sound

- **Parent / sub-features:** parent COL-203, children COL-860.1 to COL-860.2
- **What it does:** Names the events with optional sound.
- **Rules and edge cases:**
  1. Events are a message in a room, a mention, a timer end and a join request.
  2. Each event has its own switch and all are off by default.
  3. No sound plays for comments on pages.
  4. No sound plays while the device is silent.
  5. Sounds are short, at most 1 second (proposal).
  6. A test asserts the defaults are off.
- **Data:** a local preference per event.
- **API and events:** none.
- **UI:** a sounds section in settings.
- **Repo placement:** `packages/core/src/sound/events.ts` (new).
- **Dependencies:** COL-203
- **Acceptance:**
  - [ ] Four events.
  - [ ] Defaults off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound cues exist.
- **Arabic and RTL:** None.

### COL-861 Sounds and focus

- **Parent / sub-features:** parent COL-860, children COL-861.1 to COL-861.2
- **What it does:** States how sound meets quiet settings.
- **Rules and edge cases:**
  1. Focus mode silences all cues (COL-621).
  2. Quiet hours silence all cues (COL-092).
  3. A muted workspace plays none.
  4. A timer end cue still plays during focus if the member allows it.
  5. Mention cues follow the mention routing rules (COL-028).
  6. A test asserts that focus silences cues.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sound/quiet.ts` (new).
- **Dependencies:** COL-860, COL-621, COL-092
- **Acceptance:**
  - [ ] Focus silences.
  - [ ] Timer exception only on opt-in.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound quiet rule exists.
- **Arabic and RTL:** None.

### COL-862 Accessibility

- **Parent / sub-features:** parent COL-860, children COL-862.1 to COL-862.2
- **What it does:** States non-audio alternatives.
- **Rules and edge cases:**
  1. Every sound has a visible or haptic equivalent.
  2. Sounds never carry the only signal of an event.
  3. The volume follows the system volume with an in-app cap.
  4. Screen readers announce the event as text, not as a sound.
  5. Captions of sound events show in a log for members who turn them on.
  6. A test asserts a visible equivalent per sound.
- **Data:** none.
- **API and events:** none.
- **UI:** an events log.
- **Repo placement:** `packages/core/src/sound/a11y.ts` (new).
- **Dependencies:** COL-860, COL-009
- **Acceptance:**
  - [ ] Visible equivalent per sound.
  - [ ] Text for readers.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound accessibility rule exists.
- **Arabic and RTL:** The log reads in the text direction.

### COL-863 Sound assets

- **Parent / sub-features:** parent COL-860, children COL-863.1 to COL-863.2
- **What it does:** States where sounds come from.
- **Rules and edge cases:**
  1. Sounds are generated or taken from free, permissively licensed sources recorded in a list.
  2. No sound is loaded from the network at play time.
  3. The total size of sound assets is at most 200 KB (proposal).
  4. Each file is checked in a test for length.
  5. A missing sound fails silently.
  6. A test asserts the size and length limits.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/public/sounds/` (new).
- **Dependencies:** COL-860
- **Acceptance:**
  - [ ] Assets are free and local.
  - [ ] Size is capped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound assets exist.
- **Arabic and RTL:** None.

### COL-864 Sound across devices

- **Parent / sub-features:** parent COL-860, children COL-864.1 to COL-864.2
- **What it does:** States per-device behavior.
- **Rules and edge cases:**
  1. Sound settings are per device and do not sync.
  2. A member with two devices in a room gets cues on the active device only (COL-470).
  3. Cues are not sent as push notifications.
  4. Browsers that block autoplay stay silent until the member interacts.
  5. A blocked cue shows a visible mark instead.
  6. A test asserts the active-device rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a mark.
- **Repo placement:** `packages/core/src/sound/devices.ts` (new).
- **Dependencies:** COL-860, COL-470
- **Acceptance:**
  - [ ] Per device.
  - [ ] Active device only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound device rule exists.
- **Arabic and RTL:** The mark is direction neutral.

### COL-865 Sound privacy

- **Parent / sub-features:** parent COL-860, children COL-865.1 to COL-865.2
- **What it does:** States what sound can reveal.
- **Rules and edge cases:**
  1. A cue never plays the name of a person.
  2. A cue never reads message text aloud.
  3. No audio is recorded by this feature.
  4. The microphone is not requested.
  5. Owners cannot see members' sound settings.
  6. A test asserts that the microphone is not requested.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/sound/privacy.ts` (new).
- **Dependencies:** COL-860
- **Acceptance:**
  - [ ] No names or text.
  - [ ] No microphone.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sound privacy rule exists.
- **Arabic and RTL:** None.
