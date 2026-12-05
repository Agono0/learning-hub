# 08.220 Ambient focus: a scene the user hears through a screen reader

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene name in the session screen is AMB-11401, the app's own accessibility rules live in `packages/core/src/a11y.ts`, and a scene's layers are in `packages/core/src/focus-soundscape.ts`.

### AMB-22000 A scene the user hears through a screen reader

- **Parent / sub-features:** child of AMB-11401, children AMB-22000.1 (the reader), AMB-22000.2 (the scene), AMB-22000.3 (limits)
- **What it does:** Lets a listener who uses a screen reader start a scene, and never makes the scene's own sound fight the spoken words.
- **Rules and edge cases:**
  - 1. A listener who starts a scene with a screen reader on hears the spoken controls and the scene at the same time and the app never lowers one for the other on its own, on the rule in AMB-21200.
  - 2. The app never reads a scene's own layers aloud as they start.
  - 3. The app never reads the session's own countdown every second, on the rule in AMB-11401.
  - 4. The app never hides a control from the screen reader because it is drawn small.
  - 5. A listener who turns the screen reader off hears the scene as any other.
  - 6. The app never sends the scene's own sound to the screen reader as words.
  - 7. The app never changes the scene's own volume because the screen reader is on.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: screen reader on.
- **Repo placement:** `packages/core/src/a11y.ts` for the app's own rules; the session screen in `apps/web/src/components`.
- **Dependencies:** AMB-11401.
- **Acceptance:**
  - [ ] Both heard.
  - [ ] Layers not read.
  - [ ] Countdown not read.
  - [ ] Controls reachable.
  - [ ] Volume unchanged.
- **Test plan:** unit (labels present), manual script (start a scene with a screen reader on).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds the app's own accessibility rules at commit 37105ab and no rule covers a scene heard through a screen reader.
- **Arabic and RTL:** The spoken words follow the app's own language and direction.

### AMB-22001 A scene's own name read aloud

- **Parent / sub-features:** child of AMB-22000, children AMB-22001.1 (the name), AMB-22001.2 (the listener), AMB-22001.3 (limits)
- **What it does:** Reads a scene's own name once when a listener reaches it, and never repeats it over the scene.
- **Rules and edge cases:**
  - 1. A scene's own name is read once when the listener moves to it and the app never reads it again on its own, on the rule in AMB-11401.
  - 2. The app never reads a scene's own layers as part of its name.
  - 3. A name in another script is read as the listener's own voice reads it, on the rule in AMB-11403.
  - 4. The app never spells a name letter by letter unless the listener asks.
  - 5. A scene with no name is read as an unnamed scene and the app never reads an empty string, on the rule in AMB-19100.
  - 6. The app never reads a scene's own volume as a figure.
  - 7. A name that is only spaces is not read, on the rule in AMB-19101.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: screen reader on.
- **Repo placement:** `packages/core/src/a11y.ts` for the app's own rules; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-22000.
- **Acceptance:**
  - [ ] Read once.
  - [ ] Layers not read.
  - [ ] Script respected.
  - [ ] No empty string.
  - [ ] Spaces not read.
- **Test plan:** unit (label text), manual script (move through the scene list with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a scene's own name read aloud at commit 37105ab.
- **Arabic and RTL:** The name is read in the script it is written in.

### AMB-22002 A scene with layers a screen reader cannot describe

- **Parent / sub-features:** child of AMB-22000, children AMB-22002.1 (the layers), AMB-22002.2 (the listener), AMB-22002.3 (limits)
- **What it does:** Says what a scene holds without reading every layer, and never leaves a listener guessing what they will hear.
- **Rules and edge cases:**
  - 1. A scene with many layers is read with a short line about how many it holds and the app never reads each one, on the rule in AMB-19504.
  - 2. The app never describes a layer's own sound with words the publisher did not write.
  - 3. A scene with one layer is read as one layer and the app never says the number.
  - 4. The app never reads a layer the listener muted, on the rule in AMB-20600.
  - 5. The app never reads a scene's own length as words.
  - 6. The app never describes a scene the listener is already hearing.
  - 7. The app never reads a scene's own colour or its picture.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: screen reader on.
- **Repo placement:** `packages/core/src/a11y.ts` for the app's own rules; `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-22000.
- **Acceptance:**
  - [ ] Short line only.
  - [ ] Publisher's words only.
  - [ ] One layer said plainly.
  - [ ] Muted layers not read.
  - [ ] No length read.
- **Test plan:** unit (description text), manual script (listen to a scene with five layers through a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers how a scene's layers are described aloud at commit 37105ab.
- **Arabic and RTL:** The line follows the app's own direction.

### AMB-22003 A session started with a screen reader on

- **Parent / sub-features:** child of AMB-22000, children AMB-22003.1 (the start), AMB-22003.2 (the listener), AMB-22003.3 (limits)
- **What it does:** Confirms a session started without covering the scene with spoken words, and never leaves a listener unsure whether it began.
- **Rules and edge cases:**
  - 1. A session started with a screen reader on is confirmed once and the app never reads the confirmation over the first seconds of the scene.
  - 2. The app never reads the scene's own fade, on the rule in AMB-21000.
  - 3. A session started from a widget with a screen reader on is confirmed the same way, on the rule in AMB-12100.
  - 4. The app never reads the session's own end twice, on the rule in AMB-11100.
  - 5. The app never reads a pause the listener did not make, on the rule in AMB-19700.
  - 6. The app never keeps reading after the listener turns the screen reader off.
  - 7. The app never changes the scene's own sound because a session started.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: started.
- **Repo placement:** `packages/core/src/a11y.ts` for the app's own rules; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22000.
- **Acceptance:**
  - [ ] One confirmation.
  - [ ] Not over the scene.
  - [ ] End read once.
  - [ ] Nothing unasked.
  - [ ] Stops when turned off.
- **Test plan:** unit (announcement), manual script (start a session with a screen reader on).
- **Sources:** our design.
- **Baseline:** no rule covers a session started with a screen reader at commit 37105ab.
- **Arabic and RTL:** The confirmation follows the app's own direction.

### AMB-22004 What a screen reader never changes

- **Parent / sub-features:** child of AMB-22000, children AMB-22004.1 (the limits), AMB-22004.2 (the listener), AMB-22004.3 (limits)
- **What it does:** Keeps spoken words a way of reaching the app, and never a change to a scene, a session, or a record.
- **Rules and edge cases:**
  - 1. A screen reader never changes a scene's own layers, its own volume, or its own name, on the rule in AMB-19501.
  - 2. A screen reader never changes a session's own length, on the rule in AMB-19700.
  - 3. A screen reader never changes what a session's own record holds, on the rule in AMB-19704.
  - 4. A screen reader never changes a scene the listener shares, on the rule in AMB-16700.
  - 5. A screen reader never changes the app's own chime, on the rule in AMB-11104.
  - 6. A screen reader never changes the app's own volume, on the rule in AMB-21200.
  - 7. A screen reader never leaves a session running after the listener leaves it, on the rule in AMB-22003.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any.
- **Repo placement:** `packages/core/src/a11y.ts` for the app's own rules; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22000.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Length unchanged.
  - [ ] Record clean.
  - [ ] Volume unchanged.
  - [ ] Nothing left running.
- **Test plan:** unit (no stored change), manual script (run a session with a screen reader on and read its settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a screen reader never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
