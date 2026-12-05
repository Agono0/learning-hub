# 08.351 Ambient focus: a session two people hear together on a call

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two people in one room is AMB-32300, a scene sent to a friend who has no app is AMB-33100, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-35100 A session two people hear together on a call

- **Parent / sub-features:** child of AMB-32300, children AMB-35100.1 (the call), AMB-35100.2 (the user), AMB-35100.3 (limits)
- **What it does:** Lets two people in different places hear one scene during a call, and never sends the call's own sound into the scene.
- **Rules and edge cases:**
  - 1. Two people in different places hear one scene together, on the rule in AMB-32300.
  - 2. The app never sends the call's own voices into the scene, on the rule in AMB-35104.
  - 3. A user who sets it sees who is hearing with them, on the rule in AMB-35100.
  - 4. The app never changes the scene's own sounds for the call, on the rule in AMB-35100.
  - 5. A person on the call hears the scene as the user does, on the rule in AMB-35102.
  - 6. The app never counts the call as a second session, on the rule in AMB-35104.
  - 7. A user who ends the call sees their own session run on, on the rule in AMB-35101.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: hearing together.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-32300.
- **Acceptance:**
  - [ ] Both hear it.
  - [ ] No voices in the scene.
  - [ ] Company shown.
  - [ ] Sounds kept.
  - [ ] Session runs on after.
- **Test plan:** unit (call path), manual script (run a scene with someone on a call).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers two people hearing one scene on a call.
- **Arabic and RTL:** Direction independent.

### AMB-35101 A person who leaves the call mid session

- **Parent / sub-features:** child of AMB-35100, children AMB-35101.1 (the leaving), AMB-35101.2 (the user), AMB-35101.3 (limits)
- **What it does:** Lets the user's own session run on when the other person leaves, and never ends it for them.
- **Rules and edge cases:**
  - 1. A user's own session runs on when the other leaves, on the rule in AMB-32300.
  - 2. The app never ends a session for the other person leaving, on the rule in AMB-35104.
  - 3. A user who stays sees one plain line that they are alone again, on the rule in AMB-35101.
  - 4. The app never changes the session's own length for the leaving, on the rule in AMB-35101.
  - 5. A user who listens hears the scene as before, on the rule in AMB-35100.
  - 6. The app never counts the leaving as a scene change, on the rule in AMB-35104.
  - 7. A user who calls back sees the session still running, on the rule in AMB-35101.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: alone again.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35100.
- **Acceptance:**
  - [ ] Session runs on.
  - [ ] Nothing ended.
  - [ ] Line shown.
  - [ ] Length kept.
  - [ ] Calling back works.
- **Test plan:** unit (leaving path), manual script (end the call mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a person leaving the call mid session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35102 A person on the call whose scene is not on their phone

- **Parent / sub-features:** child of AMB-35100, children AMB-35102.1 (the missing scene), AMB-35102.2 (the user), AMB-35102.3 (limits)
- **What it does:** Says plainly when the other person's phone lacks the scene, and never plays a different one in its place.
- **Rules and edge cases:**
  - 1. A person without the scene sees one plain line, on the rule in AMB-33100.
  - 2. The app never plays a different scene in its place, on the rule in AMB-35104.
  - 3. A user who set it up sees who is missing it, on the rule in AMB-35102.
  - 4. The app never changes the scene's own sounds for the other phone, on the rule in AMB-35102.
  - 5. A person who gets the scene hears it as the user does, on the rule in AMB-35100.
  - 6. The app never counts a missing scene as a failed call, on the rule in AMB-35104.
  - 7. A user who hears alone sees their own session unaffected, on the rule in AMB-35102.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: other phone lacks it.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No substitute scene.
  - [ ] Who is missing it shown.
  - [ ] Sounds kept.
  - [ ] Own session unaffected.
- **Test plan:** unit (missing path), manual script (hear together without the scene downloaded).
- **Sources:** our design.
- **Baseline:** no rule covers a person on the call without the scene at commit 37105ab.
- **Arabic and RTL:** The line reads in the person's own direction.

### AMB-35103 A session heard together where one person wants it quieter

- **Parent / sub-features:** child of AMB-35100, children AMB-35103.1 (the volume), AMB-35103.2 (the user), AMB-35103.3 (limits)
- **What it does:** Lets each person set their own volume, and never changes the other person's.
- **Rules and edge cases:**
  - 1. Each person sets their own volume, on the rule in AMB-32300.
  - 2. The app never changes the other person's volume, on the rule in AMB-35104.
  - 3. A user who turns it down sees the other person unaffected, on the rule in AMB-35103.
  - 4. The app never changes the scene's own sound files for a volume, on the rule in AMB-35103.
  - 5. A person who turns it up hears the scene louder, on the rule in AMB-35100.
  - 6. The app never counts a volume change as leaving, on the rule in AMB-35104.
  - 7. A user who looks sees only their own volume setting, on the rule in AMB-35103.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: own volume.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35100.
- **Acceptance:**
  - [ ] Own volume only.
  - [ ] Other person untouched.
  - [ ] Other person unaffected.
  - [ ] Files kept.
  - [ ] Not counted as leaving.
- **Test plan:** unit (volume path), manual script (change volume while hearing together).
- **Sources:** our design.
- **Baseline:** no rule covers one person wanting it quieter at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-35104 What hearing together never changes

- **Parent / sub-features:** child of AMB-35100, children AMB-35104.1 (the limits), AMB-35104.2 (the user), AMB-35104.3 (limits)
- **What it does:** Keeps hearing together a shared session, and never a change to the scene, the other person's own settings or their record.
- **Rules and edge cases:**
  - 1. Hearing together never changes the scene's own sounds, on the rule in AMB-35104.
  - 2. Hearing together never changes the other person's own volume, on the rule in AMB-35104.
  - 3. Hearing together never changes the other person's own record of time, on the rule in AMB-35104.
  - 4. Hearing together never changes the session's own timer, on the rule in AMB-32700.
  - 5. Hearing together never changes the user's own device settings, on the rule in AMB-35104.
  - 6. Hearing together never changes a scene the other person shared elsewhere, on the rule in AMB-35104.
  - 7. Hearing together never changes the call's own audio, on the rule in AMB-35104.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any shared session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound engine.
- **Dependencies:** AMB-35100.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Their volume kept.
  - [ ] Their record kept.
  - [ ] Timer kept.
  - [ ] Call audio untouched.
- **Test plan:** unit (no stored change), manual script (hear a scene together and compare both phones).
- **Sources:** our design.
- **Baseline:** no rule covers what hearing together never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
