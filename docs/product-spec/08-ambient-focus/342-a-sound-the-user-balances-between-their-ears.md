# 08.342 Ambient focus: a sound the user balances between their ears

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays a sound is AMB-33000, the sound graph is `apps/web/src/lib/audio-graph.ts`, and the user's own volume per sound is AMB-32600.

### AMB-34200 A sound the user balances between their ears

- **Parent / sub-features:** child of AMB-33000, children AMB-34200.1 (the balance), AMB-34200.2 (the user), AMB-34200.3 (limits)
- **What it does:** Lets a user move one sound left or right between their ears, and never moves the whole scene with it.
- **Rules and edge cases:**
  - 1. A user moves one sound left or right, on the rule in AMB-33000.
  - 2. The app never moves the whole scene with one sound, on the rule in AMB-34204.
  - 3. A user who moves it sees the position in plain words, on the rule in AMB-34200.
  - 4. The app never changes the sound's own volume for the balance, on the rule in AMB-32600.
  - 5. A user who listens with one ear sees the same setting kept, on the rule in AMB-34202.
  - 6. The app never counts a balance as a sound swap, on the rule in AMB-34204.
  - 7. A user who moves it back sees the middle again, on the rule in AMB-34201.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene editor; states: balance set.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound graph.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] One sound moves.
  - [ ] Scene unmoved.
  - [ ] Position shown.
  - [ ] Volume kept.
  - [ ] Back to middle.
- **Test plan:** unit (balance path), manual script (move one sound left and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` builds the sound graph at commit 37105ab and no rule covers balancing one sound.
- **Arabic and RTL:** The direction of left and right follows the user's own reading direction, not the interface's.

### AMB-34201 A balance a user sets with headphones off

- **Parent / sub-features:** child of AMB-34200, children AMB-34201.1 (the speaker), AMB-34201.2 (the user), AMB-34201.3 (limits)
- **What it does:** Keeps a balance setting when the sound comes out of one speaker, and never plays one side only on a phone speaker.
- **Rules and edge cases:**
  - 1. A balance set on headphones plays on a phone speaker as one sound, on the rule in AMB-33000.
  - 2. The app never plays one side only on a phone speaker, on the rule in AMB-34204.
  - 3. A user who listens on a speaker sees one plain line that the balance is not heard, on the rule in AMB-34201.
  - 4. The app never changes the stored balance for the speaker, on the rule in AMB-34201.
  - 5. A user who puts headphones back on hears the balance again, on the rule in AMB-34200.
  - 6. The app never counts a speaker session as a lost setting, on the rule in AMB-34204.
  - 7. A user who moves the balance on a speaker sees it kept for headphones, on the rule in AMB-34201.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the scene; states: on a speaker.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound graph.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] One sound out of a speaker.
  - [ ] Never one side.
  - [ ] Line shown.
  - [ ] Balance kept.
  - [ ] Back with headphones.
- **Test plan:** unit (speaker path), manual script (set a balance and play on a speaker).
- **Sources:** our design.
- **Baseline:** no rule covers a balance played on a speaker at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34202 A user who hears on one side only

- **Parent / sub-features:** child of AMB-34200, children AMB-34202.1 (one ear), AMB-34202.2 (the user), AMB-34202.3 (limits)
- **What it does:** Lets a user send every sound to one side, and never leaves a sound they cannot hear playing on the other.
- **Rules and edge cases:**
  - 1. A user sends every sound to one side, on the rule in AMB-33000.
  - 2. The app never leaves a sound on a side the user cannot hear, on the rule in AMB-34204.
  - 3. A user who sets it sees the choice in plain words, on the rule in AMB-34202.
  - 4. The app never changes the scene's own sounds for the setting, on the rule in AMB-34202.
  - 5. A user who listens hears every sound on their side, on the rule in AMB-34200.
  - 6. The app never counts the setting as a hearing aid, on the rule in AMB-34204.
  - 7. A user who turns it off hears the scene in the middle again, on the rule in AMB-34202.
- **Data:** the user's own sound settings.
- **API and events:** none.
- **UI:** the settings; states: one side only.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound graph.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Every sound on one side.
  - [ ] Nothing on the other.
  - [ ] Choice shown.
  - [ ] Sounds kept.
  - [ ] Turning off works.
- **Test plan:** unit (one side path), manual script (set one side only and listen with both ears).
- **Sources:** our design.
- **Baseline:** no rule covers sending every sound to one side at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34203 A scene the user shares with a balance in it

- **Parent / sub-features:** child of AMB-34200, children AMB-34203.1 (the share), AMB-34203.2 (the user), AMB-34203.3 (limits)
- **What it does:** Sends a shared scene without the sender's own balance, and never forces their ear choice on the person who opens it.
- **Rules and edge cases:**
  - 1. A shared scene carries its sounds, not the sender's balance, on the rule in AMB-33000.
  - 2. The app never forces a sender's ear choice on another user, on the rule in AMB-34204.
  - 3. A user who shares sees one plain line that the balance stays theirs, on the rule in AMB-34203.
  - 4. The app never changes the shared scene's own sounds for a balance, on the rule in AMB-34203.
  - 5. A user who opens a shared scene sees their own balance kept, on the rule in AMB-34200.
  - 6. The app never counts a shared scene as a copy of the sender's settings, on the rule in AMB-34204.
  - 7. A user who shares twice sees the same sounds both times, on the rule in AMB-34203.
- **Data:** the shared scene's own sounds.
- **API and events:** none.
- **UI:** the share screen; states: balance left out.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound graph.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Sounds shared.
  - [ ] Balance not shared.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Opener's balance kept.
- **Test plan:** unit (share path), manual script (share a balanced scene and open it).
- **Sources:** our design.
- **Baseline:** no rule covers sharing a scene with a balance at commit 37105ab.
- **Arabic and RTL:** Direction follows the opener's own reading direction.

### AMB-34204 What a balance never changes

- **Parent / sub-features:** child of AMB-34200, children AMB-34204.1 (the limits), AMB-34204.2 (the user), AMB-34204.3 (limits)
- **What it does:** Keeps a balance a change to where one sound sits, and never a change to its volume, its file or the scene.
- **Rules and edge cases:**
  - 1. A balance never changes a sound's own volume, on the rule in AMB-32600.
  - 2. A balance never changes a sound's own file, on the rule in AMB-34204.
  - 3. A balance never changes the scene's own timer, on the rule in AMB-32700.
  - 4. A balance never changes another scene's own sounds, on the rule in AMB-34204.
  - 5. A balance never changes the user's own system volume, on the rule in AMB-34204.
  - 6. A balance never changes a scene the user shared with someone else, on the rule in AMB-34204.
  - 7. A balance never changes the user's own hearing settings, on the rule in AMB-34204.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any balance.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the sound graph.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Files kept.
  - [ ] Timer kept.
  - [ ] Other scenes kept.
  - [ ] System volume kept.
- **Test plan:** unit (no stored change), manual script (set a balance and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a balance never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
