# 08.287 Ambient focus: a scene the user sends to a friend

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session summary the user shares is AMB-25400, a scene's own parts the user saves as a second scene is AMB-26500, and scene data lives in `packages/db/src/repos/audio.ts`.

### AMB-28700 A scene the user sends to a friend

- **Parent / sub-features:** child of AMB-25400, children AMB-28700.1 (the send), AMB-28700.2 (the user), AMB-28700.3 (limits)
- **What it does:** Sends a friend a link to a scene the user built, and never sends the user's own listening record with it.
- **Rules and edge cases:**
  - 1. A sent scene travels as a link the friend can open, on the rule in AMB-25400.
  - 2. The app never sends the user's own listening record with a scene, on the rule in AMB-28704.
  - 3. A user who sends a scene sees what the friend will see before sending, on the rule in AMB-28700.
  - 4. The app never sends a scene the user keeps private, on the rule in AMB-28704.
  - 5. A friend who opens the link hears the scene as the user built it, on the rule in AMB-28700.
  - 6. The app never counts a friend's listen in the user's own record, on the rule in AMB-28702.
  - 7. A user who stops sharing the scene sees the link close, on the rule in AMB-28701.
- **Data:** the scene and the link.
- **API and events:** none.
- **UI:** the scene; states: sent.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-25400.
- **Acceptance:**
  - [ ] Link opens the scene.
  - [ ] No record sent.
  - [ ] Preview before sending.
  - [ ] Private scenes not sent.
  - [ ] Friend hears it as built.
- **Test plan:** unit (send path), manual script (send a scene and open the link signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the scene's own data at commit 37105ab and no rule covers sending a scene to a friend.
- **Arabic and RTL:** The scene's own name reads in its own direction, and the link text in the user's.

### AMB-28701 A link the user stops sharing

- **Parent / sub-features:** child of AMB-28700, children AMB-28701.1 (the close), AMB-28701.2 (the user), AMB-28701.3 (limits)
- **What it does:** Closes a scene link the user stops sharing, and never leaves a friend listening on a link the user has taken back.
- **Rules and edge cases:**
  - 1. A link the user stops sharing closes at once, on the rule in AMB-28700.
  - 2. The app never leaves a friend playing a scene through a closed link, on the rule in AMB-28704.
  - 3. A friend who opens a closed link sees one plain line, on the rule in AMB-28701.
  - 4. The app never tells the friend who closed the link, on the rule in AMB-28701.
  - 5. A user who shares the scene again sees a new link, on the rule in AMB-28700.
  - 6. The app never reopens a closed link through a second share, on the rule in AMB-28704.
  - 7. A friend who already has the scene on their phone keeps their own copy, on the rule in AMB-28703.
- **Data:** the scene and the link.
- **API and events:** none.
- **UI:** the scene; states: sharing stopped.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-28700.
- **Acceptance:**
  - [ ] Link closes at once.
  - [ ] Nothing plays through it.
  - [ ] One plain line.
  - [ ] No name given.
  - [ ] New link on a new share.
- **Test plan:** unit (close path), manual script (share a scene, then stop sharing and open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a link the user stops sharing at commit 37105ab.
- **Arabic and RTL:** The plain line reads in the friend's own direction.

### AMB-28702 A friend who sends the scene on

- **Parent / sub-features:** child of AMB-28700, children AMB-28702.1 (the resend), AMB-28702.2 (the user), AMB-28702.3 (limits)
- **What it does:** Keeps a scene a user shared from being passed on to more people than the user allowed, and never lets a friend share what the user marked as one person.
- **Rules and edge cases:**
  - 1. A scene the user shares with one person cannot be sent on, on the rule in AMB-28700.
  - 2. The app never lets a friend share a scene the user marked as one person, on the rule in AMB-28704.
  - 3. A friend who tries sees one plain line about the share, on the rule in AMB-28702.
  - 4. The app never counts a passed on scene as the user's own share, on the rule in AMB-28702.
  - 5. A user who shares with anyone sees the link work for whoever holds it, on the rule in AMB-28700.
  - 6. The app never tells the user who their friend sent the scene to, on the rule in AMB-28704.
  - 7. A user who stops sharing a link shared with anyone sees it close for all of them, on the rule in AMB-28701.
- **Data:** the scene and the share.
- **API and events:** none.
- **UI:** the scene; states: shared with one person.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-28700.
- **Acceptance:**
  - [ ] One person share cannot be passed on.
  - [ ] Plain line shown.
  - [ ] Nothing counted as the user's share.
  - [ ] Anyone link works.
  - [ ] Close stops it for all.
- **Test plan:** unit (resend path), manual script (share with one person and try the link from a third account).
- **Sources:** our design.
- **Baseline:** no rule covers a friend who sends the scene on at commit 37105ab.
- **Arabic and RTL:** The plain line reads in the friend's own direction.

### AMB-28703 A scene the friend keeps after the link closes

- **Parent / sub-features:** child of AMB-28700, children AMB-28703.1 (the copy), AMB-28703.2 (the user), AMB-28703.3 (limits)
- **What it does:** Lets a friend keep a scene they saved before the link closed, and never lets the user take it back from their phone.
- **Rules and edge cases:**
  - 1. A friend who saved the scene keeps it after the link closes, on the rule in AMB-28700.
  - 2. The app never reaches into a friend's own phone to remove a saved scene, on the rule in AMB-28704.
  - 3. A friend who saved it sees it in their own list as a scene they have, on the rule in AMB-28703.
  - 4. The app never counts a friend's saved copy as the user's own scene, on the rule in AMB-28703.
  - 5. A user who changes the scene later does not change the friend's copy, on the rule in AMB-28700.
  - 6. The app never tells the user how many friends saved the scene, on the rule in AMB-28704.
  - 7. A friend who wants the newer scene opens a new link from the user, on the rule in AMB-28700.
- **Data:** the scene and the friend's own copy.
- **API and events:** none.
- **UI:** the scene; states: saved by a friend.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-28700.
- **Acceptance:**
  - [ ] Saved copy kept.
  - [ ] Nothing removed remotely.
  - [ ] Shown in the friend's list.
  - [ ] Not the user's scene.
  - [ ] No count of savers.
- **Test plan:** unit (copy path), manual script (save a shared scene, close the link, open the friend's list).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the friend keeps after the link closes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28704 What a shared scene never carries

- **Parent / sub-features:** child of AMB-28700, children AMB-28704.1 (the limits), AMB-28704.2 (the user), AMB-28704.3 (limits)
- **What it does:** Keeps a shared scene a set of layers and a name, and never a copy of the user's own record or their account.
- **Rules and edge cases:**
  - 1. A shared scene never carries the user's own listening record, on the rule in AMB-15603.
  - 2. A shared scene never carries the user's own account or name, on the rule in AMB-28704.
  - 3. A shared scene never carries the user's own notes about it, on the rule in AMB-27600.
  - 4. A shared scene never carries a scene the user marked as private, on the rule in AMB-28700.
  - 5. A shared scene never carries the user's own other scenes, on the rule in AMB-28704.
  - 6. A shared scene never carries the friend's own listening back to the user, on the rule in AMB-28702.
  - 7. A shared scene never carries the user's own settings for the app, on the rule in AMB-21000.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: any share.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-28700.
- **Acceptance:**
  - [ ] No record.
  - [ ] No account name.
  - [ ] No notes.
  - [ ] No other scenes.
  - [ ] No settings.
- **Test plan:** unit (no extra data in the link), manual script (open a shared link and inspect what it shows).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared scene never carries at commit 37105ab.
- **Arabic and RTL:** Direction independent.
