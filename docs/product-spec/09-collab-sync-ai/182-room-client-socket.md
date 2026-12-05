# 09.182 The room client socket

**Status:** reachable - `apps/web/src/lib/online-socket.ts` exists and the import graph reaches it; `apps/web/tests/online-socket-lifecycle.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading apps/web/src/lib/online-socket.ts in full and the test titles in apps/web/tests/online-socket-lifecycle.test.ts.

### COL-1850 Socket states the client reports

- **Parent / sub-features:** parent COL-1700, children COL-1850.1 to COL-1850.2
- **What it does:** States the four connection states.
- **Rules and edge cases:**
  1. The states are disconnected, connecting, connected and error.
  2. Connect sets connecting; a successful open sets connected and clears the retry count.
  3. A close sets disconnected; a socket error sets error and the close that follows sets disconnected.
  4. A failed socket start sets error and plans a retry.
  5. The page in the repo does not pass a status callback, so no chip shows these states today.
  6. A status chip is proposed.
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] each state is set in the code read.
  - [x] the page passes no status callback.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] online-socket.ts read in full; the page call sites read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1851 Reconnect backoff

- **Parent / sub-features:** parent COL-1700, children COL-1851.1 to COL-1851.2
- **What it does:** States how a dropped socket comes back.
- **Rules and edge cases:**
  1. A drop that the member did not cause plans a reconnect.
  2. The delay is 1000 ms times 2 to the attempt number, capped at 15000: 2, 4, 8, 15 and 15 seconds.
  3. At most 5 reconnects are tried; after that nothing more happens.
  4. A successful open resets the count to zero.
  5. After the last failure the state stays disconnected with no message to the member.
  6. The 05-rooms entry lists 1, 2, 4, 8, 16, 30 seconds; that is a proposal, not this code.
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the delay and cap are read.
  - [x] no message after the fifth failure.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] scheduleReconnect read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1852 Heartbeat from the client

- **Parent / sub-features:** parent COL-1700, children COL-1852.1 to COL-1852.2
- **What it does:** States the ping.
- **Rules and edge cases:**
  1. While connected the client sends a ping frame every 25 seconds.
  2. The server answers with a pong frame.
  3. The client has no case for pong and ignores it.
  4. The timer stops on close, on leave and on a refusal.
  5. A ping sent while the socket is not open is dropped.
  6. No timeout is set for a missing pong, so a silent drop is found only by the browser closing the socket.
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the interval is 25000 ms.
  - [x] pong is not handled.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] startHeartbeat and onmessage read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1853 Frames the client understands

- **Parent / sub-features:** parent COL-1700, children COL-1853.1 to COL-1853.2
- **What it does:** States what the client does with each frame.
- **Rules and edge cases:**
  1. A state frame with a room or a raid passes that object to the state callback.
  2. A chat frame with a message passes it on only when a chat callback was given.
  3. An error frame with a text code ends reconnecting and calls the refusal callback.
  4. A frame that is not JSON is ignored.
  5. A frame of any other type is ignored.
  6. The client does not check the shape of the state or the message.
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] each case is in onmessage.
  - [x] no shape check exists.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] onmessage read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1854 A refusal is final

- **Parent / sub-features:** parent COL-1700, children COL-1854.1 to COL-1854.2
- **What it does:** States what a refused join does.
- **Rules and edge cases:**
  1. The error frame marks the socket as closed by choice before the server closes it.
  2. The server closes with code 1008, and the close handler then plans no reconnect.
  3. The page shows the text for the code and leaves the room view.
  4. The same join is never retried by itself.
  5. The member must start the join again.
  6. A replayed or expired assertion is refused this way.
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] closedExplicitly is set on the error frame.
  - [x] the page clears the room on refusal.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] onmessage and the page callback read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.

### COL-1855 Sending and closing

- **Parent / sub-features:** parent COL-1700, children COL-1855.1 to COL-1855.2
- **What it does:** States how sends and closes behave.
- **Rules and edge cases:**
  1. A send is dropped unless the socket is open; nothing is queued.
  2. A message typed while connecting is lost.
  3. Close stops reconnects and timers and detaches the handlers but does not set the state.
  4. Disconnect does the same and sets disconnected.
  5. Handlers are detached first, so a late event from an old socket calls nothing.
  6. A late open on a closed socket does not send a join (a test checks this).
- **Data:** none.
- **API and events:** room socket.
- **UI:** room screen.
- **Repo placement:** `apps/web/src/lib/online-socket.ts`
- **Dependencies:** COL-1700
- **Acceptance:**
  - [x] the send guard and both close paths are read.
  - [x] the lifecycle test names match.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] online-socket.ts and the lifecycle test titles read.
- **Arabic and RTL:** Text is English; ids and codes stay Latin and are shown left to right inside right to left lines.
