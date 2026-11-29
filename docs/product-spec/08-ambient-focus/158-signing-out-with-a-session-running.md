# 08.158 Ambient focus: signing out with a session running

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session when the phone is shut down is AMB-14800 and a reinstall is AMB-5600. Records are written through `packages/db/src/repos/focus-extras.ts`.

### AMB-15800 Signing out with a session running

- **Parent / sub-features:** child of AMB-5600, children AMB-15800.1 (the session), AMB-15800.2 (the record), AMB-15800.3 (limits)
- **What it does:** Ends a running session at sign-out and keeps its record for the account.
- **Rules and edge cases:**
  - 1. A session running at sign-out ends at that moment and the app never keeps it running after the account is gone.
  - 2. The app records the session's full length before it signs out and the app never loses it.
  - 3. The app stops the sound at sign-out and the app never plays a scene with no account signed in.
  - 4. The app keeps the session's habit day marked for that account, on the rule in AMB-13200.
  - 5. The app never asks the user to end the session first.
  - 6. The app never shows a line about a session that was running.
  - 7. The app keeps the user's own length and volume for the next sign-in, on the rule in AMB-14600.
- **Data:** the session row written before the sign-out.
- **API and events:** the sign-out ends any running session.
- **UI:** the session screen and the sign-out flow; states: session running, signed out.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, app shell (path unknown at 37105ab).
- **Dependencies:** AMB-5600, AMB-14800, AMB-13200.
- **Acceptance:**
  - [ ] Session ends at sign-out.
  - [ ] Full length recorded.
  - [ ] Sound stopped.
  - [ ] Habit day marked.
  - [ ] No question asked.
- **Test plan:** unit (sign-out during a session), manual script (start a session, sign out, sign in).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers sign-out during a session.
- **Arabic and RTL:** Direction independent.

### AMB-15801 Signing out while the record is being written

- **Parent / sub-features:** child of AMB-15800, children AMB-15801.1 (the write), AMB-15801.2 (the record), AMB-15801.3 (limits)
- **What it does:** Keeps a session's record whole when the account signs out at the moment it is written.
- **Rules and edge cases:**
  - 1. A record written at the moment of sign-out lands whole and the app never writes half a row.
  - 2. The app never loses the session because the account signed out first.
  - 3. The app keeps the session's own length and its scene and the app never fills a missing field with a guess.
  - 4. The app never writes the record to another account.
  - 5. The app never shows the record as failed to the user.
  - 6. The app never retries a write after the account is gone.
  - 7. The app keeps the record for the next sign-in and shows it then, on the rule in AMB-11400.
- **Data:** the session row written in one transaction.
- **API and events:** the write completes before the account is cleared.
- **UI:** the record screen; states: written, shown next sign-in.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-15800, AMB-11400.
- **Acceptance:**
  - [ ] Whole row written.
  - [ ] Session not lost.
  - [ ] No guessed field.
  - [ ] Not another account's.
  - [ ] Shown next sign-in.
- **Test plan:** unit (sign-out during a write), manual script (end a session and sign out at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers sign-out during a record write at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15802 A session that cannot be recorded at sign-out

- **Parent / sub-features:** child of AMB-15800, children AMB-15802.1 (the failure), AMB-15802.2 (the words), AMB-15802.3 (limits)
- **What it does:** Keeps the user informed, in one line, when a session cannot be saved before sign-out.
- **Rules and edge cases:**
  - 1. A session that cannot be recorded at sign-out says so in one line and the app never signs out silently with a lost session.
  - 2. The app never blocks the sign-out for a record that cannot be written.
  - 3. The app never keeps the session's data on the device after sign-out for another account to find.
  - 4. The app never shows an error screen and never asks the user to try again.
  - 5. The app never counts a session it could not record, on the rule in AMB-13700.
  - 6. The app keeps the habit day unmarked when the record fails and the app never marks it without one.
  - 7. The app never tells the user which account's session was lost.
- **Data:** none beyond the attempted write.
- **API and events:** the sign-out reports a failed write in one line.
- **UI:** the sign-out flow; states: recorded, not recorded.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, app shell (path unknown).
- **Dependencies:** AMB-15800, AMB-13700.
- **Acceptance:**
  - [ ] One line shown.
  - [ ] Sign-out not blocked.
  - [ ] No data left behind.
  - [ ] Habit day unmarked.
  - [ ] No error screen.
- **Test plan:** unit (failed write at sign-out), manual script (sign out with storage full).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a record that fails at sign-out at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### AMB-15803 A session still running after the account signs out elsewhere

- **Parent / sub-features:** child of AMB-15800, children AMB-15803.1 (the other device), AMB-15803.2 (this device), AMB-15803.3 (limits)
- **What it does:** Keeps a session on this device from running on an account that signed out on another device.
- **Rules and edge cases:**
  - 1. A session on this device ends when the account signs out on another device and the app never keeps it running.
  - 2. The app records the session's length before it ends and the app never drops it, on the rule in AMB-5800.
  - 3. The app stops the sound at that moment and the app never plays for an account that is gone.
  - 4. The app never shows a line about another device on the session screen.
  - 5. The app keeps the record for the next sign-in and shows it then.
  - 6. The app never ends a session for another account on the same device, on the rule in AMB-15500.
  - 7. The app never retries the session's sound after the account is gone.
- **Data:** the session row written before the account clears.
- **API and events:** the account's sign-out reaches this device.
- **UI:** the session screen; states: running, ended.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, app shell (path unknown).
- **Dependencies:** AMB-15800, AMB-5800, AMB-15500.
- **Acceptance:**
  - [ ] Session ends here.
  - [ ] Length recorded.
  - [ ] Sound stopped.
  - [ ] No line shown.
  - [ ] Other account untouched.
- **Test plan:** unit (remote sign-out), manual script (sign out on a second device during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a sign-out on another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15804 What signing out never does

- **Parent / sub-features:** child of AMB-15800, children AMB-15804.1 (no loss), AMB-15804.2 (no report), AMB-15804.3 (limits)
- **What it does:** Keeps a sign-out from losing a record, keeping a sound playing or telling anyone about the session.
- **Rules and edge cases:**
  - 1. Signing out never loses a recorded session and the app never removes one from the account's record.
  - 2. The app never keeps the sound playing after sign-out and never leaves a scene loaded for the next account, on the rule in AMB-15500.
  - 3. The app never reports a sign-out and never counts sessions lost at sign-out.
  - 4. The app never tells another person that a session was running.
  - 5. The app never marks a habit day for a session it could not record, on the rule in AMB-15802.
  - 6. The app never keeps the user's notes on the device after sign-out.
  - 7. The help states in one sentence that signing out ends a running session and keeps its record.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-15800, AMB-15802.
- **Acceptance:**
  - [ ] No record lost.
  - [ ] No sound left playing.
  - [ ] Nothing reported.
  - [ ] Nobody told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session, sign out, sign in, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a sign-out may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
