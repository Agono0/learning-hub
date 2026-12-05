# 08.363 Ambient focus: a volume remembered for each pair of earphones

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session with one earphone in is AMB-34400, the sound's own volume is AMB-33000, and the sound graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-36300 A volume remembered for each pair of earphones

- **Parent / sub-features:** child of AMB-34400, children AMB-36300.1 (the pair), AMB-36300.2 (the user), AMB-36300.3 (limits)
- **What it does:** Remembers the volume a user sets for each pair of earphones, and never carries one pair's loud setting onto another.
- **Rules and edge cases:**
  - 1. A user sets a volume for one pair of earphones, on the rule in AMB-34400.
  - 2. The app never carries one pair's loud setting onto another, on the rule in AMB-36304.
  - 3. A user who plugs a pair in sees the volume it had, on the rule in AMB-36300.
  - 4. The app never changes the sound's own mix for a pair, on the rule in AMB-36300.
  - 5. A user who listens hears the volume they set for that pair, on the rule in AMB-36302.
  - 6. The app never counts a pair as a device account, on the rule in AMB-36304.
  - 7. A user who plugs in a pair never used sees a middle volume, on the rule in AMB-36301.
- **Data:** the volume set for each pair.
- **API and events:** none.
- **UI:** the session screen; states: pair recognised.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for sound output.
- **Dependencies:** AMB-34400.
- **Acceptance:**
  - [ ] Volume per pair.
  - [ ] Nothing carried over.
  - [ ] Shown on plug in.
  - [ ] Mix kept.
  - [ ] New pair middle.
- **Test plan:** unit (volume path), manual script (set a loud volume on one pair and plug in another).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` handles sound output at commit 37105ab and no rule covers a volume per pair of earphones.
- **Arabic and RTL:** Direction independent.

### AMB-36301 A pair the app does not recognise

- **Parent / sub-features:** child of AMB-36300, children AMB-36301.1 (the unknown pair), AMB-36301.2 (the user), AMB-36301.3 (limits)
- **What it does:** Starts an unrecognised pair at a middle volume, and never starts it at the last pair's loud setting.
- **Rules and edge cases:**
  - 1. An unrecognised pair starts at a middle volume, on the rule in AMB-34400.
  - 2. The app never starts a new pair at the last pair's loud setting, on the rule in AMB-36304.
  - 3. A user who plugs one in sees the middle volume named, on the rule in AMB-36301.
  - 4. The app never changes the earlier pair's own volume, on the rule in AMB-36301.
  - 5. A user who listens hears a comfortable level, on the rule in AMB-36300.
  - 6. The app never counts the unknown pair as a fault, on the rule in AMB-36304.
  - 7. A user who sets it sees it kept for that pair next time, on the rule in AMB-36301.
- **Data:** the volume set for each pair.
- **API and events:** none.
- **UI:** the session screen; states: unknown pair.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for sound output.
- **Dependencies:** AMB-36300.
- **Acceptance:**
  - [ ] Middle volume.
  - [ ] Nothing loud.
  - [ ] Level named.
  - [ ] Earlier pair kept.
  - [ ] Setting kept.
- **Test plan:** unit (unknown path), manual script (plug in a pair the phone has not seen).
- **Sources:** our design.
- **Baseline:** no rule covers a pair the app does not recognise at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36302 A volume the user raises past the safe mark

- **Parent / sub-features:** child of AMB-36300, children AMB-36302.1 (the raise), AMB-36302.2 (the user), AMB-36302.3 (limits)
- **What it does:** Says plainly when a volume goes past the safe mark, and never raises it for the user on its own.
- **Rules and edge cases:**
  - 1. A volume past the safe mark says so in plain words, on the rule in AMB-34400.
  - 2. The app never raises a volume for the user on its own, on the rule in AMB-36304.
  - 3. A user who raises it sees the line once, on the rule in AMB-36302.
  - 4. The app never changes the volume back without the user, on the rule in AMB-36302.
  - 5. A user who listens hears the level they chose, on the rule in AMB-36300.
  - 6. The app never counts the raise as a fault, on the rule in AMB-36304.
  - 7. A user who lowers it sees the line go, on the rule in AMB-36302.
- **Data:** the volume set for each pair.
- **API and events:** none.
- **UI:** the session screen; states: past the safe mark.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for sound output.
- **Dependencies:** AMB-36300.
- **Acceptance:**
  - [ ] Line shown once.
  - [ ] Nothing raised.
  - [ ] Nothing forced down.
  - [ ] Level kept.
  - [ ] Line clears.
- **Test plan:** unit (safe mark path), manual script (raise the volume past the mark).
- **Sources:** our design.
- **Baseline:** no rule covers a volume raised past the safe mark at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36303 A pair that changes its own loudness

- **Parent / sub-features:** child of AMB-36300, children AMB-36303.1 (the change), AMB-36303.2 (the user), AMB-36303.3 (limits)
- **What it does:** Keeps a pair's saved volume when the pair's own loudness changes, and never treats the pair as a new one.
- **Rules and edge cases:**
  - 1. A pair keeps its saved volume when its own loudness changes, on the rule in AMB-34400.
  - 2. The app never treats a louder pair as a new pair, on the rule in AMB-36304.
  - 3. A user who notices a change sees the saved volume still named, on the rule in AMB-36303.
  - 4. The app never changes the saved volume for the change, on the rule in AMB-36303.
  - 5. A user who listens hears the saved setting, on the rule in AMB-36300.
  - 6. The app never counts the change as a fault in the pair, on the rule in AMB-36304.
  - 7. A user who sets a new volume for the pair sees it kept, on the rule in AMB-36303.
- **Data:** the volume set for each pair.
- **API and events:** none.
- **UI:** the session screen; states: pair loudness changed.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for sound output.
- **Dependencies:** AMB-36300.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Same pair.
  - [ ] Volume named.
  - [ ] Nothing changed.
  - [ ] New setting kept.
- **Test plan:** unit (loudness path), manual script (use the same pair at a different phone volume).
- **Sources:** our design.
- **Baseline:** no rule covers a pair that changes its own loudness at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36304 What a remembered volume never changes

- **Parent / sub-features:** child of AMB-36300, children AMB-36304.1 (the limits), AMB-36304.2 (the user), AMB-36304.3 (limits)
- **What it does:** Keeps a remembered volume a setting for one pair, and never a change to the sound, the session or the phone's own volume.
- **Rules and edge cases:**
  - 1. A remembered volume never changes the sound's own mix, on the rule in AMB-36304.
  - 2. A remembered volume never changes the session's own length, on the rule in AMB-36304.
  - 3. A remembered volume never changes the phone's own system volume, on the rule in AMB-36304.
  - 4. A remembered volume never changes another pair's own setting, on the rule in AMB-36304.
  - 5. A remembered volume never changes the user's own history, on the rule in AMB-36304.
  - 6. A remembered volume never changes the sound's own layers, on the rule in AMB-36304.
  - 7. A remembered volume never changes what the app plays on a speaker, on the rule in AMB-33000.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any pair.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for sound output.
- **Dependencies:** AMB-36300.
- **Acceptance:**
  - [ ] Mix kept.
  - [ ] Length kept.
  - [ ] System volume kept.
  - [ ] Other pairs kept.
  - [ ] Speaker kept.
- **Test plan:** unit (no stored change), manual script (change a pair's volume and compare the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a remembered volume never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
