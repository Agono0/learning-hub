# 08.126 Ambient focus: a scene that plays too loud

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's `defaultVolume`. A scene's volume is AMB-9600 and the phone's own level is AMB-12303.

### AMB-12600 A scene that starts louder than the user expects

- **Parent / sub-features:** child of AMB-9600, children AMB-12600.1 (the start), AMB-12600.2 (the level), AMB-12600.3 (limits)
- **What it does:** Starts a scene at the app's own level for it and never above the phone's own setting.
- **Rules and edge cases:**
  - 1. A scene starts at the app's own level for that scene and the app never starts one louder than its own default.
  - 2. The phone's own level caps what a user hears and the app never raises it.
  - 3. The app never ramps a scene up over time and never starts it quiet and raises it.
  - 4. A scene that starts while another app is playing sound starts at its own level and the app never turns the other app down.
  - 5. The app never asks for control of the phone's level.
  - 6. A user who set a level hears that level at the next start, on the rule in AMB-12303.
  - 7. The app never shows a warning about loud sound and never shows a level figure.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] App's own level used.
  - [ ] Phone's level respected.
  - [ ] No ramp up.
  - [ ] Other app untouched.
  - [ ] No warning.
- **Test plan:** device check of three scenes at their defaults.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's `defaultVolume` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12601 A level the user set high

- **Parent / sub-features:** child of AMB-12600, children AMB-12601.1 (the setting), AMB-12601.2 (the next start), AMB-12601.3 (limits)
- **What it does:** Keeps a user's own high level for that scene and nothing higher.
- **Rules and edge cases:**
  - 1. A level a user set is kept for that scene and the app never resets it to the scene's own default.
  - 2. The app never sets a level above its own highest step and never accepts one.
  - 3. A level set for one scene never applies to another, on the rule in AMB-9600.
  - 4. The app never asks whether the level is too high.
  - 5. A user who lowers the level during a session hears the change at once.
  - 6. The app never shows a number for the level and never shows a percentage.
  - 7. The app never sends a level anywhere.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12600.
- **Acceptance:**
  - [ ] User's level kept.
  - [ ] Highest step enforced.
  - [ ] Per scene only.
  - [ ] No question asked.
  - [ ] Nothing sent.
- **Test plan:** unit (level per scene), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `defaultVolume` is carried per scene in `packages/core/src/focus-soundscape.ts` at commit 37105ab and no user level is stored.
- **Arabic and RTL:** Direction independent.

### AMB-12602 A scene that is loud and a session that ends

- **Parent / sub-features:** child of AMB-12600, children AMB-12602.1 (the end), AMB-12602.2 (the chime), AMB-12602.3 (limits)
- **What it does:** Keeps a loud scene from carrying its level into the chime at the end.
- **Rules and edge cases:**
  - 1. A chime plays at its own level and the app never plays it at a scene's level, on the rule in AMB-12001.
  - 2. The scene stops before the chime, on the rule in AMB-12000.
  - 3. The app never raises the chime to be heard over a scene.
  - 4. A session ended during a loud scene plays one chime and the app never repeats it.
  - 5. The app never plays a chime at the phone's highest level and never asks for it.
  - 6. The app never changes the chime's own sound for a scene.
  - 7. The app never warns that the chime will be loud.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12600.
- **Acceptance:**
  - [ ] Chime at its own level.
  - [ ] Scene stops first.
  - [ ] One chime.
  - [ ] No warning.
  - [ ] No change to the chime.
- **Test plan:** device check of the chime after a loud scene.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` carries `playChime` at commit 37105ab and nothing ties it to a scene's level.
- **Arabic and RTL:** Direction independent.

### AMB-12603 A scene heard by other people

- **Parent / sub-features:** child of AMB-12600, children AMB-12603.1 (the words), AMB-12603.2 (the app's part), AMB-12603.3 (limits)
- **What it does:** Says nothing about who might hear a scene, and never turns a scene down on the user's behalf.
- **Rules and edge cases:**
  - 1. The app never warns that other people may hear a scene.
  - 2. The app never lowers a scene because a headset is not plugged in, on the rule in AMB-12300.
  - 3. The app never shows a line about a quiet place or a shared room.
  - 4. The app never asks the user to use a headset.
  - 5. The app never detects other people and never reacts to a room.
  - 6. The app never sends a notice to anyone about a scene.
  - 7. The app never shows a level for a scene in a shared room.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12600.
- **Acceptance:**
  - [ ] No warning about others.
  - [ ] No automatic lowering.
  - [ ] No room detection.
  - [ ] No notice sent.
  - [ ] No level shown.
- **Test plan:** copy review, check no output detection.
- **Sources:** our design.
- **Baseline:** `[ ]` no room or output detection exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12604 What a loud scene never does

- **Parent / sub-features:** child of AMB-12600, children AMB-12604.1 (no cap change), AMB-12604.2 (no report), AMB-12604.3 (limits)
- **What it does:** Keeps the app's own levels fixed and out of its reporting.
- **Rules and edge cases:**
  - 1. The app never raises its own highest level for a scene and never adds a louder step.
  - 2. The app never counts how often a scene plays at its highest level.
  - 3. The app never reports a level anywhere.
  - 4. The app never shows a level in a session's record, on the rule in AMB-9100.
  - 5. The app never sends a level with a record.
  - 6. The app never changes a scene's own default because a user set a level.
  - 7. The help states in one sentence that a scene plays at its own level or the user's, never louder.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12600.
- **Acceptance:**
  - [ ] Highest step unchanged.
  - [ ] No counts.
  - [ ] Nothing reported.
  - [ ] Nothing sent with a record.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (scene default after a user level).
- **Sources:** our design.
- **Baseline:** `[ ]` no level report exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
