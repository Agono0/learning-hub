# 08.348 Ambient focus: a session the user starts right after another

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A break between sessions is AMB-32800, a scene that fades out is AMB-34100, and stored session extras are in `packages/db/src/repos/focus-extras.ts`.

### AMB-34800 A session the user starts right after another

- **Parent / sub-features:** child of AMB-33000, children AMB-34800.1 (the second session), AMB-34800.2 (the user), AMB-34800.3 (limits)
- **What it does:** Starts a second session as soon as the first ends, and never folds the two into one length in the user's own record.
- **Rules and edge cases:**
  - 1. A second session starts as the first ends, on the rule in AMB-33000.
  - 2. The app never folds two sessions into one length, on the rule in AMB-34804.
  - 3. A user who starts one sees both sessions counted apart, on the rule in AMB-34800.
  - 4. The app never changes the first session's own record, on the rule in AMB-34800.
  - 5. A user who looks sees each session with its own time, on the rule in AMB-34802.
  - 6. The app never counts the join as a single session, on the rule in AMB-34804.
  - 7. A user who takes a break between sees the break counted, on the rule in AMB-32800.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: second session.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Second session starts.
  - [ ] Nothing folded.
  - [ ] Both counted apart.
  - [ ] First record kept.
  - [ ] Break counted.
- **Test plan:** unit (back to back path), manual script (start a session as one ends).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores session extras at commit 37105ab and no rule covers two sessions back to back.
- **Arabic and RTL:** The times read in the user's own direction.

### AMB-34801 A fade that is still going when the next session starts

- **Parent / sub-features:** child of AMB-34800, children AMB-34801.1 (the fade), AMB-34801.2 (the user), AMB-34801.3 (limits)
- **What it does:** Ends the first session's fade when the next one starts, and never lets two scenes play over each other.
- **Rules and edge cases:**
  - 1. A first session's fade ends when the next starts, on the rule in AMB-34100.
  - 2. The app never lets two scenes play over each other, on the rule in AMB-34804.
  - 3. A user who starts one sees the new scene at its own volume, on the rule in AMB-34801.
  - 4. The app never changes the new scene's own sounds for the fade, on the rule in AMB-34801.
  - 5. A user who listens hears one scene only, on the rule in AMB-34800.
  - 6. The app never counts the cut fade as a finished session, on the rule in AMB-34804.
  - 7. A user who waits for the fade sees it finish before starting another, on the rule in AMB-34801.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: fade cut.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34800.
- **Acceptance:**
  - [ ] Old fade ends.
  - [ ] One scene at a time.
  - [ ] New scene at its volume.
  - [ ] Sounds kept.
  - [ ] Fade finish possible.
- **Test plan:** unit (fade path), manual script (start a session during a fade).
- **Sources:** our design.
- **Baseline:** no rule covers a fade still going when the next session starts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34802 A user who starts a third session in a row

- **Parent / sub-features:** child of AMB-34800, children AMB-34802.1 (the third), AMB-34802.2 (the user), AMB-34802.3 (limits)
- **What it does:** Keeps counting sessions apart however many a user runs in a row, and never turns a long stretch into one figure.
- **Rules and edge cases:**
  - 1. A third session in a row is counted apart from the first two, on the rule in AMB-33000.
  - 2. The app never turns a long stretch into one figure, on the rule in AMB-34804.
  - 3. A user who looks sees three sessions with three times, on the rule in AMB-34802.
  - 4. The app never changes the earlier sessions' own times, on the rule in AMB-34802.
  - 5. A user who looks at the day sees the total of the three, on the rule in AMB-34800.
  - 6. The app never counts the third as a repeat of the second, on the rule in AMB-34804.
  - 7. A user who stops after three sees the day's own total stand, on the rule in AMB-34802.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the record; states: three in a row.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34800.
- **Acceptance:**
  - [ ] Three counted apart.
  - [ ] Nothing merged.
  - [ ] Three times shown.
  - [ ] Earlier times kept.
  - [ ] Day total right.
- **Test plan:** unit (third path), manual script (run three sessions in a row).
- **Sources:** our design.
- **Baseline:** no rule covers a third session in a row at commit 37105ab.
- **Arabic and RTL:** The times read in the user's own direction.

### AMB-34803 A second session the user starts by mistake

- **Parent / sub-features:** child of AMB-34800, children AMB-34803.1 (the mistake), AMB-34803.2 (the user), AMB-34803.3 (limits)
- **What it does:** Lets a user take a session started by mistake out of their record, and never takes out one they sat through.
- **Rules and edge cases:**
  - 1. A user takes a session started by mistake out, on the rule in AMB-33000.
  - 2. The app never takes out a session the user sat through, on the rule in AMB-34804.
  - 3. A user who takes one out sees the day's own total follow, on the rule in AMB-34803.
  - 4. The app never changes the other sessions' own times, on the rule in AMB-34803.
  - 5. A user who looks sees the remaining sessions as before, on the rule in AMB-34800.
  - 6. The app never counts a taken out session as a break, on the rule in AMB-34804.
  - 7. A user who takes one out twice sees the same result, on the rule in AMB-34803.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the record; states: taken out.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34800.
- **Acceptance:**
  - [ ] Take out works.
  - [ ] Sat through kept.
  - [ ] Total follows.
  - [ ] Other times kept.
  - [ ] Twice is the same.
- **Test plan:** unit (mistake path), manual script (start a session and take it out).
- **Sources:** our design.
- **Baseline:** no rule covers a session started by mistake at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34804 What a session in a row never changes

- **Parent / sub-features:** child of AMB-34800, children AMB-34804.1 (the limits), AMB-34804.2 (the user), AMB-34804.3 (limits)
- **What it does:** Keeps a session in a row a session of its own, and never a change to the scene, the break or the user's own record of another session.
- **Rules and edge cases:**
  - 1. A session in a row never changes the scene's own sounds, on the rule in AMB-34804.
  - 2. A session in a row never changes the break's own length, on the rule in AMB-32800.
  - 3. A session in a row never changes another session's own time, on the rule in AMB-34804.
  - 4. A session in a row never changes the user's own volume, on the rule in AMB-34804.
  - 5. A session in a row never changes the user's own device settings, on the rule in AMB-34804.
  - 6. A session in a row never changes a scene the user shared with someone else, on the rule in AMB-34804.
  - 7. A session in a row never changes what the user's own journal holds for the day, on the rule in AMB-34804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any session in a row.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for session extras.
- **Dependencies:** AMB-34800.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Break kept.
  - [ ] Other times kept.
  - [ ] Volume kept.
  - [ ] Journal kept.
- **Test plan:** unit (no stored change), manual script (run two sessions and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a session in a row never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
