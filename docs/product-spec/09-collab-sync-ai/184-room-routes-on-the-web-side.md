# 09.184 Room routes on the web side

**Status:** reachable - `apps/web/src/server/handlers/online/rooms/route.ts` exists and the import graph reaches it; `apps/web/tests/online-signing.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/src/server/handlers/online/rooms/route.ts and apps/web/src/server/online-signing.ts. The worker routes are in COL-1390 to COL-1395.

### COL-1870 Create body on the web route

- **Parent / sub-features:** parent COL-1390, children COL-1870.1 to COL-1870.2
- **What it does:** States what the web route accepts for a new room.
- **Rules and edge cases:**
  1. The title is required, 1 to 80 characters.
  2. The topic is optional, up to 80 characters.
  3. Work and break minutes are whole numbers above zero; they default to 25 and 5.
  4. There is no upper limit on minutes at this route.
  5. A body that fails the check is refused by the shared route wrapper (the status text was not read).
  6. The page sends only the title and the work minutes, so the topic and the break minutes are always defaults from this screen.
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the schema is read.', '[x] the page mutation sends two fields.']
- **Arabic and RTL:** [x] route.ts read in full; the wrapper status was not read.

### COL-1871 A created room from the worker server

- **Parent / sub-features:** parent COL-1390, children COL-1871.1 to COL-1871.2
- **What it does:** States the success path of create.
- **Rules and edge cases:**
  1. The route posts the body to the default online server with a 5 second limit.
  2. The reply must hold a code of 4 to 32 letters, digits, dash or underscore, and a room object.
  3. A code with a slash, a question mark or dots fails the check, because it goes into the socket address.
  4. On success the reply holds the code, the room, the socket address, the member alias and a join assertion.
  5. The socket address is the server address with http turned to ws, plus the room path.
  6. The alias comes from the device identity, not from the body.
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] remoteRoomSchema is read.', '[x] the 5000 ms limit is read.']
- **Arabic and RTL:** [x] route.ts read in full.

### COL-1872 A room made locally when the server fails

- **Parent / sub-features:** parent COL-1390, children COL-1872.1 to COL-1872.2
- **What it does:** States the create fallback.
- **Rules and edge cases:**
  1. A timeout, a non success reply or a reply that fails the check gives a local room.
  2. The code is 6 characters from an alphabet of 31 that leaves out 0, 1, I, L and O.
  3. The local room holds the member as the only participant with the join time.
  4. The reply still says ok and gives a socket address on the same server.
  5. No join assertion is given, so a join from it is anonymous.
  6. The member is not told the server was not reached.
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the catch and the fallback are read.', '[x] the alphabet is read in core.']
- **Arabic and RTL:** [x] route.ts and makeRoomCode read.

### COL-1873 Looking up a room by code

- **Parent / sub-features:** parent COL-1390, children COL-1873.1 to COL-1873.2
- **What it does:** States the info path.
- **Rules and edge cases:**
  1. The code is turned to upper case.
  2. With no code the reply is ok with the server address only.
  3. With a code the route asks the server for the room info with a 4 second limit.
  4. A good reply is passed on with the server address and a join assertion for that room code.
  5. The code used in the assertion is the one in the reply, or the typed code when the reply has none.
  6. The assertion is null when the device has no key or is not in device key mode.
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the GET handler is read.', '[x] the assertion rule is read in online-signing.ts.']
- **Arabic and RTL:** [x] route.ts and online-signing.ts read.

### COL-1874 A code that does not exist

- **Parent / sub-features:** parent COL-1390, children COL-1874.1 to COL-1874.2
- **What it does:** States the lookup fallback.
- **Rules and edge cases:**
  1. A timeout, an error, or a 404 for an unknown code gives a default room.
  2. The default room is titled Study Room, 25 minutes work, 5 break, no participants.
  3. The reply says ok and has no assertion.
  4. A mistyped code therefore looks like an empty room that exists.
  5. The page then opens a socket to that code on the server.
  6. A not found message is proposed for a 404.
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the fallback block is read.', '[x] a non ok reply is not told apart from an offline server.']
- **Arabic and RTL:** [x] route.ts read in full.

### COL-1875 Assertion lifetime and use

- **Parent / sub-features:** parent COL-1390, children COL-1875.1 to COL-1875.2
- **What it does:** States the assertion the route hands out.
- **Rules and edge cases:**
  1. The assertion holds the device public key, an expiry, a random single use id and a signature.
  2. It is valid for 2 minutes; the worker accepts up to 5 minutes.
  3. It is bound to the server host and the room code.
  4. The private key stays on the server; the browser only forwards the finished assertion.
  5. Each lookup or create makes a fresh one.
  6. A member who waits over 2 minutes before the join frame is refused as invalid (derived from the expiry; the page sends it within seconds).
- **Data:** none.
- **API and events:** /api/online/rooms.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/server/handlers/online/rooms/route.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Rules match the route read.
  - [ ] Each rule is one case.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] ['[x] the TTL and fields are read.', '[x] the key stays server side.']
- **Arabic and RTL:** [x] online-signing.ts read.
