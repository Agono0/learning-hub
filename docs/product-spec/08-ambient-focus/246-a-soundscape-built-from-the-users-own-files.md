# 08.246 Ambient focus: a soundscape built from the user's own files

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Soundscape layering is AMB-200, the audio engine is `apps/web/src/lib/audio-engine.ts`, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-24600 A soundscape built from the user's own files

- **Parent / sub-features:** child of AMB-200, children AMB-24600.1 (the layer), AMB-24600.2 (the user), AMB-24600.3 (limits)
- **What it does:** Lets a user add a sound from a file on their own device as one layer of a soundscape, and never uploads the file anywhere.
- **Rules and edge cases:**
  - 1. A user's own file plays as one layer beside the built in ones, on the rule in AMB-200.
  - 2. The app never sends the user's own file off their device, on the rule in AMB-24604.
  - 3. A layer from a file keeps the user's own level and loop setting, on the rule in AMB-9600.
  - 4. The app never plays a file the user did not pick, on the rule in AMB-24601.
  - 5. A file the app cannot decode shows as a plain line and never as a layer, on the rule in AMB-24602.
  - 6. The app never counts a file layer as one of the built in parts, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A user who removes a file layer keeps the rest of the soundscape, on the rule in AMB-200.
- **Data:** the soundscape's own layers and the file's own handle.
- **API and events:** none.
- **UI:** the soundscape editor; states: file layer.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the soundscape's own layers.
- **Dependencies:** AMB-200.
- **Acceptance:**
  - [ ] File plays as a layer.
  - [ ] Nothing uploaded.
  - [ ] Level kept.
  - [ ] Only picked files.
  - [ ] Rest kept on removal.
- **Test plan:** unit (file layer stored), manual script (add a file and play the soundscape).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a soundscape's own layers at commit 37105ab and no rule covers a layer from a file.
- **Arabic and RTL:** Direction independent.

### AMB-24601 A file the user's own device no longer has

- **Parent / sub-features:** child of AMB-24600, children AMB-24601.1 (the loss), AMB-24601.2 (the user), AMB-24601.3 (limits)
- **What it does:** Keeps a soundscape from breaking when a file it used is gone, and never plays a different sound in its place.
- **Rules and edge cases:**
  - 1. A layer whose file is gone shows as missing, on the rule in AMB-24600.
  - 2. The app never plays another sound in the missing layer's place, on the rule in AMB-24604.
  - 3. A user who plays a soundscape with a missing layer hears the rest, on the rule in AMB-200.
  - 4. The app never drops a missing layer from the soundscape on its own, on the rule in AMB-24603.
  - 5. A user who picks the file again finds the layer working, on the rule in AMB-24600.
  - 6. The app never tells the user which folder the file was in.
  - 7. A missing layer never stops a session from starting, on the rule in AMB-24500.
- **Data:** the soundscape's own layers and the file's own handle.
- **API and events:** none.
- **UI:** the soundscape editor; states: file missing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the soundscape's own layers.
- **Dependencies:** AMB-24600.
- **Acceptance:**
  - [ ] Missing shown.
  - [ ] No substitute.
  - [ ] Rest plays.
  - [ ] Layer kept.
  - [ ] Session starts.
- **Test plan:** unit (missing file), manual script (remove a file and play the soundscape).
- **Sources:** our design.
- **Baseline:** no rule covers a file the device no longer has at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24602 A file the app cannot decode

- **Parent / sub-features:** child of AMB-24600, children AMB-24602.1 (the refuse), AMB-24602.2 (the user), AMB-24602.3 (limits)
- **What it does:** Tells a user plainly that a file will not play, and never adds a layer that stays silent.
- **Rules and edge cases:**
  - 1. A file the app cannot decode is refused with a plain line, on the rule in AMB-24600.
  - 2. The app never adds a refused file as a silent layer, on the rule in AMB-24604.
  - 3. A user who picks a refused file keeps their soundscape as it was, on the rule in AMB-200.
  - 4. The app never guesses at a file's own format from its name alone, on the rule in AMB-24601.
  - 5. A file that is too long for a layer is refused the same way, on the rule in AMB-24603.
  - 6. The app never converts a file on the user's behalf, on the rule in AMB-24604.
  - 7. A refused file leaves the user's own record with nothing in it, on the rule in AMB-24600.
- **Data:** the soundscape's own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: refused.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the soundscape's own layers.
- **Dependencies:** AMB-24600.
- **Acceptance:**
  - [ ] Plain refusal.
  - [ ] No silent layer.
  - [ ] Soundscape unchanged.
  - [ ] Nothing converted.
  - [ ] Record clean.
- **Test plan:** unit (refuse path), manual script (pick a file the app cannot decode).
- **Sources:** our design.
- **Baseline:** no rule covers a file the app cannot decode at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24603 A soundscape the user shares without their files

- **Parent / sub-features:** child of AMB-24600, children AMB-24603.1 (the share), AMB-24603.2 (the user), AMB-24603.3 (limits)
- **What it does:** Lets a user share a soundscape's own recipe and never the files they added to it.
- **Rules and edge cases:**
  - 1. A shared soundscape carries its own built in layers and leaves file layers out, on the rule in AMB-24604.
  - 2. The app never sends another person the user's own file, on the rule in AMB-24600.
  - 3. A person who opens a shared soundscape with file layers left out sees a plain line, on the rule in AMB-24601.
  - 4. The app never tells the person which files the user had.
  - 5. A user who shares a soundscape with no file layers shares it whole, on the rule in AMB-200.
  - 6. The app never counts a left out layer as a broken one for the person, on the rule in AMB-24601.
  - 7. A shared soundscape plays on the other person's device without the user's own files, on the rule in AMB-200.
- **Data:** the soundscape's own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: shared.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the soundscape's own layers.
- **Dependencies:** AMB-24600.
- **Acceptance:**
  - [ ] Files left out.
  - [ ] Nothing sent.
  - [ ] Plain line for the other person.
  - [ ] No file names shared.
  - [ ] Plays without them.
- **Test plan:** unit (share payload), manual script (share a soundscape with a file layer).
- **Sources:** our design.
- **Baseline:** no rule covers a shared soundscape with the user's own files at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24604 What a file layer never changes

- **Parent / sub-features:** child of AMB-24600, children AMB-24604.1 (the limits), AMB-24604.2 (the user), AMB-24604.3 (limits)
- **What it does:** Keeps a file layer a layer, and never a copy of the user's file, a change to their own storage, or a claim about the sound's rights.
- **Rules and edge cases:**
  - 1. A file layer never copies the user's own file into the app's own storage, on the rule in AMB-24600.
  - 2. A file layer never changes the user's own storage or their file, on the rule in AMB-24602.
  - 3. A file layer never changes the soundscape's own built in layers, on the rule in AMB-200.
  - 4. A file layer never changes the user's own record of listening, on the rule in AMB-15603.
  - 5. A file layer never reaches another user's device, on the rule in AMB-24603.
  - 6. A file layer never changes the app's own sound settings, on the rule in AMB-9600.
  - 7. A file layer never claims the sound is free to share, on the rule in AMB-24603.
- **Data:** none.
- **API and events:** none.
- **UI:** the soundscape editor; states: any file layer.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the soundscape's own layers.
- **Dependencies:** AMB-24600.
- **Acceptance:**
  - [ ] No copy made.
  - [ ] Storage untouched.
  - [ ] Built in layers untouched.
  - [ ] Nothing shared.
  - [ ] Settings untouched.
- **Test plan:** unit (no copy written), manual script (add a file and inspect the app's own storage).
- **Sources:** our design.
- **Baseline:** no rule covers what a file layer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
