# 08.266 Ambient focus: the record when the phone is shared with a family member

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record over a month is AMB-18000, two accounts on one device is AMB-23600, and the record is stored through `packages/db/src/repos/focus-extras.ts`.

### AMB-26600 The record when the phone is shared with a family member

- **Parent / sub-features:** child of AMB-18000, children AMB-26600.1 (the share), AMB-26600.2 (the user), AMB-26600.3 (limits)
- **What it does:** Keeps each person's own sessions in the record when two people use one phone, and never blends their minutes into one figure.
- **Rules and edge cases:**
  - 1. Each person's own sessions stay under their own account, on the rule in AMB-23600.
  - 2. The app never adds one person's minutes to another's own total, on the rule in AMB-26604.
  - 3. A person who opens the record sees their own sessions only, on the rule in AMB-26600.
  - 4. The app never shows one person's own scene names in another's record, on the rule in AMB-26604.
  - 5. A person who signs out leaves their own record behind on the phone, on the rule in AMB-26600.
  - 6. The app never counts a session started before a sign in as the new person's, on the rule in AMB-26602.
  - 7. A family member who signs in on the same phone starts with an empty record, on the rule in AMB-26600.
- **Data:** each account's own sessions.
- **API and events:** none.
- **UI:** the record view; states: shared phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record's own sessions.
- **Dependencies:** AMB-18000.
- **Acceptance:**
  - [ ] Sessions per account.
  - [ ] Totals not blended.
  - [ ] Own sessions only.
  - [ ] No scene names leaked.
  - [ ] Empty record for a new person.
- **Test plan:** unit (shared path), manual script (run sessions in two accounts on one phone and read both records).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the record's own sessions at commit 37105ab and no rule covers a phone shared by two people.
- **Arabic and RTL:** Direction independent.

### AMB-26601 A session one person starts on a shared phone

- **Parent / sub-features:** child of AMB-26600, children AMB-26601.1 (the start), AMB-26601.2 (the user), AMB-26601.3 (limits)
- **What it does:** Keeps a session on a shared phone under the person who started it, and never under whoever holds the phone when it ends.
- **Rules and edge cases:**
  - 1. A session belongs to the account that started it, on the rule in AMB-26600.
  - 2. The app never moves a running session to another account on the phone, on the rule in AMB-26604.
  - 3. A person who signs out mid session sees the session end with their own stretch kept, on the rule in AMB-26601.
  - 4. The app never keeps a session running under an account that signed out, on the rule in AMB-26601.
  - 5. A person who hands the phone over while a session runs keeps the stretch in their own record, on the rule in AMB-26600.
  - 6. The app never counts the handover as a pause, on the rule in AMB-15603.
  - 7. A person who signs back in sees the session gone from the running state and in their record, on the rule in AMB-26601.
- **Data:** the session and the account that started it.
- **API and events:** none.
- **UI:** the session; states: shared phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record's own sessions.
- **Dependencies:** AMB-26600.
- **Acceptance:**
  - [ ] Session stays with its starter.
  - [ ] Nothing moved.
  - [ ] Sign out ends it.
  - [ ] Handover not a pause.
  - [ ] Record correct after sign in.
- **Test plan:** unit (start path), manual script (start a session, sign out, sign in as the other person).
- **Sources:** our design.
- **Baseline:** no rule covers a session one person starts on a shared phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26602 A record a family member opens

- **Parent / sub-features:** child of AMB-26600, children AMB-26602.1 (the other reader), AMB-26602.2 (the user), AMB-26602.3 (limits)
- **What it does:** Shows a family member only their own record when they open it on the shared phone, and never the other person's minutes.
- **Rules and edge cases:**
  - 1. A family member who opens the record sees their own sessions, on the rule in AMB-26600.
  - 2. The app never shows the other person's own minutes to whoever opens the record, on the rule in AMB-26604.
  - 3. A family member who opens the week view sees their own week, on the rule in AMB-26602.
  - 4. The app never shows the other person's own scene names in a summary, on the rule in AMB-26602.
  - 5. A family member who asks about the other person's own record is told nothing, on the rule in AMB-26604.
  - 6. The app never counts an open record as a shared view, on the rule in AMB-26602.
  - 7. A family member who opens the record after the other person removed theirs sees only their own, on the rule in AMB-26600.
- **Data:** each account's own sessions.
- **API and events:** none.
- **UI:** the record view; states: other person's account.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record's own sessions.
- **Dependencies:** AMB-26600.
- **Acceptance:**
  - [ ] Own sessions only.
  - [ ] Nothing of the other's.
  - [ ] Own week.
  - [ ] Nothing said about the other.
  - [ ] Own record after a removal.
- **Test plan:** unit (reader path), manual script (open the record as each person on the shared phone).
- **Sources:** our design.
- **Baseline:** no rule covers a record a family member opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26603 The shared phone when one person turns reminders off

- **Parent / sub-features:** child of AMB-26600, children AMB-26603.1 (the setting), AMB-26603.2 (the user), AMB-26603.3 (limits)
- **What it does:** Keeps each person's own reminders and sounds on a shared phone, and never lets one person's setting reach the other's sessions.
- **Rules and edge cases:**
  - 1. Each account keeps its own reminder and sound settings on the phone, on the rule in AMB-26600.
  - 2. The app never applies one person's own settings to the other's session, on the rule in AMB-26604.
  - 3. A person who turns reminders off sees no reminder for their own sessions, on the rule in AMB-26603.
  - 4. The app never turns the other person's reminders off with them, on the rule in AMB-26603.
  - 5. A person whose reminders are on hears them while the other's are off, on the rule in AMB-26603.
  - 6. The app never changes the phone's own notification settings through an account's choice, on the rule in AMB-26604.
  - 7. A person who signs out keeps their own settings for their next sign in, on the rule in AMB-26600.
- **Data:** each account's own settings.
- **API and events:** none.
- **UI:** the settings screen; states: shared phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for each account's own settings.
- **Dependencies:** AMB-26600.
- **Acceptance:**
  - [ ] Settings per account.
  - [ ] Nothing applied across.
  - [ ] Reminders off for one only.
  - [ ] Phone settings untouched.
  - [ ] Settings kept after sign out.
- **Test plan:** unit (settings path), manual script (turn reminders off in one account and run a session in the other).
- **Sources:** our design.
- **Baseline:** no rule covers the shared phone when one person turns reminders off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26604 What a shared phone never changes

- **Parent / sub-features:** child of AMB-26600, children AMB-26604.1 (the limits), AMB-26604.2 (the user), AMB-26604.3 (limits)
- **What it does:** Keeps each account's own record, scenes and settings apart, and never lets one person's session change another's.
- **Rules and edge cases:**
  - 1. One person's session never changes the other's own minutes, on the rule in AMB-26600.
  - 2. One person's scene never changes the other's own scene list, on the rule in AMB-26602.
  - 3. One person's settings never change the other's, on the rule in AMB-26603.
  - 4. One person's record removal never changes the other's record, on the rule in AMB-26604.
  - 5. One person's sign out never ends the other's session, on the rule in AMB-26601.
  - 6. One person's own volume never changes the other's sessions, on the rule in AMB-9600.
  - 7. One person's journal note never appears in the other's record, on the rule in AMB-26604.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: shared phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record's own sessions.
- **Dependencies:** AMB-26600.
- **Acceptance:**
  - [ ] Minutes apart.
  - [ ] Scene lists apart.
  - [ ] Settings apart.
  - [ ] Sign out per account.
  - [ ] Notes apart.
- **Test plan:** unit (isolation path), manual script (act in one account and read the other's record and scenes).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared phone never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
