# 11.118 A whiteboard shared by a group

A whiteboard holds drawings and notes by many hands. These entries say who can add, move, and see.

### PRM-1194 Roles on a board

- **Parent / sub-features:** children PRM-1195, PRM-1196, PRM-1197, PRM-1201
- **What it does:** A board has viewer, drawer, and owner roles, and a drawer can add and move their own marks but not delete others.
- **Rules and edge cases:**
  - 1. A viewer reads the board and cannot change it.
  - 2. A drawer adds marks and edits marks they made.
  - 3. A drawer can move a mark made by someone else only if the owner allows it.
  - 4. A test asserts that a drawer cannot delete another person's mark by default.
  - 5. An owner can delete any mark.
  - 6. A mark records its author.
  - 7. The limits say that a drawer can cover another person's mark.
- **Data:** an author per mark.
- **API and events:** mark added event.
- **UI:** The tool bar.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1195, PRM-1196, PRM-1197, PRM-1201
- **Acceptance:**
  - [ ] Three roles exist.
  - [ ] Drawers edit their own marks.
  - [ ] Moving others needs the setting.
  - [ ] The delete test exists.
  - [ ] Owners can delete any mark.
  - [ ] Authors are recorded.
  - [ ] The cover limit is stated.
- **Test plan:** a role test, a delete test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no canvas module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1195 Private regions

- **Parent / sub-features:** parent PRM-1194
- **What it does:** A region of the board can be limited to some people, and marks inside are hidden from others.
- **Rules and edge cases:**
  - 1. A region has its own audience.
  - 2. A mark inside a private region is not sent to a person outside it.
  - 3. A test asserts that a mark payload for an outsider has no private region marks.
  - 4. A line that crosses the edge is cut at the edge for outsiders.
  - 5. Moving a mark into a private region narrows its audience.
  - 6. Moving it out widens it and asks for confirmation.
  - 7. The limits say that an outsider may see an empty area and guess.
- **Data:** a region audience.
- **API and events:** region audience changed event.
- **UI:** The region frame.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194, PRM-1030
- **Acceptance:**
  - [ ] Regions have audiences.
  - [ ] Outsiders get no marks.
  - [ ] The payload test exists.
  - [ ] Crossing lines are cut.
  - [ ] Moving in narrows.
  - [ ] Moving out asks.
  - [ ] The guess limit is stated.
- **Test plan:** a payload test, a cut test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1196 Sticky notes with a name

- **Parent / sub-features:** parent PRM-1194
- **What it does:** A note can be anonymous to the group while the owner still sees the author.
- **Rules and edge cases:**
  - 1. The setting is per board and off by default.
  - 2. Anonymous notes show no author to viewers and drawers.
  - 3. A test asserts that the author is absent from the payload for non owners.
  - 4. The owner sees the author on request and the request is logged.
  - 5. A person is told when posting that the owner can see the author.
  - 6. The limits say that handwriting or phrasing can identify a person.
- **Data:** an author hidden flag.
- **API and events:** author revealed event.
- **UI:** The note composer.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194, PRM-1130
- **Acceptance:**
  - [ ] The setting is off by default.
  - [ ] Authors are hidden.
  - [ ] The payload test exists.
  - [ ] Reveals are logged.
  - [ ] Posters are told.
  - [ ] The style limit is stated.
- **Test plan:** a payload test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1197 Locking part of a board

- **Parent / sub-features:** parent PRM-1194
- **What it does:** An owner can lock marks so they can be read and not moved.
- **Rules and edge cases:**
  - 1. A locked mark cannot be moved or deleted by a drawer.
  - 2. A lock can be removed by the owner and by the person who set it.
  - 3. A test asserts that a drawer cannot move a locked mark.
  - 4. A locked region locks every mark in it.
  - 5. A lock shows a small icon.
  - 6. The limits say that a lock does not stop copying.
- **Data:** a lock flag.
- **API and events:** mark locked event.
- **UI:** The lock icon.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194
- **Acceptance:**
  - [ ] Locked marks do not move.
  - [ ] Two roles can unlock.
  - [ ] The test exists.
  - [ ] Regions lock their marks.
  - [ ] An icon shows.
  - [ ] The copy limit is stated.
- **Test plan:** a lock test, a region test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1198 Exporting a board

- **Parent / sub-features:** parent PRM-1194
- **What it does:** An export shows only what the exporter can see and marks the omitted regions.
- **Rules and edge cases:**
  - 1. A region the exporter cannot see is not drawn.
  - 2. The export lists a count of omitted regions.
  - 3. A test asserts that omitted regions leave no blank hint of their content.
  - 4. An export is a print for permission purposes (PRM-1122 covers print).
  - 5. An export of a board with anonymous notes has no authors.
  - 6. The limits say that an export is a copy.
- **Data:** none.
- **API and events:** board exported event.
- **UI:** The export dialog.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194, PRM-1122
- **Acceptance:**
  - [ ] Hidden regions are omitted.
  - [ ] A count is stated.
  - [ ] The test exists.
  - [ ] Export follows print.
  - [ ] Anonymous notes hold no authors.
  - [ ] The copy limit is stated.
- **Test plan:** an export test, an author test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1199 Following a person on the board

- **Parent / sub-features:** parent PRM-1194
- **What it does:** A follow mode shows another person's view only if they allow it.
- **Rules and edge cases:**
  - 1. A person can allow or refuse followers.
  - 2. A follower sees the same regions the follower may see and not more.
  - 3. A test asserts that follow does not reveal a private region.
  - 4. A follow shows a banner to the followed person.
  - 5. A guest cannot follow.
  - 6. The limits say that a followed person can leave the view.
- **Data:** a follow setting.
- **API and events:** follow started event.
- **UI:** The follow banner.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194, PRM-800
- **Acceptance:**
  - [ ] Following is allowed or refused.
  - [ ] Followers see their own regions.
  - [ ] The test exists.
  - [ ] A banner shows.
  - [ ] Guests cannot follow.
  - [ ] The leave limit is stated.
- **Test plan:** a follow test, a banner test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1200 A board under a time limit

- **Parent / sub-features:** parent PRM-1194
- **What it does:** A board can be open for editing for a set time and then become read only.
- **Rules and edge cases:**
  - 1. The end time is set by the owner.
  - 2. At the end every drawer becomes a viewer.
  - 3. A test asserts that edits after the end are refused.
  - 4. The owner can extend the time.
  - 5. The change of role is shown in the board header.
  - 6. The limits say that a late edit in transit can be lost.
- **Data:** an end time.
- **API and events:** board closed event.
- **UI:** The header.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194
- **Acceptance:**
  - [ ] The end is set.
  - [ ] Drawers become viewers.
  - [ ] The test exists.
  - [ ] Extension is allowed.
  - [ ] The header shows it.
  - [ ] The transit limit is stated.
- **Test plan:** a time test, a role test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1201 What this cannot promise

- **Parent / sub-features:** parent PRM-1194
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A board cannot stop a drawer from covering a mark.
  - 2. A board cannot hide a gap from an outsider.
  - 3. A board cannot stop a photo of the screen.
  - 4. A board cannot make a style anonymous.
  - 5. A board cannot stop copying.
  - 6. A board cannot recall an edit lost in transit.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/canvas.ts` (new).
- **Dependencies:** PRM-1194
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
