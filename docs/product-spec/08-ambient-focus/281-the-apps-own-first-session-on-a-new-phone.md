# 08.281 Ambient focus: the app's own first session on a new phone

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The record on a new device is AMB-18500, two accounts on one device is AMB-23600, and settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-28100 The app's own first session on a new phone

- **Parent / sub-features:** child of AMB-18500, children AMB-28100.1 (the new phone), AMB-28100.2 (the user), AMB-28100.3 (limits)
- **What it does:** Starts a user's first session on a new phone with the scene and length they had on the old one, and never makes them set them again.
- **Rules and edge cases:**
  - 1. A first session on a new phone uses the user's own last scene, on the rule in AMB-18500.
  - 2. The app never resets the user's own length on a new phone, on the rule in AMB-28104.
  - 3. A user who signs in on a new phone sees their own scene list, on the rule in AMB-28100.
  - 4. The app never copies another account's own settings onto the new phone, on the rule in AMB-23600.
  - 5. A user whose old phone had a session running finds it ended with its stretch kept, on the rule in AMB-28100.
  - 6. The app never counts the first session on a new phone as a new account, on the rule in AMB-28104.
  - 7. A user who plays a scene on the new phone sees it counted from that play, on the rule in AMB-28101.
- **Data:** the user's own scenes, length and record.
- **API and events:** none.
- **UI:** the start screen; states: new phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-18500.
- **Acceptance:**
  - [ ] Last scene used.
  - [ ] Length kept.
  - [ ] Scene list there.
  - [ ] No other account's settings.
  - [ ] Stretch from the old phone kept.
- **Test plan:** unit (new phone path), manual script (sign in on a second phone and start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the user's own settings at commit 37105ab and no rule covers the first session on a new phone.
- **Arabic and RTL:** Direction independent.

### AMB-28101 A scene the old phone had but the new one lacks

- **Parent / sub-features:** child of AMB-28100, children AMB-28101.1 (the missing scene), AMB-28101.2 (the user), AMB-28101.3 (limits)
- **What it does:** Names a scene the old phone had and the new one has not downloaded, and never plays a silent stand in for it.
- **Rules and edge cases:**
  - 1. A scene missing on the new phone is named in one plain line, on the rule in AMB-28100.
  - 2. The app never plays a silent stand in for a missing scene, on the rule in AMB-28104.
  - 3. A user who sees the line can download the scene before starting, on the rule in AMB-28101.
  - 4. The app never removes the missing scene from the user's own list, on the rule in AMB-28101.
  - 5. A user who starts a session without it hears the app's own default and knows it, on the rule in AMB-21000.
  - 6. The app never counts a missing scene as one the user removed, on the rule in AMB-28104.
  - 7. A user who downloads the scene later sees it play as on the old phone, on the rule in AMB-28100.
- **Data:** the user's own scenes and their files.
- **API and events:** none.
- **UI:** the scene list; states: scene missing.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Missing scene named.
  - [ ] Nothing played in its place.
  - [ ] Download offered.
  - [ ] List entry kept.
  - [ ] Default named when used.
- **Test plan:** unit (missing path), manual script (sign in on a phone that lacks one of the user's scenes).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the old phone had but the new one lacks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28102 A new phone with the app's own older version

- **Parent / sub-features:** child of AMB-28100, children AMB-28102.1 (the older app), AMB-28102.2 (the user), AMB-28102.3 (limits)
- **What it does:** Tells a user when a new phone's app is older than the one they had, and never hides scenes the older app cannot play.
- **Rules and edge cases:**
  - 1. An older app on a new phone says which scenes it cannot play, on the rule in AMB-28100.
  - 2. The app never hides a scene the older version cannot play, on the rule in AMB-28104.
  - 3. A user who sees the line can update the app before starting, on the rule in AMB-28102.
  - 4. The app never plays a scene the older version cannot handle, on the rule in AMB-28102.
  - 5. A user who updates sees the full list, on the rule in AMB-28100.
  - 6. The app never counts an unplayable scene as a broken one, on the rule in AMB-28104.
  - 7. A user who starts a session with the older app hears a scene it can play, on the rule in AMB-28102.
- **Data:** the user's own scenes and the app's own version.
- **API and events:** none.
- **UI:** the scene list; states: older app.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Unplayable scenes named.
  - [ ] Nothing hidden.
  - [ ] Update offered.
  - [ ] Nothing played that cannot work.
  - [ ] Full list after an update.
- **Test plan:** unit (older app path), manual script (sign in on a phone with an older app version).
- **Sources:** our design.
- **Baseline:** no rule covers a new phone with the app's own older version at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28103 A new phone the user shares with someone else

- **Parent / sub-features:** child of AMB-28100, children AMB-28103.1 (the shared new phone), AMB-28103.2 (the user), AMB-28103.3 (limits)
- **What it does:** Keeps each person's own scenes and record apart on a new phone two people sign in on, and never shows one person's own scenes to the other.
- **Rules and edge cases:**
  - 1. Each person's own scenes stay under their own account on the new phone, on the rule in AMB-23600.
  - 2. The app never shows one person's own scene list to the other, on the rule in AMB-28104.
  - 3. A user who signs in after the other sees only their own scenes, on the rule in AMB-28103.
  - 4. The app never copies the first person's own settings to the second, on the rule in AMB-28103.
  - 5. A user who signs out leaves their own record behind on the phone, on the rule in AMB-28100.
  - 6. The app never counts a second sign in as a new phone, on the rule in AMB-28104.
  - 7. A user who plays a scene on the shared phone sees it in their own record only, on the rule in AMB-28103.
- **Data:** each account's own scenes and record.
- **API and events:** none.
- **UI:** the scene list; states: two people on one new phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Scenes per account.
  - [ ] Nothing shown across.
  - [ ] Own record only.
  - [ ] Nothing copied.
  - [ ] Record kept after sign out.
- **Test plan:** unit (shared path), manual script (sign two accounts in on one new phone).
- **Sources:** our design.
- **Baseline:** no rule covers a new phone the user shares with someone else at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28104 What a new phone never changes

- **Parent / sub-features:** child of AMB-28100, children AMB-28104.1 (the limits), AMB-28104.2 (the user), AMB-28104.3 (limits)
- **What it does:** Keeps a new phone a new place to listen, and never a change to the user's own record, their scenes, or the old phone's own state.
- **Rules and edge cases:**
  - 1. A new phone never changes the user's own record, on the rule in AMB-15603.
  - 2. A new phone never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 3. A new phone never changes the old phone's own settings, on the rule in AMB-28100.
  - 4. A new phone never changes another person's own account on it, on the rule in AMB-28103.
  - 5. A new phone never changes the app's own default scene, on the rule in AMB-21000.
  - 6. A new phone never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A new phone never changes what the app stores about the user, on the rule in AMB-28104.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any new phone.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Record kept.
  - [ ] Scenes kept.
  - [ ] Old phone kept.
  - [ ] Other account kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change beyond the new device), manual script (sign in on a new phone and compare both phones).
- **Sources:** our design.
- **Baseline:** no rule covers what a new phone never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
