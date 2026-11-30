# 08.163 Ambient focus: the app in a language it has no translation for

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Changing the app's language mid-session is AMB-5400 and digits and times are AMB-5200. Strings are read from the web app's own bundle.

### AMB-16300 The app in a language it has no translation for

- **Parent / sub-features:** child of AMB-5400, children AMB-16300.1 (the language), AMB-16300.2 (the app), AMB-16300.3 (limits)
- **What it does:** Keeps the app usable in a language the app has no translation for, without half translated screens.
- **Rules and edge cases:**
  - 1. The app opens in a language it has no translation for in one language throughout and the app never mixes two languages on one screen.
  - 2. The app uses the language it is translated for that is closest to the device's setting and the app never falls back screen by screen.
  - 3. The app never shows a key instead of a word.
  - 4. The app never shows a half translated sentence with one word in another language.
  - 5. The app never changes the device's own language setting.
  - 6. The app never shows a line telling the user their language is missing.
  - 7. The app keeps the reader's numbers and times in the language it fell back to, on the rule in AMB-5200.
- **Data:** the app's own language bundle.
- **API and events:** none.
- **UI:** every screen; states: translated, fallen back.
- **Repo placement:** web app strings (path unknown at 37105ab), app shell.
- **Dependencies:** AMB-5400, AMB-5200.
- **Acceptance:**
  - [ ] One language throughout.
  - [ ] No keys shown.
  - [ ] No mixed sentences.
  - [ ] Device setting untouched.
  - [ ] No line shown.
- **Test plan:** copy review, manual script (set the device to a language with no translation).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a language with no translation at commit 37105ab.
- **Arabic and RTL:** A fallen back language keeps its own direction for the whole screen and the app never flips one block only.

### AMB-16301 A scene name in a language the app has no translation for

- **Parent / sub-features:** child of AMB-16300, children AMB-16301.1 (the name), AMB-16301.2 (the list), AMB-16301.3 (limits)
- **What it does:** Keeps a scene's name readable whatever language the app shows.
- **Rules and edge cases:**
  - 1. A scene's name stays as its author wrote it and the app never translates it.
  - 2. The app keeps the name's own direction inside the list and the app never flips it to match the app's language, on the rule in AMB-5000.
  - 3. The app never shortens a name to fit a shorter label in the fallen back language.
  - 4. The app keeps the name whole in the session screen and the notification, on the rule in AMB-7300.
  - 5. The app never shows a scene without its name because the name's script is unknown to the app.
  - 6. The app never shows a line about a scene's name.
  - 7. The app reads the name with the screen reader in its own direction, on the rule in AMB-5000.
- **Data:** scenes.name stored as written.
- **API and events:** none.
- **UI:** the scene list; states: name in another script.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16300, AMB-11500.
- **Acceptance:**
  - [ ] Name not translated.
  - [ ] Direction kept.
  - [ ] Not shortened.
  - [ ] Shown in the notification.
  - [ ] No line shown.
- **Test plan:** UI (a scene named in another script), manual script (set the app to another language).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers a name in an untranslated language at commit 37105ab.
- **Arabic and RTL:** A name in a right to left script keeps its direction inside a left to right list.

### AMB-16302 A time shown in a language the app has no translation for

- **Parent / sub-features:** child of AMB-16300, children AMB-16302.1 (the time), AMB-16302.2 (the record), AMB-16302.3 (limits)
- **What it does:** Keeps a session's length and its times readable in the fallen back language.
- **Rules and edge cases:**
  - 1. A session's length is written in the fallen back language and the app never leaves its unit in another one.
  - 2. The app keeps the length's digits in the language's own number setting and the app never mixes two number systems, on the rule in AMB-5200.
  - 3. The app never shows a length in minutes only where the app's language writes hours and minutes.
  - 4. The app keeps the record's own labels translated and the app never leaves a label in the app's original language.
  - 5. The app never rounds a length to fit a shorter word.
  - 6. The app never shows a line about a time's language.
  - 7. The app keeps a session's start time in the device's own clock and the app never shifts it for a language.
- **Data:** none.
- **API and events:** none.
- **UI:** the record and the session screen; states: length shown.
- **Repo placement:** web app strings (path unknown).
- **Dependencies:** AMB-16300, AMB-5200, AMB-14000.
- **Acceptance:**
  - [ ] Unit translated.
  - [ ] Digits in one system.
  - [ ] Labels translated.
  - [ ] No rounding.
  - [ ] Start time unchanged.
- **Test plan:** unit (length formatting), manual script (read a record in the fallen back language).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers a length in an untranslated language at commit 37105ab.
- **Arabic and RTL:** The length reads left to right inside a right to left line and the app never mirrors its digits.

### AMB-16303 A language that changes with an app update

- **Parent / sub-features:** child of AMB-16300, children AMB-16303.1 (the update), AMB-16303.2 (the user), AMB-16303.3 (limits)
- **What it does:** Switches a user to their own language when an update brings its translation, without a message.
- **Rules and edge cases:**
  - 1. An app update that adds the user's language shows the app in it at the next start and the app never keeps the fallen back one.
  - 2. The app never switches the language while a session runs, on the rule in AMB-5400.
  - 3. The app keeps the user's own choice of language when they made one and the app never overrides it with the update.
  - 4. The app never asks the user to restart for a language.
  - 5. The app never shows a line about a new language.
  - 6. The app keeps the record and the scene names as they were through the switch.
  - 7. The app never counts a language switch.
- **Data:** the user's own language choice, when they made one.
- **API and events:** none.
- **UI:** every screen; states: fallen back, translated.
- **Repo placement:** web app strings (path unknown), app shell.
- **Dependencies:** AMB-16300, AMB-5400, AMB-8500.
- **Acceptance:**
  - [ ] Own language used after the update.
  - [ ] No switch mid-session.
  - [ ] Own choice kept.
  - [ ] No line shown.
  - [ ] Records unchanged.
- **Test plan:** unit (language added by an update), manual script (install an update with a new language).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a language added by an update at commit 37105ab.
- **Arabic and RTL:** The screen's direction follows the new language and the app never keeps the old one's direction.

### AMB-16304 What a missing translation never does

- **Parent / sub-features:** child of AMB-16300, children AMB-16304.1 (no gap), AMB-16304.2 (no report), AMB-16304.3 (limits)
- **What it does:** Keeps a missing translation from showing as a gap, a report or a message.
- **Rules and edge cases:**
  - 1. A missing translation never shows as a blank label, a key or a row of punctuation.
  - 2. The app never shows a screen half in one language and half in another, on the rule in AMB-16300.
  - 3. The app never reports which translations a user is missing.
  - 4. The app never counts users by the language they fell back to.
  - 5. The app never sends a user a message about a translation.
  - 6. The app never machine translates a scene's name or a user's note.
  - 7. The help states in one sentence that the app uses the closest language it has.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16300, AMB-5400.
- **Acceptance:**
  - [ ] No blank labels.
  - [ ] No mixed screens.
  - [ ] Nothing reported.
  - [ ] No message sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open the app in a language with no translation).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a missing translation may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
