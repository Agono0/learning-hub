# 08.357 Ambient focus: a session the user runs while the phone charges

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session while the battery is nearly empty is AMB-33400, a session with the screen off is AMB-32100, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35700 A session the user runs while the phone charges

- **Parent / sub-features:** child of AMB-33400, children AMB-35700.1 (the charge), AMB-35700.2 (the user), AMB-35700.3 (limits)
- **What it does:** Runs a session at the phone's own full volume while it charges, and never turns the sound down for a low battery.
- **Rules and edge cases:**
  - 1. A charging session runs without a battery warning, on the rule in AMB-33400.
  - 2. The app never turns the sound down for a low battery while charging, on the rule in AMB-35704.
  - 3. A user who starts one sees the battery state in plain words, on the rule in AMB-35700.
  - 4. The app never changes the session's own length for the charging, on the rule in AMB-35700.
  - 5. A user who listens hears the scene at the level they set, on the rule in AMB-35702.
  - 6. The app never counts charging as a paused session, on the rule in AMB-35704.
  - 7. A user who unplugs mid session sees the low battery line again, on the rule in AMB-35701.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: charging.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-33400.
- **Acceptance:**
  - [ ] No battery warning.
  - [ ] Volume not cut.
  - [ ] Battery state shown.
  - [ ] Length kept.
  - [ ] Unplugging warns.
- **Test plan:** unit (charge path), manual script (run a session while charging).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a session while the phone charges.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35701 A phone that stops charging mid session

- **Parent / sub-features:** child of AMB-35700, children AMB-35701.1 (the stop), AMB-35701.2 (the user), AMB-35701.3 (limits)
- **What it does:** Says plainly when the phone stops charging and never cuts the session off without warning.
- **Rules and edge cases:**
  - 1. A phone that stops charging mid session says so in plain words, on the rule in AMB-33400.
  - 2. The app never cuts a session off without warning, on the rule in AMB-35704.
  - 3. A user who hears the line sees the time left in plain words, on the rule in AMB-35701.
  - 4. The app never changes the session's own length for the stop, on the rule in AMB-35701.
  - 5. A user who plugs in again sees the line gone, on the rule in AMB-35700.
  - 6. The app never counts the stop as a finished session, on the rule in AMB-35704.
  - 7. A user who ends it there sees the time sat counted, on the rule in AMB-35701.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: charging stopped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing cut off.
  - [ ] Time left shown.
  - [ ] Length kept.
  - [ ] Line clears on plugging in.
- **Test plan:** unit (stop path), manual script (unplug the phone mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a phone that stops charging mid session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35702 A session on a charger in a hot room

- **Parent / sub-features:** child of AMB-35700, children AMB-35702.1 (the heat), AMB-35702.2 (the user), AMB-35702.3 (limits)
- **What it does:** Says plainly when a phone gets warm during a charging session, and never lets the sound skip without a word.
- **Rules and edge cases:**
  - 1. A warm phone during a session says so in plain words, on the rule in AMB-33400.
  - 2. The app never lets the sound skip without a word, on the rule in AMB-35704.
  - 3. A user who sees it can lower the scene or stop, on the rule in AMB-35702.
  - 4. The app never changes the scene's own sounds for the heat, on the rule in AMB-35702.
  - 5. A user who lowers it hears the scene without a skip, on the rule in AMB-35700.
  - 6. The app never counts the heat as a session failure, on the rule in AMB-35704.
  - 7. A user who lets it cool sees the line gone, on the rule in AMB-35702.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: warm phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing skipped silently.
  - [ ] Two choices offered.
  - [ ] Sounds kept.
  - [ ] Line clears.
- **Test plan:** unit (heat path), manual script (run a long session on a charger).
- **Sources:** our design.
- **Baseline:** no rule covers a session on a charger in a hot room at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35703 A session the user leaves running on a charger all night

- **Parent / sub-features:** child of AMB-35700, children AMB-35703.1 (the night), AMB-35703.2 (the user), AMB-35703.3 (limits)
- **What it does:** Ends a charging session at its own time and leaves the phone quiet, and never keeps playing into the morning.
- **Rules and edge cases:**
  - 1. A charging session ends at its own time, on the rule in AMB-33000.
  - 2. The app never keeps playing past the session's own end, on the rule in AMB-35704.
  - 3. A user who looks in the morning sees the session finished, on the rule in AMB-35703.
  - 4. The app never changes the session's own length for the night, on the rule in AMB-35703.
  - 5. A user who wakes in the night hears nothing playing, on the rule in AMB-35700.
  - 6. The app never counts the night as a paused session, on the rule in AMB-35704.
  - 7. A user who starts another sees it work as any other, on the rule in AMB-35703.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: left overnight.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35700.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Nothing playing after.
  - [ ] Finished by morning.
  - [ ] Length kept.
  - [ ] Next session works.
- **Test plan:** unit (night path), manual script (start a session on a charger and leave it).
- **Sources:** our design.
- **Baseline:** no rule covers a session left running on a charger all night at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35704 What charging never changes

- **Parent / sub-features:** child of AMB-35700, children AMB-35704.1 (the limits), AMB-35704.2 (the user), AMB-35704.3 (limits)
- **What it does:** Keeps charging a fact about the phone, and never a change to the scene, the timer or the user's own settings.
- **Rules and edge cases:**
  - 1. Charging never changes the scene's own sounds, on the rule in AMB-35704.
  - 2. Charging never changes the session's own length, on the rule in AMB-32700.
  - 3. Charging never changes the user's own volume setting, on the rule in AMB-35704.
  - 4. Charging never changes the user's own battery saving setting, on the rule in AMB-35704.
  - 5. Charging never changes another session's own state, on the rule in AMB-35704.
  - 6. Charging never changes the user's own device settings, on the rule in AMB-35704.
  - 7. Charging never changes a scene the user shared with someone else, on the rule in AMB-35704.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any charging.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35700.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] Battery setting kept.
  - [ ] Shared scenes kept.
- **Test plan:** unit (no stored change), manual script (run a session while charging and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what charging never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
