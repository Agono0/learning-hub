# 08.98 Ambient focus: a break that runs long

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/focus-soundscape.ts`. The break between sessions is AMB-8800; a session's note is AMB-9500.

### AMB-9700 A break the user set longer

- **Parent / sub-features:** child of AMB-8800, children AMB-9700.1 (lengths), AMB-9700.2 (what plays), AMB-9700.3 (limits)
- **What it does:** Lets a break run to half an hour without turning into a second session.
- **Rules and edge cases:**
  - 1. A break may run from one minute to thirty, and a longer choice is refused at the control rather than after the break starts.
  - 2. A long break counts no focus time toward the day and never appears as a session in the record.
  - 3. A break of any length keeps the scene playing at its own volume, and the app never silences a long break.
  - 4. A break ends with its own short sentence, as AMB-9203 says, whatever its length.
  - 5. The app never extends a break on its own when the user is away, and a break ends at its length even with the screen off.
  - 6. A break can be ended early by the same control that ends a session, and the app never asks why.
  - 7. A long break after a long session leaves the app ready for the next session, and the app never counts how many breaks a day holds.
- **Data:** session, break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state, worker.
- **Dependencies:** AMB-8800.
- **Acceptance:**
  - [ ] One to thirty minutes.
  - [ ] No focus time counted.
  - [ ] Scene keeps playing.
  - [ ] Ends at its length with the screen off.
  - [ ] Ends early without a question.
- **Test plan:** unit (break lengths at the edges), device check with the screen off.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps a session's length and the break that follows it, and no break length of its own is stored.
- **Arabic and RTL:** Minutes take the Arabic plural form for the number.

### AMB-9701 A break with the app in the background

- **Parent / sub-features:** child of AMB-9700, children AMB-9701.1 (timing), AMB-9701.2 (return), AMB-9701.3 (limits)
- **What it does:** Keeps a long break's end from being missed when the app is not on screen.
- **Rules and edge cases:**
  - 1. A break's end is worked out from the time it started and its length, so a break that ran while the app slept ends at the right moment.
  - 2. Where the app wakes after a break's end, it says the break's sentence once and stands ready for a session.
  - 3. The app never restarts a break that ended while it slept.
  - 4. A break that ended more than an hour before the app woke says nothing, since the notice has passed.
  - 5. The scene stops when the break ends, whether or not the app is on screen.
  - 6. The app never counts a break's length twice when it wakes and finds the break already over.
  - 7. A user who comes back during a break sees the time left, worked out from the same start and length.
- **Data:** break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state, worker.
- **Dependencies:** AMB-9700.
- **Acceptance:**
  - [ ] End worked out from the start.
  - [ ] One sentence on waking.
  - [ ] Break never restarted.
  - [ ] Nothing said after an hour.
  - [ ] Time left from the same start.
- **Test plan:** unit (wake before, at and long after the end), device check of a break in the background.
- **Sources:** our design.
- **Baseline:** `[ ]` no break length is stored, so nothing can be worked out from a start.
- **Arabic and RTL:** Direction independent.

### AMB-9702 A long break before a session

- **Parent / sub-features:** child of AMB-9700, children AMB-9702.1 (next session), AMB-9702.2 (scene), AMB-9702.3 (limits)
- **What it does:** Keeps the next session's start honest after a long break, where the user may have moved on.
- **Rules and edge cases:**
  - 1. After a long break the app does not start the next session on its own and waits for the user.
  - 2. The app never chains a long break into a session's start with a countdown the user did not ask for.
  - 3. A scene chosen before the break is still chosen after it, and the app does not reset the scene at a break's end.
  - 4. A user who starts a session after a long break gets the length they pick, and the app never shortens it for the break's length.
  - 5. The app never tells the user how long they were away during a break.
  - 6. Where a user leaves during a long break and comes back the next day, the app shows the day's record rather than a break still running.
  - 7. A break that runs past midnight counts on the day it started, and the app never splits it across two days.
- **Data:** break, session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-9700.
- **Acceptance:**
  - [ ] No automatic next session.
  - [ ] Scene kept.
  - [ ] Length never shortened.
  - [ ] Nothing said about time away.
  - [ ] Break counts on its start day.
- **Test plan:** unit (break across midnight), device check of returning the next day.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists to carry across a day.
- **Arabic and RTL:** The record follows the reader's day and locale.

### AMB-9703 A break that runs while the phone is locked

- **Parent / sub-features:** child of AMB-9700, children AMB-9703.1 (sound), AMB-9703.2 (lock), AMB-9703.3 (limits)
- **What it does:** Keeps a break's scene playing on a locked phone without the app asking to stay awake.
- **Rules and edge cases:**
  - 1. A scene keeps playing on a locked phone while a break runs, as it does during a session.
  - 2. The app never asks the device to stay awake for a break, and the screen may sleep.
  - 3. Where the device stops the sound on locking, the app does not restart it and says nothing when the user returns.
  - 4. The break's end is still worked out from its start and length on a locked phone.
  - 5. The app never plays a notice aloud through a locked screen beyond the break's own sentence, where the device allows it.
  - 6. A phone call during a break stops the sound, and the app does not resume the scene on its own after the call.
  - 7. The app keeps no record of a lock, a call or a device event during a break.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio graph, session state.
- **Dependencies:** AMB-9700.
- **Acceptance:**
  - [ ] Sound continues when locked.
  - [ ] No wake lock.
  - [ ] No restart after a stop.
  - [ ] End still worked out.
  - [ ] No device event recorded.
- **Test plan:** device checks on a locked phone and during a call.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists; `packages/core/src/focus-soundscape.ts` builds a scene's sound and nothing about locking.
- **Arabic and RTL:** Direction independent.

### AMB-9704 What a long break does not become

- **Parent / sub-features:** child of AMB-9700, children AMB-9704.1 (no pomodoro chain), AMB-9704.2 (no count), AMB-9704.3 (limits)
- **What it does:** Keeps a long break from turning the app into a timer that runs the user's day.
- **Rules and edge cases:**
  - 1. The app has no cycle of sessions and breaks that runs on its own, and every session starts when the user starts it.
  - 2. The app never counts rounds, sets or cycles, and no copy uses those words.
  - 3. A break offers no target and no goal, and the app never says a break was too short or too long.
  - 4. The app never reminds the user to take a break and never starts one on its own.
  - 5. A break's length is not remembered as a preference, so the next break starts at the app's own length.
  - 6. No copy promises a rhythm or a routine, since the user decides when to work.
  - 7. The help states in one sentence that a break runs from one to thirty minutes and ends by itself.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9700.
- **Acceptance:**
  - [ ] No automatic cycle.
  - [ ] No round count.
  - [ ] No judgement about a break.
  - [ ] No break reminders.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no timer chain path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no break length is stored, so nothing could be chained.
- **Arabic and RTL:** The sentence is translated.
