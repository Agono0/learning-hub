# 08.192 Ambient focus: a session while another timer runs

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The time left is AMB-7900 and a session that reaches its length is AMB-13600. The session clock lives in `apps/web/src/lib/use-global-timer.tsx`.

### AMB-19200 A session while another timer runs

- **Parent / sub-features:** child of AMB-7900, children AMB-19200.1 (the other timer), AMB-19200.2 (the session), AMB-19200.3 (limits)
- **What it does:** Keeps the app's own session counting while another app's timer runs beside it.
- **Rules and edge cases:**
  - 1. A session keeps counting while another app's timer runs and the app never pauses for it.
  - 2. The app never reads another app's timer or its sound.
  - 3. The app keeps its own time left in its own place on the screen.
  - 4. The app never shows a line about another app.
  - 5. The app keeps the session's own length and its own record, on the rule in AMB-13600.
  - 6. The app never silences another app's own sound.
  - 7. A user who ends the session finds its real length even when the other timer sounded during it.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: another timer running.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-7900, AMB-13600.
- **Acceptance:**
  - [ ] Session keeps counting.
  - [ ] No reading of another app.
  - [ ] Own time left in place.
  - [ ] No line shown.
  - [ ] Real length at the end.
- **Test plan:** unit (session clock), manual script (run another app's timer beside a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers another app's timer running beside it.
- **Arabic and RTL:** The time follows the page's direction and the user's own digits.

### AMB-19201 A session whose chime sounds with another timer's

- **Parent / sub-features:** child of AMB-19200, children AMB-19201.1 (the chime), AMB-19201.2 (the user), AMB-19201.3 (limits)
- **What it does:** Keeps the app's own end chime from being mistaken for another timer's.
- **Rules and edge cases:**
  - 1. The app's chime plays at the session's own end and the app never plays it for another timer's sound, on the rule in AMB-11100.
  - 2. The app shows its own end on the screen beside the chime.
  - 3. The app never repeats its chime because another one sounded.
  - 4. The app never silences its chime for another app's timer.
  - 5. The app never shows a line about a chime.
  - 6. The app keeps the user's own chime setting.
  - 7. A user who silenced the chime hears only the other timer and the app never plays its own.
- **Data:** none.
- **API and events:** none.
- **UI:** the session's end screen; states: chime.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-19200, AMB-11100.
- **Acceptance:**
  - [ ] Chime at its own end.
  - [ ] End shown.
  - [ ] No repeat chime.
  - [ ] Setting honoured.
  - [ ] No line shown.
- **Test plan:** unit (chime trigger), manual script (end a session while another timer sounds).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two timers' sounds together at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19202 A session the user starts after another timer ends

- **Parent / sub-features:** child of AMB-19200, children AMB-19202.1 (the start), AMB-19202.2 (the session), AMB-19202.3 (limits)
- **What it does:** Keeps a session from picking up another timer's remaining time.
- **Rules and edge cases:**
  - 1. A session started after another app's timer ends begins at its own full length and the app never picks up the other timer's time.
  - 2. The app keeps the session's own scene and its own volume.
  - 3. The app never shows a line about a previous timer.
  - 4. The app keeps the time left counting from the start.
  - 5. The app never starts a session when another timer's sound is playing.
  - 6. The app keeps the user's own length for the session.
  - 7. A user who starts two sessions in a row finds each one's own length, on the rule in AMB-18602.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: fresh start.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-19200, AMB-18602.
- **Acceptance:**
  - [ ] Full length at the start.
  - [ ] Own scene and volume.
  - [ ] No line shown.
  - [ ] Counting from the start.
  - [ ] Two sessions keep their own lengths.
- **Test plan:** unit (start after another timer), manual script (end another timer and start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session started after another timer ends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19203 A session where the user opens another timer app

- **Parent / sub-features:** child of AMB-19200, children AMB-19203.1 (the switch), AMB-19203.2 (the session), AMB-19203.3 (limits)
- **What it does:** Keeps the session running while the user looks at another timer app.
- **Rules and edge cases:**
  - 1. A session keeps running while the user is in another app and the app never pauses it.
  - 2. The app shows the session running with the time it ran when the user comes back.
  - 3. The app never ends a session for the time spent elsewhere, on the rule in AMB-19002.
  - 4. The app never shows a line about another app.
  - 5. The app keeps the scene playing where the system allows it.
  - 6. The app keeps the session's own length and its own record.
  - 7. A user who ends the session in the other app finds it still running here.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: back from another app.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-19200, AMB-19002.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time shown on return.
  - [ ] Not ended for the time away.
  - [ ] Scene playing.
  - [ ] Record kept.
- **Test plan:** unit (app switch), manual script (switch to another timer app during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a user opening another timer app during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19204 What another timer never does

- **Parent / sub-features:** child of AMB-19200, children AMB-19204.1 (no reading), AMB-19204.2 (no report), AMB-19204.3 (limits)
- **What it does:** Keeps another app's timer from changing the session, its record or what anyone is told.
- **Rules and edge cases:**
  - 1. Another app's timer never changes the session's own time, length or scene.
  - 2. The app never reads another app's timer or its sound.
  - 3. The app never reports what else a user runs beside a session.
  - 4. The app never tells a focus partner that another timer sounded, on the rule in AMB-3600.
  - 5. The app never asks for a permission to see other apps.
  - 6. The app never counts another timer's sound as its own chime.
  - 7. The help states in one sentence that the app counts only its own session.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-19200, AMB-3600.
- **Acceptance:**
  - [ ] Session unchanged.
  - [ ] Nothing read.
  - [ ] Nothing reported.
  - [ ] No permission asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run another timer beside a session and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what another timer may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
