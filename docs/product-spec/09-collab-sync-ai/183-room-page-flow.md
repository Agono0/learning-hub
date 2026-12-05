# 09.183 The room page flow

**Status:** reachable - `apps/web/app/online/page.tsx` exists and the import graph reaches it; `apps/web/tests/online-socket-lifecycle.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/app/online/page.tsx lines 150 to 260 and apps/web/src/lib/online-socket.ts.

### COL-1860 Creating a room from the page

- **Parent / sub-features:** parent COL-1700, children COL-1860.1 to COL-1860.2
- **What it does:** States the create call.
- **Rules and edge cases:**
  1. The page posts the title and the work minutes to the rooms route.
  2. The reply holds the room, the socket address and, when the server gave one, a join assertion.
  3. On success the room shows at once and the socket opens.
  4. A failed create shows no special text in this code (the mutation error is not rendered by the lines read).
  5. The room starts with the values the server returned.
  6. The member who creates is the first to join.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the mutation is read.
  - [~] error display was not read.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] lines 150 to 260 of the page read; the render below was not.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1861 Joining a room by code

- **Parent / sub-features:** parent COL-1700, children COL-1861.1 to COL-1861.2
- **What it does:** States the join call.
- **Rules and edge cases:**
  1. The page asks the rooms route for the code and gets the room, the server address and an assertion when one is issued.
  2. The socket address is the server address with http turned to ws, plus /api/v1/rooms, the code and /ws.
  3. A reply with no room does nothing.
  4. The room shows from the reply before the socket is open.
  5. The code is not checked on the client before the call.
  6. A wrong code gives a failed request, handled by the mutation.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the address building is read.
  - [x] no room means no action.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] the join mutation read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1862 Two join frames on one open socket

- **Parent / sub-features:** parent COL-1700, children COL-1862.1 to COL-1862.2
- **What it does:** States a defect found by reading the page.
- **Rules and edge cases:**
  1. On every open the socket sends a join frame with no assertion.
  2. 300 ms after connect the page sends a second join frame with the assertion.
  3. The server lets a socket join once; the first accepted join stands.
  4. The first frame carries no assertion, so the server makes an anonymous id and the later frame is ignored.
  5. If the open takes longer than 300 ms the second frame is dropped, because the socket is not open yet.
  6. So the member joins as anonymous in both cases (by reading; not run). The proposal is to send the assertion in the open callback only.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] both sends are in connectRoomSocket.
  - [x] the server break on a second join is in study-room.ts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page lines 186 to 232 and study-room.ts read; the outcome is derived, not run.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1863 What the page puts in a join

- **Parent / sub-features:** parent COL-1700, children COL-1863.1 to COL-1863.2
- **What it does:** States the join body.
- **Rules and edge cases:**
  1. The id is the member id, or usr_ and the time when there is none.
  2. The alias is the member alias, or Learner.
  3. The status is studying, the streak is 1 and the cards reviewed are 0.
  4. The server replaces the id with its own and, for a verified join, the alias with the registered one.
  5. A reconnect sends the same body again, without an assertion.
  6. The streak is a fixed 1, not the member streak.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the body is read.
  - [x] the fixed values are in code.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page lines read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1864 Text shown for each refusal

- **Parent / sub-features:** parent COL-1700, children COL-1864.1 to COL-1864.2
- **What it does:** States the refusal copy.
- **Rules and edge cases:**
  1. register_required says the device is not registered with the online server and to register in Identity, then join again.
  2. audience_unconfigured and identity_unavailable say the server is not set up for verified joins yet.
  3. already_joined says the member is already in the room on another connection.
  4. room_full says the room is full.
  5. Any other code, including replayed and invalid_assertion, says the server could not verify the join and to try again.
  6. The busy code from the server falls to the same default text.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] joinRefusalMessage is read.
  - [x] the default covers the rest.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] joinRefusalMessage read in full.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1865 Chat, leave and copy on the page

- **Parent / sub-features:** parent COL-1700, children COL-1865.1 to COL-1865.2
- **What it does:** States the small room actions.
- **Rules and edge cases:**
  1. A chat send trims the text, ignores empty text and clears the box.
  2. The list keeps the latest 40 messages before adding the new one, so up to 41 show.
  3. Leave closes the socket, clears the room and the messages.
  4. Leaving the page closes the socket.
  5. Copy code writes the code to the clipboard and shows copied for 2 seconds.
  6. The 500 character limit is enforced by the server, not the page.
- **Data:** none.
- **API and events:** room socket.
- **UI:** online page.
- **Repo placement:** `apps/web/app/online/page.tsx`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] each action is read.
  - [x] no client length check is in the lines read.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] page lines 232 to 260 read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.
