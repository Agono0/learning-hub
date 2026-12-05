# 08.108 Ambient focus: the app opened from a shortcut

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/shortcut-overrides.ts` and `apps/web/app/`. A session from a page is AMB-10200; the first run is AMB-10000.

### AMB-10700 A shortcut that starts a session

- **Parent / sub-features:** child of AMB-1000, children AMB-10700.1 (the shortcut), AMB-10700.2 (the start), AMB-10700.3 (limits)
- **What it does:** Starts a session when a user opens the app from a shortcut, without a press on the start control.
- **Rules and edge cases:**
  - 1. A shortcut a user adds to their device's home screen opens the app and starts a session at the app's own length.
  - 2. The session starts with the scene the user last chose, and the app never starts with no scene.
  - 3. Where a session already runs, opening from a shortcut brings the running session forward and starts nothing.
  - 4. The app never starts a session from a shortcut when the app was already open and the user only returned to it.
  - 5. The app never asks the user to confirm the start and never shows a screen before it.
  - 6. A shortcut start is recorded as any session is, and the app never marks it as started another way.
  - 7. The app never adds a shortcut to a device on its own and never asks a user to add one.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** app shell.
- **Dependencies:** AMB-1000.
- **Acceptance:**
  - [ ] Shortcut starts a session.
  - [ ] Last scene used.
  - [ ] Running session brought forward.
  - [ ] No confirmation screen.
  - [ ] No shortcut added by the app.
- **Test plan:** device check of a home screen shortcut, with and without a running session.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/shortcut-overrides.ts` holds the app's keyboard shortcuts and no device shortcut starts a session.
- **Arabic and RTL:** The session screen follows the device's language.

### AMB-10701 A keyboard shortcut for a session

- **Parent / sub-features:** child of AMB-10700, children AMB-10701.1 (the key), AMB-10701.2 (changing it), AMB-10701.3 (limits)
- **What it does:** Starts and stops a session from the keyboard on a device that has one, on a key the app already uses for shortcuts.
- **Rules and edge cases:**
  - 1. One key starts a session and the same key stops it, and the app never uses two keys for the one action.
  - 2. A user may change the key in the app's shortcut settings, on the rule the shortcut file already sets.
  - 3. The app never takes a key that the device or the browser uses for its own purpose, and a clash is refused in one line.
  - 4. The key works only while the app's window has focus, and the app never takes a key system wide.
  - 5. The app never starts a session from a key while a text field has the cursor, so typing never starts one.
  - 6. A shortcut start is recorded as any session is, and the app never marks it.
  - 7. The app never shows a list of shortcuts over a session and never covers the session's time.
- **Data:** session, shortcuts.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] One key for start and stop.
  - [ ] Changeable in settings.
  - [ ] Clash refused in one line.
  - [ ] Focus only.
  - [ ] Never fires in a text field.
- **Test plan:** unit (key paths, a clash), device check with the cursor in a field.
- **Sources:** our design.
- **Baseline:** `[ ]` the app's shortcuts come from `shortcut-overrides.ts` and no shortcut starts a session.
- **Arabic and RTL:** Direction independent.

### AMB-10702 A shortcut that arrives with a length

- **Parent / sub-features:** child of AMB-10700, children AMB-10702.1 (the length), AMB-10702.2 (a scene), AMB-10702.3 (limits)
- **What it does:** Decides whether a shortcut can carry a length or a scene, and keeps it to one action.
- **Rules and edge cases:**
  - 1. A shortcut starts the app's own length and carries no length of its own, and the app offers no way to make one that does.
  - 2. A shortcut carries no scene and never changes the scene a user chose.
  - 3. The app never creates a shortcut for a particular length from a page, a design or a session's history.
  - 4. A user who wants a shorter session starts one and stops it, and the app does not add a length to a shortcut for that.
  - 5. The app never makes two shortcuts that differ by length and never shows a list of shortcuts in the app's settings beyond the keys.
  - 6. A shortcut's start is the same however the app was opened, on the rule in AMB-10700.
  - 7. The app never reads a length out of the shortcut's name.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** app shell.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] One length, the app's own.
  - [ ] No scene in a shortcut.
  - [ ] No shortcuts for lengths.
  - [ ] No list of shortcuts beyond keys.
  - [ ] Nothing read from a name.
- **Test plan:** check the shortcut's parts, unit (start paths).
- **Sources:** our design.
- **Baseline:** `[ ]` no device shortcut exists.
- **Arabic and RTL:** Direction independent.

### AMB-10703 A shortcut pressed by mistake

- **Parent / sub-features:** child of AMB-10700, children AMB-10703.1 (undo), AMB-10703.2 (the record), AMB-10703.3 (limits)
- **What it does:** Keeps a session started by a stray press from counting.
- **Rules and edge cases:**
  - 1. A session stopped in its first minute records nothing, on the rule in AMB-9303, whatever started it.
  - 2. The stop is the same key that started it, so a second press ends a session started by mistake.
  - 3. The app never asks whether the session was meant and never offers to undo it.
  - 4. The app never treats a shortcut start as more or less intended than a press on the control.
  - 5. A session started by mistake and stopped after its first minute counts as any session, on the rule in AMB-9303.
  - 6. The app never keeps a count of sessions stopped in their first minute.
  - 7. The app never disables the shortcut after a stray press.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] First minute records nothing.
  - [ ] Second press stops.
  - [ ] No question asked.
  - [ ] No count of stray sessions.
  - [ ] Shortcut stays on.
- **Test plan:** unit (start and stop within a minute), device check of a double press.
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut start and no first minute rule exist.
- **Arabic and RTL:** Direction independent.

### AMB-10704 What a shortcut does not promise

- **Parent / sub-features:** child of AMB-10700, children AMB-10704.1 (no background start), AMB-10704.2 (no widget), AMB-10704.3 (limits)
- **What it does:** Keeps a shortcut to opening the app, and out of starting sessions behind the user's back.
- **Rules and edge cases:**
  - 1. A shortcut opens the app and starts a session in the open, and the app never starts one in the background.
  - 2. The app has no widget and no lock screen control, and a shortcut never adds one.
  - 3. The app never starts a session from a link, a message or a web address, on the rule in AMB-10204.
  - 4. The app never schedules a session to start at a time, by shortcut or otherwise.
  - 5. The app never tells a user how many sessions a shortcut started.
  - 6. No copy calls a shortcut a routine, a habit or an automation.
  - 7. The help states in one sentence that a shortcut opens the app and starts a session at the app's own length.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] Nothing in the background.
  - [ ] No widget or lock screen control.
  - [ ] No start from a link.
  - [ ] No scheduled start.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no widget or schedule path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no shortcut start exists.
- **Arabic and RTL:** The sentence is translated.
