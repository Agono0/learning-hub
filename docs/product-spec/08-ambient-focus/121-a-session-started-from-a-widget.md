# 08.121 Ambient focus: a session started from a dashboard widget

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The dashboard widgets live in `apps/web/src/components/dashboard/widgets.tsx`. A session's start is AMB-4000 and its end is AMB-5000.

### AMB-12100 Starting a session from a widget

- **Parent / sub-features:** child of AMB-4000, children AMB-12100.1 (the widget), AMB-12100.2 (the screen), AMB-12100.3 (limits)
- **What it does:** Starts a session from the dashboard without making the user choose anything first.
- **Rules and edge cases:**
  - 1. A widget starts a session with the scene the user last chose and the app never asks which scene.
  - 2. The app never starts a session with a scene a user has not chosen.
  - 3. The session opens on the session screen and the app never keeps the user on the dashboard.
  - 4. The widget shows the session's own time while it runs and the app never shows a second timer.
  - 5. The app never starts a second session from the widget while one runs, on the rule in AMB-11100.
  - 6. The app never starts a session from a widget on the user's behalf.
  - 7. The app never counts widget starts.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Last scene used.
  - [ ] No question asked.
  - [ ] Session screen opens.
  - [ ] One timer.
  - [ ] No counts.
- **Test plan:** unit (session started from a widget), visual check of the dashboard.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` draws the dashboard's widgets at commit 37105ab and carries no session start.
- **Arabic and RTL:** The widget's line follows the device's direction.

### AMB-12101 A widget while a session runs

- **Parent / sub-features:** child of AMB-12100, children AMB-12101.1 (the widget), AMB-12101.2 (the action), AMB-12101.3 (limits)
- **What it does:** Keeps a running session visible from the dashboard without a second way to end it.
- **Rules and edge cases:**
  - 1. A widget shows the running session's time and the app never shows a start action while one runs.
  - 2. The widget's own action opens the session screen and the app never ends a session from the dashboard.
  - 3. The app never pauses a session from a widget.
  - 4. The app never shows the session's scene in the widget.
  - 5. The widget shows the same time as the session screen, on the rule in AMB-11700.
  - 6. A session ended on the session screen leaves the widget showing its start action again, and the app says nothing about the end.
  - 7. The app never shows a break in a widget.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** AMB-12100.
- **Acceptance:**
  - [ ] Time shown.
  - [ ] No start action while running.
  - [ ] Opens the session screen.
  - [ ] Never ends a session.
  - [ ] No scene shown.
- **Test plan:** unit (widget state during a session), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no session state at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12102 A widget on a device with no scene chosen

- **Parent / sub-features:** child of AMB-12100, children AMB-12102.1 (the start), AMB-12102.2 (the screen), AMB-12102.3 (limits)
- **What it does:** Starts a session with the app's own scene when the user has never chosen one.
- **Rules and edge cases:**
  - 1. A user who has never chosen a scene starts a session from the widget with the app's own first scene.
  - 2. The app never asks which scene to use and never opens the scene list first.
  - 3. The app never shows a scene choice inside the widget.
  - 4. The session screen shows the scene's name, on the rule in AMB-11401.
  - 5. A user who changes the scene during the session changes it for the next one too, on the rule in AMB-12002.
  - 6. The app never treats a first start as a setup step and never shows a tour.
  - 7. The app never keeps the app's own scene as the user's choice.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** AMB-12100.
- **Acceptance:**
  - [ ] App's own scene used.
  - [ ] No question asked.
  - [ ] No choice in the widget.
  - [ ] No tour.
  - [ ] Default not stored as a choice.
- **Test plan:** unit (first session from a widget), check the stored choice.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` lists its scenes in order at commit 37105ab and nothing marks one as a user's choice.
- **Arabic and RTL:** The scene's name follows the device's language.

### AMB-12103 A widget that starts a session with no sound

- **Parent / sub-features:** child of AMB-12100, children AMB-12103.1 (the start), AMB-12103.2 (the words), AMB-12103.3 (limits)
- **What it does:** Starts a session even when the device cannot play sound, without a warning about it.
- **Rules and edge cases:**
  - 1. A device that cannot play sound still starts a session from the widget and the app never blocks the start.
  - 2. The app never shows a line about missing sound on the dashboard.
  - 3. The session keeps its own time, on the rule in AMB-11700.
  - 4. The app never asks for a permission to play sound from a widget.
  - 5. A session that starts without sound records the scene the user chose, on the rule in AMB-12002.
  - 6. The app never switches to the silent scene for the user, on the rule in AMB-11802.
  - 7. The app never retries the sound on its own.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the dashboard.
- **Repo placement:** dashboard.
- **Dependencies:** AMB-12100.
- **Acceptance:**
  - [ ] Session starts.
  - [ ] No line about sound.
  - [ ] Time keeps counting.
  - [ ] No permission asked.
  - [ ] Scene kept as chosen.
- **Test plan:** unit (start with no audio output).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a device that cannot play sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12104 What a widget never does

- **Parent / sub-features:** child of AMB-12100, children AMB-12104.1 (no habits), AMB-12104.2 (no reports), AMB-12104.3 (limits)
- **What it does:** Keeps a session widget to sessions and nothing else.
- **Rules and edge cases:**
  - 1. A widget never marks a habit and the app never offers a mark there.
  - 2. A widget never shows a day's total, on the rule in AMB-10100.
  - 3. The app never shows a widget on the session screen.
  - 4. The app never sends a message from a widget.
  - 5. The app never counts a widget's use and never reports one.
  - 6. The app never adds a session widget on the user's behalf.
  - 7. The help states in one sentence that a widget starts a session and opens the session screen.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12100.
- **Acceptance:**
  - [ ] No habit mark.
  - [ ] No day total.
  - [ ] Not on the session screen.
  - [ ] No messages.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the widget's contents.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/dashboard/widgets.tsx` carries no session start at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
