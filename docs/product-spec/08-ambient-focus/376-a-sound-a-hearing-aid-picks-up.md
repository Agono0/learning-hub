# 08.376 Ambient focus: a sound a hearing aid picks up

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with one earphone in is AMB-34400, the sound's own volume is AMB-33000, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37600 A sound a hearing aid picks up

- **Parent / sub-features:** child of AMB-34400, children AMB-37600.1 (the aid), AMB-37600.2 (the user), AMB-37600.3 (limits)
- **What it does:** Plays a scene through a hearing aid's own connection, and never plays it through the phone's speaker at the same time.
- **Rules and edge cases:**
  - 1. A scene plays through a hearing aid's own connection, on the rule in AMB-34400.
  - 2. The app never plays the same scene through the speaker beside it, on the rule in AMB-37604.
  - 3. A user who connects sees the aid named, on the rule in AMB-37600.
  - 4. The app never changes the scene's own layers for the aid, on the rule in AMB-37600.
  - 5. A user who listens hears the scene in the aid, on the rule in AMB-37602.
  - 6. The app never counts the aid as a second session, on the rule in AMB-37604.
  - 7. A user who disconnects sees the sound move back to the phone, on the rule in AMB-37601.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: through an aid.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Plays through the aid.
  - [ ] Speaker silent.
  - [ ] Aid named.
  - [ ] Layers kept.
  - [ ] Disconnecting works.
- **Test plan:** unit (aid path), manual script (connect an aid and start a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a hearing aid.
- **Arabic and RTL:** Direction independent.

### AMB-37601 An aid the user hears only in one ear

- **Parent / sub-features:** child of AMB-37600, children AMB-37601.1 (the ear), AMB-37601.2 (the user), AMB-37601.3 (limits)
- **What it does:** Keeps a scene whole in one ear, and never puts half its layers in the ear the user cannot hear.
- **Rules and edge cases:**
  - 1. A scene stays whole in the one ear a user hears, on the rule in AMB-34400.
  - 2. The app never puts half a scene's layers in a silent ear, on the rule in AMB-37604.
  - 3. A user who sets it sees the one ear named, on the rule in AMB-37601.
  - 4. The app never changes the scene's own layers for the ear, on the rule in AMB-37601.
  - 5. A user who listens hears every layer, on the rule in AMB-37600.
  - 6. The app never counts the one ear as a fault, on the rule in AMB-37604.
  - 7. A user who turns the setting off hears both sides again, on the rule in AMB-37601.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: one ear.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37600.
- **Acceptance:**
  - [ ] Whole in one ear.
  - [ ] Nothing lost.
  - [ ] Ear named.
  - [ ] Layers kept.
  - [ ] Both sides back.
- **Test plan:** unit (ear path), manual script (run a scene with one aid in).
- **Sources:** our design.
- **Baseline:** no rule covers hearing a scene in one ear at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37602 A scene whose high notes the aid cannot carry

- **Parent / sub-features:** child of AMB-37600, children AMB-37602.1 (the notes), AMB-37602.2 (the user), AMB-37602.3 (limits)
- **What it does:** Says plainly when a scene's high notes will not come through an aid, and never turns the volume up to force them.
- **Rules and edge cases:**
  - 1. High notes an aid cannot carry are named plainly, on the rule in AMB-34400.
  - 2. The app never turns the volume up to force them, on the rule in AMB-37604.
  - 3. A user who reads it gets another scene offered, on the rule in AMB-37602.
  - 4. The app never changes the scene's own layers for the line, on the rule in AMB-37602.
  - 5. A user who takes another hears more of what the aid carries, on the rule in AMB-37600.
  - 6. The app never counts the limit as a fault in the aid, on the rule in AMB-37604.
  - 7. A user who keeps the first still hears it, on the rule in AMB-37602.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: high notes missing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing forced loud.
  - [ ] Another offered.
  - [ ] Layers kept.
  - [ ] Keeping it works.
- **Test plan:** unit (notes path), manual script (play a bright scene through an aid).
- **Sources:** our design.
- **Baseline:** no rule covers high notes an aid cannot carry at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-37603 A scene the user hears through the aid and the phone together

- **Parent / sub-features:** child of AMB-37600, children AMB-37603.1 (the pair), AMB-37603.2 (the user), AMB-37603.3 (limits)
- **What it does:** Balances a scene between an aid and a phone speaker when the user asks, and never does it without the ask.
- **Rules and edge cases:**
  - 1. A user balances a scene between an aid and a speaker, on the rule in AMB-34400.
  - 2. The app never plays on both without the ask, on the rule in AMB-37604.
  - 3. A user who sets it sees the balance named, on the rule in AMB-37603.
  - 4. The app never changes the scene's own layers for the balance, on the rule in AMB-37603.
  - 5. A user who listens hears both at the levels set, on the rule in AMB-37600.
  - 6. The app never counts the speaker as a second session, on the rule in AMB-37604.
  - 7. A user who ends the balance hears only the aid again, on the rule in AMB-37603.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: aid and speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37600.
- **Acceptance:**
  - [ ] Balance works.
  - [ ] Nothing on both silently.
  - [ ] Balance named.
  - [ ] Layers kept.
  - [ ] Ending it works.
- **Test plan:** unit (pair path), manual script (balance a scene across an aid and a speaker).
- **Sources:** our design.
- **Baseline:** no rule covers a scene heard through an aid and a speaker together at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37604 What a hearing aid never changes

- **Parent / sub-features:** child of AMB-37600, children AMB-37604.1 (the limits), AMB-37604.2 (the user), AMB-37604.3 (limits)
- **What it does:** Keeps an aid a place the sound goes, and never a change to the scene, the aid's own settings or the user's history.
- **Rules and edge cases:**
  - 1. An aid never changes the scene's own layers, on the rule in AMB-37604.
  - 2. An aid never changes the aid's own settings, on the rule in AMB-37604.
  - 3. An aid never changes the user's own volume, on the rule in AMB-33000.
  - 4. An aid never changes the session's own length, on the rule in AMB-37604.
  - 5. An aid never changes the user's own history of sessions, on the rule in AMB-37604.
  - 6. An aid never changes another device's own session, on the rule in AMB-37604.
  - 7. An aid never changes the user's own reminders, on the rule in AMB-37604.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any aid.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37600.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Aid settings kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (play through an aid and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a hearing aid never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
