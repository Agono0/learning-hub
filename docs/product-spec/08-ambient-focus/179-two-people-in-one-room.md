# 08.179 Ambient focus: two people in one room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A second device opening the app is AMB-5600 and one session in three shells is AMB-3600. The study room lives in `apps/worker/src/study-room.ts`.

### AMB-17900 Two people in one room

- **Parent / sub-features:** child of AMB-3600, children AMB-17900.1 (the two sessions), AMB-17900.2 (the room), AMB-17900.3 (limits)
- **What it does:** Keeps two people's sessions in one room from becoming one session or one person's record.
- **Rules and edge cases:**
  - 1. Two people's sessions in one room stay two sessions and the app never joins them into one.
  - 2. The app never shows one person's session on the other person's screen, on the rule in AMB-5600.
  - 3. The app never mixes the two records and the app never writes one person's length into the other's.
  - 4. The app keeps each person's own scene and volume apart.
  - 5. The app never shows a line about another person in the room.
  - 6. The app never asks either person to share a session with the other.
  - 7. A session in a study room that a guest sees keeps its own record for its own user, on the rule in AMB-3600.
- **Data:** each session's own row.
- **API and events:** none.
- **UI:** the session screen; states: one session, two in a room.
- **Repo placement:** `apps/worker/src/study-room.ts`, `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-3600, AMB-5600.
- **Acceptance:**
  - [ ] Two sessions kept apart.
  - [ ] Nothing shown across people.
  - [ ] Records apart.
  - [ ] Scenes and volumes apart.
  - [ ] No sharing asked.
- **Test plan:** unit (session ownership), manual script (two accounts run sessions in one study room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` holds a room at commit 37105ab and no rule covers two people's sessions in one room.
- **Arabic and RTL:** Direction independent.

### AMB-17901 A room where one person's chime is heard by both

- **Parent / sub-features:** child of AMB-17900, children AMB-17901.1 (the chime), AMB-17901.2 (the other person), AMB-17901.3 (limits)
- **What it does:** Keeps one person's end chime from ending or changing the other person's session.
- **Rules and edge cases:**
  - 1. A chime from one person's device never ends another person's session and the app never treats it as a signal.
  - 2. The app never listens for a chime from another device.
  - 3. The app keeps the other person's own end time on their screen.
  - 4. The app never shows a line about a chime heard in the room.
  - 5. The app keeps each person's own chime setting, on the rule in AMB-11100.
  - 6. The app never plays a chime in reply to one it did not play.
  - 7. A person who silences their own chime leaves the other person's as it was.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: chime heard.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-17900, AMB-11100.
- **Acceptance:**
  - [ ] No session ended by another chime.
  - [ ] Own end time kept.
  - [ ] No listening.
  - [ ] Chime settings apart.
  - [ ] No reply chime.
- **Test plan:** unit (chime isolation), manual script (end a session beside another person's session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a chime heard by two people at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17902 A study room where a person leaves

- **Parent / sub-features:** child of AMB-17900, children AMB-17902.1 (the departure), AMB-17902.2 (the room), AMB-17902.3 (limits)
- **What it does:** Keeps a room usable when one person's session ends and they close the app.
- **Rules and edge cases:**
  - 1. A person who leaves a room leaves the other person's session running and the app never ends it.
  - 2. The app never shows the other person as gone or as still there.
  - 3. The app keeps the room's own record of who is in it without names, on the rule in AMB-3600.
  - 4. The app never shows a line about someone leaving.
  - 5. The app keeps the remaining person's own length and scene.
  - 6. A room whose last person leaves keeps no record of the room after a day, on the rule in AMB-4000.
  - 7. A person who comes back finds the room as they left it.
- **Data:** the room's own record.
- **API and events:** none.
- **UI:** the room screen; states: two people, one person.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-17900, AMB-3600, AMB-4000.
- **Acceptance:**
  - [ ] Other session kept.
  - [ ] No presence shown.
  - [ ] Room record without names.
  - [ ] Length and scene kept.
  - [ ] Room record cleared after a day.
- **Test plan:** unit (room membership change), manual script (leave a room while another person runs a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a person leaving a room mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17903 A room on a screen two people can see

- **Parent / sub-features:** child of AMB-17900, children AMB-17903.1 (the screen), AMB-17903.2 (the record), AMB-17903.3 (limits)
- **What it does:** Keeps a shared screen from showing one person's record or their journal to the other.
- **Rules and edge cases:**
  - 1. A screen two people can see shows the session's own time and the app never shows a person's journal on it.
  - 2. The app never shows a person's habit names on a shared screen, on the rule in AMB-13200.
  - 3. The app keeps each person's own notes off the shared screen, on the rule in AMB-8000.
  - 4. The app never shows a line about a shared screen.
  - 5. The app keeps the session's own scene name visible.
  - 6. The app never shows who is in the room by name.
  - 7. A person who opens their journal does so on their own device and the app never opens it on the shared screen.
- **Data:** none.
- **API and events:** none.
- **UI:** the room screen; states: shared screen.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-17900, AMB-13200, AMB-8000.
- **Acceptance:**
  - [ ] Time shown.
  - [ ] No journal on the shared screen.
  - [ ] No habit names.
  - [ ] No names in the room.
  - [ ] Scene name shown.
- **Test plan:** unit (shared screen fields), manual script (open a room on a screen two people watch).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a room shown on a shared screen at commit 37105ab.
- **Arabic and RTL:** The shared screen follows the room's own direction.

### AMB-17904 What two people in one room never does

- **Parent / sub-features:** child of AMB-17900, children AMB-17904.1 (no merge), AMB-17904.2 (no report), AMB-17904.3 (limits)
- **What it does:** Keeps a shared room from merging records, naming people or reporting who studied with whom.
- **Rules and edge cases:**
  - 1. Two people's sessions in one room are never merged into one record or one streak.
  - 2. The app never reports who was in a room or when.
  - 3. The app never tells one person that another person's session ended, on the rule in AMB-3600.
  - 4. The app never shows a person's name to another person in a room.
  - 5. The app never counts a room as a shared session in a person's record.
  - 6. The app never opens a microphone to hear the room, on the rule in AMB-17602.
  - 7. The help states in one sentence that a room holds sessions and no names.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17900, AMB-3600, AMB-17602.
- **Acceptance:**
  - [ ] No merged record.
  - [ ] Nothing reported.
  - [ ] No names shown.
  - [ ] No microphone.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a room with two people and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a shared room may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
