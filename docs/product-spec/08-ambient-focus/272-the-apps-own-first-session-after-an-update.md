# 08.272 Ambient focus: the app's own first session after an update

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app updates while a session runs is AMB-7000, the scene the app starts with is AMB-21000, and settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-27200 The app's own first session after an update

- **Parent / sub-features:** child of AMB-7000, children AMB-27200.1 (the first session), AMB-27200.2 (the user), AMB-27200.3 (limits)
- **What it does:** Starts a user's first session after an update with the scene and length they had before it, and never resets their own choices.
- **Rules and edge cases:**
  - 1. A first session after an update starts with the scene the user last played, on the rule in AMB-21000.
  - 2. The app never resets the user's own length or scene through an update, on the rule in AMB-27204.
  - 3. A user who opens the app after an update sees the same start screen as before, on the rule in AMB-27200.
  - 4. The app never shows a tour of what changed before the user can start a session, on the rule in AMB-27204.
  - 5. A user who had a session running when the update landed finds it ended with its stretch kept, on the rule in AMB-7000.
  - 6. The app never counts the update as a session, on the rule in AMB-27200.
  - 7. A user whose own scene the update removed sees the app's own default in its place with a plain line, on the rule in AMB-27201.
- **Data:** the user's own scene and length.
- **API and events:** none.
- **UI:** the start screen; states: first open after an update.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-7000.
- **Acceptance:**
  - [ ] Last scene kept.
  - [ ] Length kept.
  - [ ] Start screen the same.
  - [ ] Nothing blocking the first session.
  - [ ] Stretch kept from before.
- **Test plan:** unit (first session path), manual script (play a scene, update the app, and start again).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own settings at commit 37105ab and no rule covers the first session after an update.
- **Arabic and RTL:** Direction independent.

### AMB-27201 An update that removes the user's own scene

- **Parent / sub-features:** child of AMB-27200, children AMB-27201.1 (the removal), AMB-27201.2 (the user), AMB-27201.3 (limits)
- **What it does:** Tells a user plainly when an update takes away a scene they used, and never swaps in another scene without saying so.
- **Rules and edge cases:**
  - 1. A scene an update removed is named in one plain line, on the rule in AMB-27200.
  - 2. The app never swaps another scene into its place without saying so, on the rule in AMB-27204.
  - 3. A user who sees the line can pick another scene before starting, on the rule in AMB-27201.
  - 4. The app never keeps a removed scene in the list as if it worked, on the rule in AMB-27201.
  - 5. A user whose scene returns in a later update sees it listed again, on the rule in AMB-21000.
  - 6. The app never counts a removed scene as the user's own choice, on the rule in AMB-27201.
  - 7. A user whose own record holds sessions from the removed scene keeps them, on the rule in AMB-15603.
- **Data:** the user's own scenes and record.
- **API and events:** none.
- **UI:** the scene list; states: scene removed by an update.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-27200.
- **Acceptance:**
  - [ ] Removed scene named.
  - [ ] No silent swap.
  - [ ] Another scene can be picked.
  - [ ] Nothing listed that cannot play.
  - [ ] Record kept.
- **Test plan:** unit (removal path), manual script (update an app version that drops a scene and open the list).
- **Sources:** our design.
- **Baseline:** no rule covers an update that removes the user's own scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27202 An update that changes the app's own sounds

- **Parent / sub-features:** child of AMB-27200, children AMB-27202.1 (the sounds), AMB-27202.2 (the user), AMB-27202.3 (limits)
- **What it does:** Keeps the app's own chimes as the user set them when an update brings new ones, and never switches a user onto a new sound without their word.
- **Rules and edge cases:**
  - 1. An update that brings new chimes leaves the user's own choice in place, on the rule in AMB-27200.
  - 2. The app never switches a user onto a new chime on its own, on the rule in AMB-27204.
  - 3. A user who hears a new chime in a session is told it is new, on the rule in AMB-27202.
  - 4. The app never plays a chime the user turned off, on the rule in AMB-27204.
  - 5. A user who picks a new chime hears it from the next session, on the rule in AMB-27200.
  - 6. The app never changes the phone's own notification sounds through an update, on the rule in AMB-27202.
  - 7. A user whose chosen chime an update removed sees the app's own default with a plain line, on the rule in AMB-27201.
- **Data:** the user's own chime choice.
- **API and events:** none.
- **UI:** the settings screen; states: new chimes.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-27200.
- **Acceptance:**
  - [ ] Choice kept.
  - [ ] Nothing switched alone.
  - [ ] New chime named.
  - [ ] Off chimes stay off.
  - [ ] Phone sounds untouched.
- **Test plan:** unit (chime path), manual script (update to a version with a new chime and start a session).
- **Sources:** our design.
- **Baseline:** no rule covers an update that changes the app's own sounds at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27203 An update that arrives mid session

- **Parent / sub-features:** child of AMB-27200, children AMB-27203.1 (the mid session), AMB-27203.2 (the user), AMB-27203.3 (limits)
- **What it does:** Waits to install an update until the session ends, and never restarts the app under a running session.
- **Rules and edge cases:**
  - 1. An update that arrives mid session waits for the session to end, on the rule in AMB-7000.
  - 2. The app never restarts under a running session, on the rule in AMB-27204.
  - 3. A user who sees the waiting update can install it after the session, on the rule in AMB-27203.
  - 4. The app never counts a waiting update as a failed one, on the rule in AMB-27203.
  - 5. A user whose session ends sees the update install then, on the rule in AMB-27200.
  - 6. The app never changes the scene playing while an update waits, on the rule in AMB-27204.
  - 7. A user who ends a session and installs at once finds the next session on the new version, on the rule in AMB-27203.
- **Data:** the app's own version and the session state.
- **API and events:** none.
- **UI:** the session; states: update waiting.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-27200.
- **Acceptance:**
  - [ ] Update waits.
  - [ ] Nothing restarts mid session.
  - [ ] Install after the session.
  - [ ] Not counted as failed.
  - [ ] Next session on the new version.
- **Test plan:** unit (mid session path), manual script (start a session and let an update arrive).
- **Sources:** our design.
- **Baseline:** no rule covers an update that arrives mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27204 What an update never changes

- **Parent / sub-features:** child of AMB-27200, children AMB-27204.1 (the limits), AMB-27204.2 (the user), AMB-27204.3 (limits)
- **What it does:** Keeps an update a change to the app, and never a change to the user's own scenes, their record, or a session already running.
- **Rules and edge cases:**
  - 1. An update never changes the user's own scene or their default length, on the rule in AMB-21000.
  - 2. An update never changes the user's own record of listening, on the rule in AMB-15603.
  - 3. An update never changes a session already running, on the rule in AMB-27203.
  - 4. An update never changes the user's own chime or volume choices, on the rule in AMB-9600.
  - 5. An update never changes another person's own scenes on a shared phone, on the rule in AMB-26600.
  - 6. An update never changes the phone's own notification or sound settings, on the rule in AMB-27204.
  - 7. An update never changes what the app stores about the user, on the rule in `packages/db/src/repos/focus-extras.ts`.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any update.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-27200.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record kept.
  - [ ] Running session kept.
  - [ ] Chimes kept.
  - [ ] Phone settings kept.
- **Test plan:** unit (no stored change), manual script (update the app and compare the settings and the record).
- **Sources:** our design.
- **Baseline:** no rule covers what an update never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
