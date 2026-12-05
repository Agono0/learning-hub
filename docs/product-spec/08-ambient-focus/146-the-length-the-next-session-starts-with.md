# 08.146 Ambient focus: the length the next session starts with

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A length is set on the rule in AMB-9200 and written on the rule in AMB-14000. The session's record is AMB-9100.

### AMB-14600 The length a session starts with

- **Parent / sub-features:** child of AMB-9200, children AMB-14600.1 (the length), AMB-14600.2 (the menu), AMB-14600.3 (limits)
- **What it does:** Starts every session at the length the user last chose, so they do not set it again each time.
- **Rules and edge cases:**
  - 1. A session starts at the length the user chose last and the app never falls back to a length of its own.
  - 2. The app keeps that length across an app restart and never resets it on an update.
  - 3. A user who changes the length during a session sets the length for the next one and the app never changes the running session.
  - 4. The app never changes the length because a past session ran long, on the rule in AMB-13601.
  - 5. A length the user set on one device is the length the app offers on the other.
  - 6. The app never starts a session at a length the user cannot see in the menu.
  - 7. The app never shows a line about the length it chose.
- **Data:** prefs.last_length_minutes, migration 040.
- **API and events:** none.
- **UI:** the session menu; states: last length shown, changed, after a restart.
- **Repo placement:** core focus module (new), web component `apps/web/src/components/dashboard/widgets.tsx`, strings.
- **Dependencies:** AMB-9200, AMB-14000, AMB-9100.
- **Acceptance:**
  - [ ] Last length used.
  - [ ] Survives a restart.
  - [ ] Change applies to the next session.
  - [ ] Not changed by a long session.
  - [ ] Same on both devices.
- **Test plan:** unit (last length read), manual script (set 30 minutes, restart, start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs a session at the length it is given at commit 37105ab and carries no last length.
- **Arabic and RTL:** The length is written on the rule in AMB-14000 and its numbers follow the numbers research file.

### AMB-14601 The length a first session starts with

- **Parent / sub-features:** child of AMB-14600, children AMB-14601.1 (the first), AMB-14601.2 (the words), AMB-14601.3 (limits)
- **What it does:** Gives a new user one plain starting length, without a question about how long they want to work.
- **Rules and edge cases:**
  - 1. A first session starts at the app's own length of twenty five minutes, proposal, and the app never asks the user to pick one first.
  - 2. The app never starts a first session at the longest length the app allows.
  - 3. The user changes the length at any time and the app never asks again.
  - 4. The app never shows a line explaining the starting length.
  - 5. The app never picks a length from the user's habits or tasks.
  - 6. A first session after the app's own settings are cleared starts at the same length.
  - 7. The app never starts a session at zero.
- **Data:** prefs.last_length_minutes, null means the app's own length.
- **API and events:** none.
- **UI:** the session menu; states: first use, after a change.
- **Repo placement:** core focus module, strings.
- **Dependencies:** AMB-14600.
- **Acceptance:**
  - [ ] Twenty five minutes first.
  - [ ] No question asked.
  - [ ] Not the longest length.
  - [ ] Changeable at once.
  - [ ] Never zero.
- **Test plan:** unit (default length), manual script (clear settings, start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no last length exists at commit 37105ab.
- **Arabic and RTL:** The default is written on the rule in AMB-14000.

### AMB-14602 A length the user sets once for a habit

- **Parent / sub-features:** child of AMB-14600, children AMB-14602.1 (the habit), AMB-14602.2 (the session), AMB-14602.3 (limits)
- **What it does:** Lets one habit carry its own length, so a habit's session does not change the length for everything else.
- **Rules and edge cases:**
  - 1. A length set for a habit applies to sessions started from that habit and the app never applies it to every session.
  - 2. A session started from the session screen keeps the app's last length, on the rule in AMB-14600.
  - 3. The app never copies a habit's length onto another habit.
  - 4. A habit's length is kept when the habit is renamed and the app never resets it.
  - 5. The app never sets a habit's length on its own.
  - 6. The app never shows a habit's length on the today screen.
  - 7. The app never shows a line after a habit's length is set.
- **Data:** habits.length_minutes (smallint, nullable), migration 040.
- **API and events:** PATCH `/api/habits/:id` with `length_minutes`.
- **UI:** the habit's own screen; states: length set, no length.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-14600, AMB-11300.
- **Acceptance:**
  - [ ] Habit length used for its sessions.
  - [ ] Other sessions unchanged.
  - [ ] No copy between habits.
  - [ ] Kept on a rename.
  - [ ] Not shown on the today screen.
- **Test plan:** unit (habit length read), manual script (set a habit's length, start from the habit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` counts habit days at commit 37105ab and carries no length.
- **Arabic and RTL:** The length is written on the rule in AMB-14000.

### AMB-14603 A length the user cannot set

- **Parent / sub-features:** child of AMB-14600, children AMB-14603.1 (the value), AMB-14603.2 (the words), AMB-14603.3 (limits)
- **What it does:** Keeps a bad stored length from starting a session nobody can finish or a session that ends at once.
- **Rules and edge cases:**
  - 1. A stored length below five minutes starts a session at five minutes and the app never starts one shorter.
  - 2. A stored length above the app's own four hours, proposal, starts a session at four hours and the app never starts one longer.
  - 3. A stored length that is not a number starts a session at the app's own twenty five minutes, on the rule in AMB-14601.
  - 4. The app never shows a line about a bad length.
  - 5. The app never refuses to start a session because of a bad length.
  - 6. The app never writes the corrected length over the user's own setting without a change by the user.
  - 7. A length fixed this way is the length the menu shows before the session starts.
- **Data:** prefs.last_length_minutes clamped when read.
- **API and events:** none.
- **UI:** the session menu; states: within the range, clamped.
- **Repo placement:** core focus module, strings.
- **Dependencies:** AMB-14600, AMB-14601.
- **Acceptance:**
  - [ ] Floor at five minutes.
  - [ ] Top at four hours.
  - [ ] Fallback for a bad value.
  - [ ] No line shown.
  - [ ] Menu shows the value used.
- **Test plan:** unit (clamp and fallback), manual script (set a bad value in the app's own store, start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no last length exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14604 What the starting length never does

- **Parent / sub-features:** child of AMB-14600, children AMB-14604.1 (no advice), AMB-14604.2 (no report), AMB-14604.3 (limits)
- **What it does:** Keeps the starting length a remembered choice and never a recommendation or a target.
- **Rules and edge cases:**
  - 1. The app never recommends a length and never shows a tip about how long to work.
  - 2. The app never changes the length to match a habit's past sessions.
  - 3. The app never reports the length to a service, including the model features.
  - 4. The app never tells another person how long the user works.
  - 5. The app never shows a target beside the length.
  - 6. The app never counts how often the user changes the length.
  - 7. The help states in one sentence that a session starts at the length the user chose last.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14600.
- **Acceptance:**
  - [ ] No recommendation.
  - [ ] No automatic change.
  - [ ] Nothing reported.
  - [ ] No target.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a length, manual script (read every place the length appears).
- **Sources:** our design.
- **Baseline:** `[ ]` no last length exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
