# 08.309 Ambient focus: a session started on two phones at once

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's own first session on a new phone is AMB-28100, the record when the phone is shared with a family member is AMB-26600, and the record lives in `packages/db/src/repos/focus-extras.ts`.

### AMB-30900 A session started on two phones at once

- **Parent / sub-features:** child of AMB-28100, children AMB-30900.1 (the two sessions), AMB-30900.2 (the listener), AMB-30900.3 (limits)
- **What it does:** Lets the user start a session on two phones by mistake and says plainly that both are playing, and never merges the two into one.
- **Rules and edge cases:**
  - 1. A user who starts a session on a second phone sees one plain line that another session is playing, on the rule in AMB-28100.
  - 2. The app never merges two sessions into one record, on the rule in AMB-30904.
  - 3. A user who sees the line can stop the session on either phone, on the rule in AMB-30900.
  - 4. The app never stops the other session on its own, on the rule in AMB-30900.
  - 5. A user who stops one phone hears the other carry on, on the rule in AMB-30902.
  - 6. The app never counts the second session as a doubled length, on the rule in AMB-30904.
  - 7. A user who ends both sees two sessions in the record, on the rule in AMB-30901.
- **Data:** each phone's own session.
- **API and events:** none.
- **UI:** the player on both phones; states: two sessions.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Records kept apart.
  - [ ] Either can be stopped.
  - [ ] Other session untouched.
  - [ ] Two sessions recorded.
- **Test plan:** unit (two-session path), manual script (start a session on two phones with one account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers two sessions started at once.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30901 Two sessions in the user's own record

- **Parent / sub-features:** child of AMB-30900, children AMB-30901.1 (the record), AMB-30901.2 (the listener), AMB-30901.3 (limits)
- **What it does:** Shows two sessions from two phones as two, and never adds their lengths together.
- **Rules and edge cases:**
  - 1. Two sessions from two phones appear as two in the record, on the rule in AMB-30900.
  - 2. The app never adds two overlapping lengths into one, on the rule in AMB-30904.
  - 3. A user who opens the record sees which phone each session came from, on the rule in AMB-30901.
  - 4. The app never hides the shorter session, on the rule in AMB-30901.
  - 5. A user who deletes one sees the other kept, on the rule in AMB-30400.
  - 6. The app never counts two sessions as a longer day, on the rule in AMB-30904.
  - 7. A user who reads the totals sees them counted once each, on the rule in AMB-30901.
- **Data:** each phone's own session.
- **API and events:** none.
- **UI:** the record; states: two sessions.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30900.
- **Acceptance:**
  - [ ] Two entries.
  - [ ] No summed length.
  - [ ] Phone named per session.
  - [ ] Shorter one shown.
  - [ ] Delete one keeps the other.
- **Test plan:** unit (record path), manual script (run two overlapping sessions and open the record).
- **Sources:** our design.
- **Baseline:** no rule covers two sessions in the user's own record at commit 37105ab.
- **Arabic and RTL:** The phone's own name reads in the user's direction.

### AMB-30902 A session the user stops on one phone

- **Parent / sub-features:** child of AMB-30900, children AMB-30902.1 (the stop), AMB-30902.2 (the listener), AMB-30902.3 (limits)
- **What it does:** Stops one phone's session and leaves the other playing, and never pauses the other one.
- **Rules and edge cases:**
  - 1. A user who stops a session on one phone leaves the other playing, on the rule in AMB-30900.
  - 2. The app never pauses the other phone's session, on the rule in AMB-30904.
  - 3. A user who stops one sees that phone's own length kept in the record, on the rule in AMB-30902.
  - 4. The app never changes the other phone's own volume, on the rule in AMB-30902.
  - 5. A user who ends the other later sees it recorded as its own session, on the rule in AMB-30900.
  - 6. The app never counts a stop on one phone as a stop on both, on the rule in AMB-30904.
  - 7. A user who starts again on the stopped phone sees a third session, on the rule in AMB-30902.
- **Data:** each phone's own session.
- **API and events:** none.
- **UI:** the player on both phones; states: one stopped.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30900.
- **Acceptance:**
  - [ ] Other session plays on.
  - [ ] Nothing paused.
  - [ ] Length kept.
  - [ ] Other volume untouched.
  - [ ] Third session counted separately.
- **Test plan:** unit (stop path), manual script (stop one of two sessions).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user stops on one phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30903 A second phone the user is signed out of

- **Parent / sub-features:** child of AMB-30900, children AMB-30903.1 (the sign out), AMB-30903.2 (the listener), AMB-30903.3 (limits)
- **What it does:** Stops a session when the user signs out on that phone, and never leaves a timer running on a phone with no account.
- **Rules and edge cases:**
  - 1. Signing out on one phone stops that phone's own session, on the rule in AMB-30900.
  - 2. The app never leaves a timer running on a phone with no account, on the rule in AMB-30904.
  - 3. A user who signs out sees the session's own length kept in the record, on the rule in AMB-30903.
  - 4. The app never deletes the record from the phone that signed out, on the rule in AMB-30903.
  - 5. A user who signs back in sees the record as it was, on the rule in AMB-30900.
  - 6. The app never counts a sign out as a deleted session, on the rule in AMB-30904.
  - 7. A user who signed out elsewhere sees their other phone's session carry on, on the rule in AMB-30903.
- **Data:** the record and the phone's own account.
- **API and events:** none.
- **UI:** the player; states: signed out.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30900.
- **Acceptance:**
  - [ ] Session stopped.
  - [ ] No timer left.
  - [ ] Length kept.
  - [ ] Record kept on the phone.
  - [ ] Other phone unaffected.
- **Test plan:** unit (sign-out path), manual script (sign out during a session on one of two phones).
- **Sources:** our design.
- **Baseline:** no rule covers a second phone the user is signed out of at commit 37105ab.
- **Arabic and RTL:** Direction follows the screen's own text.

### AMB-30904 What a second session never changes

- **Parent / sub-features:** child of AMB-30900, children AMB-30904.1 (the limits), AMB-30904.2 (the listener), AMB-30904.3 (limits)
- **What it does:** Keeps a second session a separate run on another phone, and never a change to the first one or to the user's own settings.
- **Rules and edge cases:**
  - 1. A second session never changes the first session's own record, on the rule in AMB-30904.
  - 2. A second session never changes the timer's own settings, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A second session never changes the volume the user set on the other phone, on the rule in AMB-30300.
  - 4. A second session never changes the user's own scene list, on the rule in AMB-30904.
  - 5. A second session never changes a record shared with a family member, on the rule in AMB-26600.
  - 6. A second session never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A second session never changes what the app stores about the user beyond each run, on the rule in AMB-30904.
- **Data:** none.
- **API and events:** none.
- **UI:** the record; states: any second session.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-30900.
- **Acceptance:**
  - [ ] First record kept.
  - [ ] Timer settings kept.
  - [ ] Volume kept.
  - [ ] Scene list kept.
  - [ ] Shared record kept.
- **Test plan:** unit (no stored change), manual script (run two sessions and compare both records).
- **Sources:** our design.
- **Baseline:** no rule covers what a second session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
