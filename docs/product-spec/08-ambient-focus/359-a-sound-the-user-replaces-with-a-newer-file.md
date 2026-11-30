# 08.359 Ambient focus: a sound the user replaces with a newer file

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from a recording of the user's own room is AMB-34300, a sound's own volume is AMB-32600, and stored sounds are in `packages/db/src/repos/audio.ts`.

### AMB-35900 A sound the user replaces with a newer file

- **Parent / sub-features:** child of AMB-34300, children AMB-35900.1 (the swap), AMB-35900.2 (the user), AMB-35900.3 (limits)
- **What it does:** Puts a newer file in a sound's own place with its settings kept, and never leaves the scene playing the old one.
- **Rules and edge cases:**
  - 1. A user puts a newer file in a sound's place, on the rule in AMB-34300.
  - 2. The app never leaves the scene playing the old file, on the rule in AMB-35904.
  - 3. A user who swaps sees both files named in plain words, on the rule in AMB-35900.
  - 4. The app never changes the sound's own volume on the swap, on the rule in AMB-32600.
  - 5. A user who listens hears the newer file, on the rule in AMB-35902.
  - 6. The app never counts a swap as a new sound, on the rule in AMB-35904.
  - 7. A user who swaps back sees the older file play again, on the rule in AMB-35901.
- **Data:** the user's own sounds.
- **API and events:** none.
- **UI:** the scene editor; states: file swapped.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Newer file plays.
  - [ ] Nothing old left playing.
  - [ ] Both named.
  - [ ] Volume kept.
  - [ ] Swapping back works.
- **Test plan:** unit (swap path), manual script (swap a sound's file and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` stores sounds at commit 37105ab and no rule covers replacing one with a newer file.
- **Arabic and RTL:** Direction independent.

### AMB-35901 A newer file of a different length

- **Parent / sub-features:** child of AMB-35900, children AMB-35901.1 (the length), AMB-35901.2 (the user), AMB-35901.3 (limits)
- **What it does:** Says plainly when a newer file is shorter or longer than the old one, and never cuts a scene short without a word.
- **Rules and edge cases:**
  - 1. A newer file of another length says so in plain words, on the rule in AMB-34300.
  - 2. The app never cuts a scene short without a word, on the rule in AMB-35904.
  - 3. A user who sees it sees both lengths together, on the rule in AMB-35901.
  - 4. The app never changes the scene's own timer for the length, on the rule in AMB-35901.
  - 5. A user who listens hears the file run as long as it runs, on the rule in AMB-35900.
  - 6. The app never counts the shorter file as a broken sound, on the rule in AMB-35904.
  - 7. A user who keeps the older file sees the scene as before, on the rule in AMB-35901.
- **Data:** the user's own sounds.
- **API and events:** none.
- **UI:** the scene editor; states: length differs.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-35900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing cut silently.
  - [ ] Both lengths shown.
  - [ ] Timer kept.
  - [ ] Older file possible.
- **Test plan:** unit (length path), manual script (swap in a file half the length).
- **Sources:** our design.
- **Baseline:** no rule covers a newer file of a different length at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35902 A newer file the phone cannot play

- **Parent / sub-features:** child of AMB-35900, children AMB-35902.1 (the format), AMB-35902.2 (the user), AMB-35902.3 (limits)
- **What it does:** Says plainly when the phone cannot play a newer file, and never swaps a sound out for one that will not play.
- **Rules and edge cases:**
  - 1. A file the phone cannot play says so in plain words, on the rule in AMB-34300.
  - 2. The app never swaps a sound out for one that will not play, on the rule in AMB-35904.
  - 3. A user who sees it keeps the older file in place, on the rule in AMB-35902.
  - 4. The app never changes the older file for the refused one, on the rule in AMB-35902.
  - 5. A user who listens hears the scene as before, on the rule in AMB-35900.
  - 6. The app never counts a refused file as a deleted sound, on the rule in AMB-35904.
  - 7. A user who brings a file the phone can play sees the swap work, on the rule in AMB-35902.
- **Data:** the user's own sounds.
- **API and events:** none.
- **UI:** the scene editor; states: file refused.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-35900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing swapped in.
  - [ ] Older file stays.
  - [ ] Older file kept.
  - [ ] Playable file works.
- **Test plan:** unit (format path), manual script (swap in a file the phone cannot play).
- **Sources:** our design.
- **Baseline:** no rule covers a newer file the phone cannot play at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35903 A swap in a scene the user shared

- **Parent / sub-features:** child of AMB-35900, children AMB-35903.1 (the share), AMB-35903.2 (the user), AMB-35903.3 (limits)
- **What it does:** Keeps a swap to the user's own copy of a shared scene, and never changes the file the other person hears.
- **Rules and edge cases:**
  - 1. A swap changes the user's own copy only, on the rule in AMB-34300.
  - 2. The app never changes the file another person hears, on the rule in AMB-35904.
  - 3. A user who swaps sees one plain line about their own copy, on the rule in AMB-35903.
  - 4. The app never changes the shared scene's own sounds for the swap, on the rule in AMB-35903.
  - 5. A person who opens the shared scene hears the file they had, on the rule in AMB-35900.
  - 6. The app never counts the swap as a new shared scene, on the rule in AMB-35904.
  - 7. A user who shares again on purpose sees the newer file go, on the rule in AMB-35903.
- **Data:** the user's own sounds.
- **API and events:** none.
- **UI:** the share screen; states: swap kept private.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-35900.
- **Acceptance:**
  - [ ] Own copy only.
  - [ ] Theirs untouched.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Deliberate share stated.
- **Test plan:** unit (share path), manual script (swap a sound in a shared scene).
- **Sources:** our design.
- **Baseline:** no rule covers a swap in a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction follows the opener's own reading direction.

### AMB-35904 What a swap never changes

- **Parent / sub-features:** child of AMB-35900, children AMB-35904.1 (the limits), AMB-35904.2 (the user), AMB-35904.3 (limits)
- **What it does:** Keeps a swap a change to one sound's file, and never a change to its volume, its balance or the scene.
- **Rules and edge cases:**
  - 1. A swap never changes the sound's own volume, on the rule in AMB-32600.
  - 2. A swap never changes the sound's own balance, on the rule in AMB-34200.
  - 3. A swap never changes the scene's own timer, on the rule in AMB-32700.
  - 4. A swap never changes the scene's own other sounds, on the rule in AMB-35904.
  - 5. A swap never changes another scene's own sounds, on the rule in AMB-35904.
  - 6. A swap never changes the user's own system volume, on the rule in AMB-35904.
  - 7. A swap never changes a scene the user shared with someone else, on the rule in AMB-35904.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any swap.
- **Repo placement:** `packages/db/src/repos/audio.ts` for stored sounds.
- **Dependencies:** AMB-35900.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Balance kept.
  - [ ] Timer kept.
  - [ ] Other sounds kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (swap a file and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a swap never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
