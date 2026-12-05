# 08.115 Ambient focus: a scene's name that runs long

**Status:** reachable - `packages/core/src/ambient/scene-catalog.ts` exists and the import graph reaches it; `packages/core/tests/ambient-scene-catalog.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/components/SoundscapeBar.tsx`. The scene list on a phone is AMB-10300; a scene's volume is AMB-9600.

### AMB-11400 A scene name longer than its row

- **Parent / sub-features:** child of AMB-4000, children AMB-11400.1 (cutting), AMB-11400.2 (the full name), AMB-11400.3 (limits)
- **What it does:** Keeps a long scene name readable in the scene bar without the row growing a second line.
- **Rules and edge cases:**
  - 1. A name longer than its space is cut with a mark at the row's edge, and the app never wraps it to a second line.
  - 2. The app never shortens a scene's name in the app's own words and never shows initials in its place.
  - 3. A name cut with a mark keeps at least a few letters, on the rule in AMB-10302.
  - 4. A scene's name is the app's own and never a user's, so no name is ever empty and none is ever cut to nothing.
  - 5. A scene's name follows its own direction and sits where the row puts it, and the app never reorders it.
  - 6. The app never shows a scene's name in two places in the same row.
  - 7. The app never counts a name's letters or shows a limit.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Cut with a mark.
  - [ ] Never wrapped.
  - [ ] A few letters kept.
  - [ ] Direction kept.
  - [ ] One place in the row.
- **Test plan:** visual check of a long name on a phone and a desktop.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/SoundscapeBar.tsx` draws a scene's name in its row and nothing sets a cutting rule.
- **Arabic and RTL:** A name in Arabic reads right to left in the row.

### AMB-11401 A scene name in the session screen

- **Parent / sub-features:** child of AMB-11400, children AMB-11401.1 (the line), AMB-11401.2 (a long name), AMB-11401.3 (limits)
- **What it does:** Keeps a long scene name from pushing the session's time out of place.
- **Rules and edge cases:**
  - 1. The session screen shows the scene's name under the time, cut with a mark where it runs long.
  - 2. The session's time stays where it was whatever the name's length, and the app never moves it to make room.
  - 3. A name cut with a mark opens nothing, since the scene is chosen from the row and not from this line.
  - 4. The app never shows the scene's name twice on the session screen.
  - 5. The app never puts the scene's name over the time and never draws it as a background.
  - 6. At the largest text setting the name takes one line and the time keeps its size.
  - 7. The app never shows a scene's name in the tab, on the rule in DSG-11004.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-11400.
- **Acceptance:**
  - [ ] Name under the time.
  - [ ] Time never moved.
  - [ ] Cut name opens nothing.
  - [ ] One place only.
  - [ ] One line at the largest setting.
- **Test plan:** visual check of the session screen with a long name at two text settings.
- **Sources:** our design.
- **Baseline:** `[ ]` no session screen line for a scene's name exists.
- **Arabic and RTL:** The line follows the device's direction.

### AMB-11402 A scene name in the record

- **Parent / sub-features:** child of AMB-11400, children AMB-11402.1 (the line), AMB-11402.2 (cutting), AMB-11402.3 (limits)
- **What it does:** Keeps a long scene name readable in a session's record line.
- **Rules and edge cases:**
  - 1. A session's line shows the scene's name after its minutes, cut with a mark where the line runs out.
  - 2. The app never drops the scene's name to fit the minutes and never drops the minutes to fit the name.
  - 3. A cut name keeps at least a few letters, on the rule in AMB-10502.
  - 4. The app never shows a scene's name in a day's total line.
  - 5. A week's bars carry no scene names, on the rule in AMB-10100.
  - 6. The app never shows a scene's name in a note's place and never merges the two lines.
  - 7. The app never renames a scene in a record because the app's own name for it changed later.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11400.
- **Acceptance:**
  - [ ] Name after the minutes.
  - [ ] Nothing dropped.
  - [ ] A few letters kept.
  - [ ] Not in the total line.
  - [ ] Record keeps the old name.
- **Test plan:** unit (record line with a long name), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no session line draws a scene's name.
- **Arabic and RTL:** The line follows the device's language.

### AMB-11403 A scene name that is not in the app's language

- **Parent / sub-features:** child of AMB-11400, children AMB-11403.1 (translation), AMB-11403.2 (direction), AMB-11403.3 (limits)
- **What it does:** Keeps a scene's name in the device's language and readable when that language runs right to left.
- **Rules and edge cases:**
  - 1. A scene's name is the app's own and shows in the device's language, on the rule in AMB-11400.
  - 2. A name in Arabic draws right to left in the row and in the record, and the app never forces it the other way.
  - 3. The app never shows two languages in one scene's name.
  - 4. A name that holds a number, as in a scene numbered by the app, keeps its figure where the language puts it.
  - 5. The app never adds a direction mark to a scene's name.
  - 6. A device whose language the app does not carry shows the name in the app's own words and the app says nothing about it.
  - 7. The app never translates a scene's name after it has been recorded.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar, the record view.
- **Repo placement:** strings.
- **Dependencies:** AMB-11400.
- **Acceptance:**
  - [ ] Name in the device's language.
  - [ ] Direction kept.
  - [ ] One language per name.
  - [ ] No direction marks.
  - [ ] Record keeps the name it had.
- **Test plan:** visual check in both languages, unit (record after a language change).
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[x]` corrected 2026-12-02: scene names come from the scene catalog (`packages/core/src/ambient/scene-catalog.ts`) and nothing sets their direction.
- **Arabic and RTL:** This entry is the direction case.

### AMB-11404 What a long scene name does not change

- **Parent / sub-features:** child of AMB-11400, children AMB-11404.1 (no renaming), AMB-11404.2 (no tooltip), AMB-11404.3 (limits)
- **What it does:** Keeps a name's length from changing the app's own words or adding a way to read them.
- **Rules and edge cases:**
  - 1. The app never offers a user a way to rename a scene, and a name's length never prompts one.
  - 2. The app never shows a scene's full name on a press, a hover or a long press, and no such control exists.
  - 3. The app never adds a second line under the row for a long name.
  - 4. The app never widens the row for a long name and never narrows another row to match.
  - 5. The app never sorts the scene list by name length.
  - 6. No copy says a scene's name can be changed.
  - 7. The help states in one sentence that scenes carry the app's own names.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11400.
- **Acceptance:**
  - [ ] No renaming.
  - [ ] No full name on a press.
  - [ ] No second line.
  - [ ] Rows keep their width.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no rename path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene rename exists.
- **Arabic and RTL:** The sentence is translated.
