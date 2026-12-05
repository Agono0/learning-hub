# 08.131 Ambient focus: a scene's own description

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's `description`. The scene list is AMB-4000 and a scene's name is AMB-11400.

### AMB-13100 A line about what a scene is

- **Parent / sub-features:** child of AMB-4000, children AMB-13100.1 (the line), AMB-13100.2 (the list), AMB-13100.3 (limits)
- **What it does:** Puts one short line under a scene's name so a user knows what it sounds like.
- **Rules and edge cases:**
  - 1. A scene's line is the app's own and the app never shows a line a user wrote.
  - 2. The line sits under the scene's name in its own row and the app never shows it on the session screen.
  - 3. The line is one short sentence and the app never shows a paragraph.
  - 4. The app never shows a line for a scene that has none and never writes one in its place.
  - 5. The app never shows the line in the scene bar and never shows it twice.
  - 6. A scene's line never names another app or a recording.
  - 7. The app never counts how often a line is read.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] App's own line.
  - [ ] In the row only.
  - [ ] One sentence.
  - [ ] Nothing written in its place.
  - [ ] No counts.
- **Test plan:** visual check of the scene list, copy review of every line.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's `description` at commit 37105ab.
- **Arabic and RTL:** The line follows the device's language.

### AMB-13101 A line in another language

- **Parent / sub-features:** child of AMB-13100, children AMB-13101.1 (the words), AMB-13101.2 (the row), AMB-13101.3 (limits)
- **What it does:** Keeps a scene's line readable in the device's language and direction.
- **Rules and edge cases:**
  - 1. A scene's line shows in the device's language and the app never shows two languages in one row.
  - 2. A line in Arabic draws right to left and the app never forces it the other way.
  - 3. The app never mixes an English word into an Arabic line.
  - 4. A device whose language the app does not carry shows the app's own words and the app says nothing about it.
  - 5. The app never transliterates a scene's name or its line.
  - 6. The app never adds a direction mark to a line.
  - 7. The app never translates a line after a session has recorded the scene's name.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13100.
- **Acceptance:**
  - [ ] Device's language.
  - [ ] Direction kept.
  - [ ] No mixed language.
  - [ ] Fallback stated.
  - [ ] No direction marks.
- **Test plan:** visual check in both languages.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries a single `description` per scene at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### AMB-13102 A line longer than its row

- **Parent / sub-features:** child of AMB-13100, children AMB-13102.1 (the cut), AMB-13102.2 (the name), AMB-13102.3 (limits)
- **What it does:** Keeps a long line from pushing a scene's name out of its row.
- **Rules and edge cases:**
  - 1. A line longer than its row is cut with a mark and the app never wraps it to a second line.
  - 2. The scene's name stays whole above it and the app never cuts the name to make room.
  - 3. Every row keeps the same height and the app never lets one grow for a long line.
  - 4. The app never shortens a line in its own words.
  - 5. The app never shows the full line on a press and never adds a way to read it.
  - 6. The app never shows a line at a smaller size than the app's own.
  - 7. The app never counts a line's letters.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13100.
- **Acceptance:**
  - [ ] Cut with a mark.
  - [ ] Name whole.
  - [ ] Equal heights.
  - [ ] Never rewritten.
  - [ ] No full line on a press.
- **Test plan:** visual check with the longest line on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no scene row rule exists for a description at commit 37105ab.
- **Arabic and RTL:** The row follows the device's direction.

### AMB-13103 A line and the silent scene

- **Parent / sub-features:** child of AMB-13100, children AMB-13103.1 (the line), AMB-13103.2 (the words), AMB-13103.3 (limits)
- **What it does:** Keeps the silent scene's line plain and free of a claim about the phone.
- **Rules and edge cases:**
  - 1. The silent scene's line says what it is in the app's own words and the app never says the phone is quiet.
  - 2. The line never promises silence from other apps, on the rule in AMB-11601.
  - 3. The app never shows a line about the phone's volume.
  - 4. The app never shows a crossed out speaker beside the line.
  - 5. The line sits in the silent scene's row like any other, on the rule in AMB-13100.
  - 6. The app never changes the line for a device whose sound is off.
  - 7. The app never counts how often the silent scene is chosen, on the rule in AMB-11604.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13100.
- **Acceptance:**
  - [ ] App's own words.
  - [ ] No claim about the phone.
  - [ ] No volume line.
  - [ ] No mute mark.
  - [ ] No counts.
- **Test plan:** copy review, visual check of the silent row.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` carries the `none` scene's description at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### AMB-13104 What a scene's line never does

- **Parent / sub-features:** child of AMB-13100, children AMB-13104.1 (no promise), AMB-13104.2 (no report), AMB-13104.3 (limits)
- **What it does:** Keeps a scene's line a plain description and not a claim about health or results.
- **Rules and edge cases:**
  - 1. A line never promises focus, sleep or a result of any kind.
  - 2. A line never names a condition or a treatment.
  - 3. The app never shows a line about how a scene was made.
  - 4. The app never shows a credit or an author beside a line.
  - 5. The app never sends a line anywhere.
  - 6. The app never shows a line in a session's record, on the rule in AMB-9100.
  - 7. The help states in one sentence that each scene carries a short line about what it sounds like.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-13100.
- **Acceptance:**
  - [ ] No promise.
  - [ ] No condition named.
  - [ ] No credit.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review of every line.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule on a scene's description copy exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
