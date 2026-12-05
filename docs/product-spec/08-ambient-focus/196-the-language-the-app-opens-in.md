# 08.196 Ambient focus: the language the app opens in

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's language and direction are set in `apps/web/app/layout.tsx`, a scene's own name lives in `packages/core/src/focus-soundscape.ts`, and the session's record is stored through `packages/db/src/repos/focus-extras.ts`. Changing the language during a session is AMB-5200.

### AMB-19600 The language the app opens in

- **Parent / sub-features:** child of AMB-5200, children AMB-19600.1 (the first launch), AMB-19600.2 (later launches), AMB-19600.3 (limits)
- **What it does:** Picks the words the app opens with, from the user's own choice where they made one and from the device otherwise.
- **Rules and edge cases:**
  - 1. On a first launch the app opens in the device's language when the app has it, and the app never opens in a language the user's device does not use without a reason.
  - 2. A user who has chosen a language opens in that language on every launch, whatever the device says, on the rule in AMB-5200.
  - 3. The app never opens in two languages on one screen, and it never draws a label in a language the rest of the screen does not use.
  - 4. The app never asks the user to pick a language on the first launch, and it never blocks the screen behind that question.
  - 5. The app's first screen after the splash draws in the chosen language and the app never swaps the words after the screen is drawn.
  - 6. A device whose language changed since the last launch keeps the user's own choice, on the rule in AMB-19603.
  - 7. The app's own words at launch never depend on the network and the app never waits for a download to draw them.
- **Data:** the user's chosen language, if they made one.
- **API and events:** none.
- **UI:** the launch screen; states: device language, chosen language.
- **Repo placement:** `apps/web/app/layout.tsx` for the app's language and direction.
- **Dependencies:** AMB-5200.
- **Acceptance:**
  - [ ] Device language used first.
  - [ ] Chosen language kept.
  - [ ] One language on screen.
  - [ ] No language question.
  - [ ] Nothing waits on the network.
- **Test plan:** unit (launch language choice), manual script (launch on a device set to Arabic with no choice made).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` sets the app's language at commit 37105ab and no rule covers the language a first launch picks.
- **Arabic and RTL:** The launch screen follows the chosen language's direction from its first frame.

### AMB-19601 A scene's name in another language

- **Parent / sub-features:** child of AMB-19600, children AMB-19601.1 (the name), AMB-19601.2 (the list), AMB-19601.3 (limits)
- **What it does:** Keeps a scene's name exactly as the user typed it when the app's language changes, and keeps the list in the user's own order.
- **Rules and edge cases:**
  - 1. A scene named by the user keeps its characters whatever language the app is in.
  - 2. A scene the app itself named is shown in the app's language and the app never keeps the old word for it.
  - 3. A scene the user renamed is treated as the user's own name and the app never translates it.
  - 4. The list's order does not change with the language, and the app never re-sorts the scenes alphabetically on a change.
  - 5. A scene name in a script the app's own language does not use draws in its own script, on the rule in AMB-19600.
  - 6. The app never adds a language tag beside a scene's name.
  - 7. A name the user typed in a language they later switch away from stays as typed, on the rule in AMB-13300.
- **Data:** each scene's own name and whether the app or the user gave it.
- **API and events:** none.
- **UI:** the scene list; states: app named, user named.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's name.
- **Dependencies:** AMB-19600, AMB-13300.
- **Acceptance:**
  - [ ] User name kept.
  - [ ] App name translated.
  - [ ] Order unchanged.
  - [ ] No language tag.
  - [ ] Renamed scene kept.
- **Test plan:** unit (name source), manual script (switch language and read the scene list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's name at commit 37105ab and no rule covers a language change.
- **Arabic and RTL:** A scene's name keeps its own direction and the list's own side follows the app.

### AMB-19602 A session's record after the language changes

- **Parent / sub-features:** child of AMB-19600, children AMB-19602.1 (the record), AMB-19602.2 (the user), AMB-19602.3 (limits)
- **What it does:** Draws an old session's record in the app's current language without changing anything the user wrote in it.
- **Rules and edge cases:**
  - 1. The record's own labels draw in the current language and the app never keeps them in the language the session ran in.
  - 2. A note the user wrote on a session keeps its characters, on the rule in AMB-18900.
  - 3. The times and dates in the record are drawn in the current language's format and the app never changes the moments themselves.
  - 4. The app never rewrites a stored record when the language changes and only the way it is drawn changes.
  - 5. A record exported before the change keeps the words it was exported with.
  - 6. The app never shows two languages in one record's labels after the change.
  - 7. A record for a session the device could not keep still shows in the current language, on the rule in AMB-19400.
- **Data:** the session's own record and the user's note.
- **API and events:** none.
- **UI:** the record view; states: before the change, after.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record; `apps/web/app/layout.tsx` for the language.
- **Dependencies:** AMB-19600, AMB-18900.
- **Acceptance:**
  - [ ] Labels in the new language.
  - [ ] Note kept.
  - [ ] Moments unchanged.
  - [ ] Nothing rewritten.
  - [ ] Export unchanged.
- **Test plan:** unit (record labels in two languages), manual script (switch language and open an old session's record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the session record at commit 37105ab and no rule covers a language change.
- **Arabic and RTL:** The record's numbers follow the reader's own setting and the note keeps its own direction.

### AMB-19603 A language the app does not have

- **Parent / sub-features:** child of AMB-19600, children AMB-19603.1 (the language), AMB-19603.2 (the user), AMB-19603.3 (limits)
- **What it does:** Keeps the app usable when the user's device is set to a language the app has no words for, and says which language it is using.
- **Rules and edge cases:**
  - 1. A device in a language the app lacks shows the app in the language the user last chose, and the app never shows blank labels.
  - 2. The app says once which language it is using and the app never shows that line on every launch.
  - 3. The app never draws the app's own words in a mix of two languages because the device language is unknown.
  - 4. A language the app has partly is used whole or not at all, and the app never fills the gaps from a third language word by word.
  - 5. The user can pick a language the app has from the settings whatever their device says.
  - 6. The app never changes the user's device language.
  - 7. A scene's name and a note stay in the user's own script, on the rule in AMB-19601.
- **Data:** the language the user last chose.
- **API and events:** none.
- **UI:** the settings screen; states: language available, language missing.
- **Repo placement:** `apps/web/app/layout.tsx` for the app's language.
- **Dependencies:** AMB-19600.
- **Acceptance:**
  - [ ] Usable in a missing language.
  - [ ] No blank labels.
  - [ ] Said once.
  - [ ] Whole language or none.
  - [ ] Device language untouched.
- **Test plan:** unit (language choice fallback), manual script (set the device to a language the app lacks and launch).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a device language the app lacks at commit 37105ab; the app's language is set in `apps/web/app/layout.tsx`.
- **Arabic and RTL:** A right to left device language never flips a scene's own name.

### AMB-19604 The app's own words in a session's reminder

- **Parent / sub-features:** child of AMB-19600, children AMB-19604.1 (the reminder), AMB-19604.2 (the user), AMB-19604.3 (limits)
- **What it does:** Draws the app's own words in a reminder about a session in the language the user has now, including a reminder set before a change.
- **Rules and edge cases:**
  - 1. A reminder set before a language change draws in the new language and the app never keeps the old words.
  - 2. The reminder's own time does not move with the language and the app never shifts it, on the rule in AMB-16500.
  - 3. A scene's name inside the reminder stays as the user typed it, on the rule in AMB-19601.
  - 4. The app never shows the reminder twice because the language changed.
  - 5. A reminder the user turned off stays off across the change, on the rule in AMB-18400.
  - 6. The app keeps the reminder's own numbers in the reader's setting and never in the language's default.
  - 7. A reminder whose session has passed is not shown in the new language either.
- **Data:** the reminder's own time and the session it names.
- **API and events:** none.
- **UI:** the reminder; states: before the change, after.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx` for the reminder's timing; `apps/web/app/layout.tsx` for the language.
- **Dependencies:** AMB-19600, AMB-16500, AMB-18400.
- **Acceptance:**
  - [ ] New language used.
  - [ ] Time unchanged.
  - [ ] Scene name kept.
  - [ ] Shown once.
  - [ ] Off stays off.
- **Test plan:** unit (reminder text after a language change), manual script (set a reminder, change the language, wait for it).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` holds the reminder timing at commit 37105ab and no rule covers the language of its words.
- **Arabic and RTL:** The reminder follows the app's direction and a scene's name keeps its own.
