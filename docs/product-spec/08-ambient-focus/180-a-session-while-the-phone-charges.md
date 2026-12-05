# 08.180 Ambient focus: a session while the phone charges

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A phone shut down during a session is AMB-14800 and a session that survives a restart is AMB-4700. The session clock lives in `apps/web/src/lib/use-global-timer.tsx`.

### AMB-18000 A session while the phone charges

- **Parent / sub-features:** child of AMB-14800, children AMB-18000.1 (the cable), AMB-18000.2 (the session), AMB-18000.3 (limits)
- **What it does:** Keeps a session running when the user plugs a charger in or takes it out.
- **Rules and edge cases:**
  - 1. A charger plugged in during a session leaves the session running and the app never pauses it.
  - 2. A charger taken out leaves the session running on the same rule.
  - 3. The app keeps the session's own time and its own length through either change.
  - 4. The app never shows a line about a battery or a charger.
  - 5. The app never starts a session when a charger is plugged in.
  - 6. The app keeps the user's own volume and scene through the change.
  - 7. A device that charges slowly keeps the session running even when its own screen dims, on the rule in AMB-3200.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: charging, on battery.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-14800, AMB-3200.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time kept.
  - [ ] No battery line.
  - [ ] No session started on plugging in.
  - [ ] Volume and scene kept.
- **Test plan:** unit (power change mid session), manual script (plug a charger in during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and no rule covers a charger during a session.
- **Arabic and RTL:** Direction independent.

### AMB-18001 A session that starts with a low battery

- **Parent / sub-features:** child of AMB-18000, children AMB-18001.1 (the battery), AMB-18001.2 (the session), AMB-18001.3 (limits)
- **What it does:** Keeps a low battery from shortening a session the user started.
- **Rules and edge cases:**
  - 1. A session started with a low battery runs to its own length and the app never ends it early.
  - 2. The app never shows a line asking the user to charge first.
  - 3. The app never changes the session's length for the battery.
  - 4. The app keeps the session's own record if the device shuts down, on the rule in AMB-14800.
  - 5. The app never turns the screen off for a session on a low battery, on the rule in AMB-3200.
  - 6. The app never shows a line about the battery during a session.
  - 7. A device that shuts down mid session records the session up to the last minute it ran.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: low battery.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`, `packages/core/src/focus-lock/battery.ts`.
- **Dependencies:** AMB-18000, AMB-14800, AMB-3200.
- **Acceptance:**
  - [ ] Full length runs.
  - [ ] No charge line.
  - [ ] Length unchanged.
  - [ ] Record kept on shutdown.
  - [ ] Screen kept on.
- **Test plan:** unit (low battery start), manual script (start a session at low battery and let it run).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/battery.ts` reads the battery at commit 37105ab and no rule covers a session started on a low battery.
- **Arabic and RTL:** Direction independent.

### AMB-18002 A session on a device that saves power

- **Parent / sub-features:** child of AMB-18000, children AMB-18002.1 (the mode), AMB-18002.2 (the session), AMB-18002.3 (limits)
- **What it does:** Keeps a power saving mode from stopping a scene's sound without telling the user.
- **Rules and edge cases:**
  - 1. A session on a device in a power saving mode runs and the app never stops its own sound for the mode.
  - 2. The app keeps the scene playing where the system allows it and the app never shows the session as silent without cause, on the rule in AMB-17500.
  - 3. The app never asks the user to leave the mode.
  - 4. The app never shows a line about a power mode.
  - 5. The app keeps the session's own length and record.
  - 6. The app never changes the device's own settings for the mode.
  - 7. A session whose sound the system stops keeps its timer and its screen, on the rule in AMB-17502.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: power saving.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-18000, AMB-17500, AMB-17502.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] No mode question.
  - [ ] Length kept.
  - [ ] Device settings untouched.
  - [ ] Timer kept when sound stops.
- **Test plan:** unit (power mode), manual script (turn on power saving and run a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a power saving mode at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18003 A session on a device whose battery figure is wrong

- **Parent / sub-features:** child of AMB-18000, children AMB-18003.1 (the figure), AMB-18003.2 (the session), AMB-18003.3 (limits)
- **What it does:** Keeps a session running when the device reports a battery figure it cannot trust.
- **Rules and edge cases:**
  - 1. A session on a device that reports no battery figure runs as usual and the app never ends it.
  - 2. The app never shows a line about a battery figure.
  - 3. The app never shortens a session for a figure that jumps.
  - 4. The app keeps the session's own record and its own length.
  - 5. The app never asks the device for a battery figure more than once a minute.
  - 6. The app never sends a battery figure anywhere.
  - 7. A device that reports a full battery for hours keeps the session running on the same rule.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: no battery figure.
- **Repo placement:** `packages/core/src/focus-lock/battery.ts`.
- **Dependencies:** AMB-18000.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] No battery line.
  - [ ] Length unchanged.
  - [ ] Figure read at most once a minute.
  - [ ] Figure not sent.
- **Test plan:** unit (missing battery figure), manual script (run a session on a device with no battery reading).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a missing battery figure at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18004 What a battery never does

- **Parent / sub-features:** child of AMB-18000, children AMB-18004.1 (no shortening), AMB-18004.2 (no report), AMB-18004.3 (limits)
- **What it does:** Keeps a battery figure from changing a session, a setting or what anyone is told.
- **Rules and edge cases:**
  - 1. A battery figure never shortens or ends a session the user started.
  - 2. The app never changes the user's own length or volume for a battery.
  - 3. The app never reports a device's battery to anyone.
  - 4. The app never tells a focus partner that a user's device was low, on the rule in AMB-3600.
  - 5. The app never asks for a battery permission it does not need.
  - 6. The app never counts a session as unfinished for a shutdown, on the rule in AMB-14800.
  - 7. The help states in one sentence that a session runs whatever the battery does.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18000, AMB-3600, AMB-14800.
- **Acceptance:**
  - [ ] Session not shortened.
  - [ ] Settings untouched.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session to a low battery and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a battery may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
