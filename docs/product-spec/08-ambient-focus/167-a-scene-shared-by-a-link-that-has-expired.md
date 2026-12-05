# 08.167 Ambient focus: a scene shared by a link that has expired

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scene sharing and study rooms are AMB-7000 and the scene list's order is AMB-13300. Shared scenes are read through `packages/core/src/focus-soundscape.ts`.

### AMB-16700 A scene shared by a link that has expired

- **Parent / sub-features:** child of AMB-7000, children AMB-16700.1 (the link), AMB-16700.2 (the scene), AMB-16700.3 (limits)
- **What it does:** Tells a person plainly when a shared scene's link no longer works.
- **Rules and edge cases:**
  - 1. A link that has expired shows one line that the scene is no longer shared and the app never shows a page not found, on the rule in AMB-7000.
  - 2. The app never adds the scene to the person's list for an expired link.
  - 3. The app never shows the scene's name, its sound or its description for an expired link.
  - 4. The app never asks the person to try again.
  - 5. The app keeps the person's own scenes and list as they were.
  - 6. The app never shows a line about who shared the scene.
  - 7. The app never counts an expired link as a visit.
- **Data:** share links with their own expiry.
- **API and events:** GET `/api/focus/shares/:token` refuses an expired link.
- **UI:** the shared scene page; states: live link, expired link.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, share handler (path unknown at 37105ab).
- **Dependencies:** AMB-7000, AMB-13300.
- **Acceptance:**
  - [ ] One line shown.
  - [ ] Nothing added to the list.
  - [ ] No scene facts shown.
  - [ ] Own scenes unchanged.
  - [ ] Not counted as a visit.
- **Test plan:** unit (expired link), manual script (open an expired share link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a share link's expiry.
- **Arabic and RTL:** The line is translated.

### AMB-16701 A link that expires while the person is using the scene

- **Parent / sub-features:** child of AMB-16700, children AMB-16701.1 (the use), AMB-16701.2 (the end), AMB-16701.3 (limits)
- **What it does:** Keeps a session going when the link that brought the scene expires mid-way.
- **Rules and edge cases:**
  - 1. A link that expires during a session leaves the session running and the app never stops it.
  - 2. The app keeps the scene for the rest of the session and the app never removes it from the device mid-session.
  - 3. The app never asks the person for a new link.
  - 4. The app never shows a line about the link during a session.
  - 5. The app keeps the session's record and its habit mark, on the rule in AMB-13200.
  - 6. The app removes the scene at the next start if the link has expired and says so in one line, on the rule in AMB-16700.
  - 7. The app never counts the removal as a lost session.
- **Data:** the shared scene kept while a session runs.
- **API and events:** none.
- **UI:** the session screen; states: link live, link expired.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16700, AMB-13200, AMB-5900.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Scene kept for it.
  - [ ] No new link asked.
  - [ ] Record kept.
  - [ ] Removal at next start.
- **Test plan:** unit (expiry during a session), manual script (let a share link expire during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an expiry during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16702 A link shared with more people than it allows

- **Parent / sub-features:** child of AMB-16700, children AMB-16702.1 (the limit), AMB-16702.2 (the person), AMB-16702.3 (limits)
- **What it does:** Keeps a share link from opening for more people than its owner allowed.
- **Rules and edge cases:**
  - 1. A link used by more people than its owner allowed stops opening and the app says in one line that it is no longer shared.
  - 2. The app keeps the scene for the people who already added it and the app never removes it from them, on the rule in AMB-7000.
  - 3. The app never tells the person how many others used the link.
  - 4. The app never shows the owner who used the link.
  - 5. The app never asks the person to ask the owner for access.
  - 6. The app never counts a refused open.
  - 7. The app keeps the scene's own name and sound for the people who have it.
- **Data:** share links with a use count.
- **API and events:** the share read refuses a link over its count.
- **UI:** the shared scene page; states: within the limit, over it.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16700, AMB-7000.
- **Acceptance:**
  - [ ] Link stops opening.
  - [ ] One line shown.
  - [ ] Existing people keep it.
  - [ ] Nothing counted.
  - [ ] Owner not shown the users.
- **Test plan:** unit (use count), manual script (open a link more times than allowed).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a share link's use count at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16703 A scene from a link whose owner deleted it

- **Parent / sub-features:** child of AMB-16700, children AMB-16703.1 (the delete), AMB-16703.2 (the link), AMB-16703.3 (limits)
- **What it does:** Keeps a link to a deleted scene from opening as a broken page.
- **Rules and edge cases:**
  - 1. A link to a scene its owner deleted shows one line that the scene is gone and the app never shows an error.
  - 2. The app never shows the scene's name or its sound for a deleted scene.
  - 3. The app keeps the scene for people who added it before the delete and the app never removes it from them.
  - 4. The app never renames the scene or shows a copy.
  - 5. The app never asks the person to find another scene.
  - 6. The app never counts a deleted scene's link as a visit.
  - 7. The app never shows a line about the owner.
- **Data:** shares pointing at a removed scene.
- **API and events:** the share read refuses a deleted scene.
- **UI:** the shared scene page; states: scene live, scene gone.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16700, AMB-16000.
- **Acceptance:**
  - [ ] One line shown.
  - [ ] No scene facts shown.
  - [ ] Existing people keep it.
  - [ ] No copy shown.
  - [ ] Not counted as a visit.
- **Test plan:** unit (deleted scene), manual script (delete a shared scene and open its link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link to a deleted scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16704 What an expired link never does

- **Parent / sub-features:** child of AMB-16700, children AMB-16704.1 (no data), AMB-16704.2 (no report), AMB-16704.3 (limits)
- **What it does:** Keeps an expired link from showing scene data, reporting the visitor or working again on its own.
- **Rules and edge cases:**
  - 1. An expired link never shows the scene's sound, its screenshots or its description, on the rule in AMB-16700.
  - 2. The app never extends a link's expiry on its own.
  - 3. The app never reports an expired link's visitors and never counts them.
  - 4. The app never tells the owner that someone tried an expired link.
  - 5. The app never keeps a copy of the scene on the visitor's device from an expired link.
  - 6. The app never shows a line asking the visitor to share the scene on.
  - 7. The help states in one sentence that a shared scene's link has a time limit.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16700, AMB-7000.
- **Acceptance:**
  - [ ] No scene data.
  - [ ] Not extended.
  - [ ] Nothing reported.
  - [ ] No copy kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an expired link and check the device's files).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an expired link may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
