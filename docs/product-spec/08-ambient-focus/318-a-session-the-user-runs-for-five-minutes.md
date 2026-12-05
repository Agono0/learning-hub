# 08.318 Ambient focus: a session the user runs for five minutes

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose own length the user changes is AMB-8700, a break's own length is AMB-8800, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-31800 A session the user runs for five minutes

- **Parent / sub-features:** child of AMB-8700, children AMB-31800.1 (the short session), AMB-31800.2 (the listener), AMB-31800.3 (limits)
- **What it does:** Runs a five minute session with its own start, end and record, and never treats it as a break.
- **Rules and edge cases:**
  - 1. A five minute session counts as a session in the user's own record, on the rule in AMB-8700.
  - 2. The app never counts a short session as a break, on the rule in AMB-31804.
  - 3. A user who starts five minutes sees the same start and end controls, on the rule in AMB-31800.
  - 4. The app never adds a break to a five minute session on its own, on the rule in AMB-31800.
  - 5. A user who finishes sees the session's own end notice, on the rule in AMB-31802.
  - 6. The app never rounds five minutes up to a longer length, on the rule in AMB-31804.
  - 7. A user who runs two short sessions sees two entries, on the rule in AMB-31801.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the player; states: five minutes.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-8700.
- **Acceptance:**
  - [ ] Counted as a session.
  - [ ] Not a break.
  - [ ] Same controls.
  - [ ] No break added.
  - [ ] Two entries for two.
- **Test plan:** unit (short path), manual script (run two five minute sessions and open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the timer's own length at commit 37105ab and no rule covers a five minute session.
- **Arabic and RTL:** The length reads in the user's own direction.

### AMB-31801 A scene the user plays for five minutes

- **Parent / sub-features:** child of AMB-31800, children AMB-31801.1 (the scene), AMB-31801.2 (the listener), AMB-31801.3 (limits)
- **What it does:** Plays a scene for a five minute session without a fade that eats the time, and never skips the scene's own opening.
- **Rules and edge cases:**
  - 1. A scene in a five minute session starts at once without a long fade, on the rule in AMB-31800.
  - 2. The app never spends a short session fading in, on the rule in AMB-31804.
  - 3. A user who plays a scene for five minutes hears its own opening, on the rule in AMB-31801.
  - 4. The app never cuts a scene's own opening for a short session, on the rule in AMB-31801.
  - 5. A user who plays the same scene for an hour hears the same opening, on the rule in AMB-31800.
  - 6. The app never counts a short fade as a broken scene, on the rule in AMB-31804.
  - 7. A user who ends early sees the scene stop at once, on the rule in AMB-31801.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the player; states: short session.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31800.
- **Acceptance:**
  - [ ] Starts at once.
  - [ ] No long fade.
  - [ ] Opening heard.
  - [ ] Nothing cut.
  - [ ] Early end stops at once.
- **Test plan:** unit (scene path), manual script (play a scene for five minutes).
- **Sources:** our design.
- **Baseline:** no rule covers a scene played for five minutes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31802 A five minute session the user extends

- **Parent / sub-features:** child of AMB-31800, children AMB-31802.1 (the extension), AMB-31802.2 (the listener), AMB-31802.3 (limits)
- **What it does:** Lets the user add five minutes to a short session, and never restarts it from the beginning.
- **Rules and edge cases:**
  - 1. A user adds five minutes to a running session, on the rule in AMB-31800.
  - 2. The app never restarts a session for an extension, on the rule in AMB-31804.
  - 3. A user who extends sees the new end in plain words, on the rule in AMB-31802.
  - 4. The app never adds a break between the two lengths, on the rule in AMB-31802.
  - 5. A user who extends twice sees one session with three lengths, on the rule in AMB-31800.
  - 6. The app never counts an extension as a new session, on the rule in AMB-31804.
  - 7. A user who extends after the end sees a new session offered, on the rule in AMB-31802.
- **Data:** the session's own length.
- **API and events:** none.
- **UI:** the player; states: extended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31800.
- **Acceptance:**
  - [ ] Extension works.
  - [ ] Nothing restarted.
  - [ ] New end shown.
  - [ ] No break inserted.
  - [ ] One session.
- **Test plan:** unit (extension path), manual script (extend a five minute session twice).
- **Sources:** our design.
- **Baseline:** no rule covers a five minute session the user extends at commit 37105ab.
- **Arabic and RTL:** The new end reads in the user's own direction.

### AMB-31803 A record of many short sessions

- **Parent / sub-features:** child of AMB-31800, children AMB-31803.1 (the many), AMB-31803.2 (the listener), AMB-31803.3 (limits)
- **What it does:** Shows many short sessions as their own entries with a total that adds them, and never merges them into one.
- **Rules and edge cases:**
  - 1. Many short sessions appear as their own entries in the record, on the rule in AMB-31800.
  - 2. The app never merges short sessions into one entry, on the rule in AMB-31804.
  - 3. A user who reads the record sees a total that adds them, on the rule in AMB-31803.
  - 4. The app never hides a short session behind a longer one, on the rule in AMB-31803.
  - 5. A user who runs ten short sessions sees ten entries, on the rule in AMB-31800.
  - 6. The app never counts a merged total as one session, on the rule in AMB-31804.
  - 7. A user who deletes one sees the total change, on the rule in AMB-30400.
- **Data:** the sessions' own record.
- **API and events:** none.
- **UI:** the record; states: many short.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-31800.
- **Acceptance:**
  - [ ] Own entries.
  - [ ] Nothing merged.
  - [ ] Total adds them.
  - [ ] Nothing hidden.
  - [ ] Total changes on a delete.
- **Test plan:** unit (record path), manual script (run ten five minute sessions and open the record).
- **Sources:** our design.
- **Baseline:** no rule covers a record of many short sessions at commit 37105ab.
- **Arabic and RTL:** The total reads in the user's own direction.

### AMB-31804 What a short session never changes

- **Parent / sub-features:** child of AMB-31800, children AMB-31804.1 (the limits), AMB-31804.2 (the listener), AMB-31804.3 (limits)
- **What it does:** Keeps a short session a session like any other, and never a change to the user's scenes, their settings or their record's own rules.
- **Rules and edge cases:**
  - 1. A short session never changes the user's own scene list, on the rule in AMB-31804.
  - 2. A short session never changes the user's own break length, on the rule in AMB-8800.
  - 3. A short session never changes the volume the user set, on the rule in AMB-30300.
  - 4. A short session never changes another session's own record, on the rule in AMB-31804.
  - 5. A short session never changes a record shared with a family member, on the rule in AMB-26600.
  - 6. A short session never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A short session never changes what the app stores about the user, on the rule in AMB-31804.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any short session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer's own length.
- **Dependencies:** AMB-31800.
- **Acceptance:**
  - [ ] Scene list kept.
  - [ ] Break length kept.
  - [ ] Volume kept.
  - [ ] Other sessions kept.
  - [ ] Shared record kept.
- **Test plan:** unit (no stored change), manual script (run short and long sessions and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a short session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
