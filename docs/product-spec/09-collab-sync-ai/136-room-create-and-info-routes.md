# 09.136 Room create and info routes

Repo facts checked at commit 37105ab by reading apps/worker/src/index.ts (rooms/create, rooms/:code/ws and info, error handling). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### COL-1390 Creating a study room

- **Parent / sub-features:** parent COL-010, children COL-1390.1 to COL-1390.2
- **What it does:** Pins what the room create route does.
- **Rules and edge cases:**
  1. The route is POST /api/v1/rooms/create.
  2. The body is read as JSON; an unreadable body is treated as empty.
  3. The worker makes a room code with makeRoomCode and uses it as the room's name.
  4. The reply holds ok true, the code and the room's own init data.
  5. If the worker has no room binding, the reply is 503 with the text Study rooms are not enabled on this worker.
  6. A test asserts the 503 when the binding is missing.
- **Data:** Room state is created in the room object.
- **API and events:** POST /api/v1/rooms/create.
- **UI:** a create room button that shows the code.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Code returned.
  - [ ] 503 when off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts handles this route as described; the create call is not signed in the code read.
- **Arabic and RTL:** The code is Latin letters and digits.

### COL-1391 Room title default and cleaning

- **Parent / sub-features:** parent COL-1390, children COL-1391.1 to COL-1391.2
- **What it does:** Pins the title rule at creation.
- **Rules and edge cases:**
  1. The title is trimmed.
  2. An empty or missing title becomes Focus Session.
  3. The title passes through filterContentSafety before it is sent to the room.
  4. The route sets no length limit on the title (the room's own limit was not read).
  5. A title of only spaces becomes Focus Session.
  6. A test asserts the default for a space only title.
- **Data:** title in the room state.
- **API and events:** title in the body.
- **UI:** a title field with a default.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Default used.
  - [ ] Filtered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] index.ts trims, defaults and filters; the length limit is not in this route.
- **Arabic and RTL:** The title may be Arabic; the default is English text.

### COL-1392 Pomodoro values at creation

- **Parent / sub-features:** parent COL-1390, children COL-1392.1 to COL-1392.2
- **What it does:** Pins the timer defaults at creation.
- **Rules and edge cases:**
  1. pomodoroWorkMinutes defaults to 25.
  2. pomodoroBreakMinutes defaults to 5.
  3. The route passes given numbers on without a check (the room's own check was not read).
  4. A zero or negative value may reach the room (proposal: reject it here).
  5. The topic is passed on as given.
  6. A test asserts the defaults 25 and 5.
- **Data:** timer settings in the room state.
- **API and events:** body fields.
- **UI:** two number fields.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Defaults 25 and 5.
  - [ ] Check proposed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] index.ts applies the defaults; no check in the route.
- **Arabic and RTL:** Numbers follow the locale.

### COL-1393 Room code shape in routes

- **Parent / sub-features:** parent COL-1390, children COL-1393.1 to COL-1393.2
- **What it does:** Pins which codes the other room routes accept.
- **Rules and edge cases:**
  1. The ws and info routes accept only six upper case letters or digits.
  2. A lower case or longer code does not match and falls to 404.
  3. The code selects the room by name.
  4. Two requests with the same code reach the same room.
  5. A mistyped code reaches an empty room, not an error (proposal: check the room exists).
  6. A test asserts that a lower case code returns 404.
- **Data:** none.
- **API and events:** GET /api/v1/rooms/:code/info and /ws.
- **UI:** a code entry that upper cases input.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] Six characters.
  - [ ] Lower case 404.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts uses the pattern [A-Z0-9]{6} for both routes.
- **Arabic and RTL:** The code is not translated.

### COL-1394 Room info route

- **Parent / sub-features:** parent COL-1390, children COL-1394.1 to COL-1394.2
- **What it does:** States what the info route returns.
- **Rules and edge cases:**
  1. The route asks the room for its info and returns the room's JSON as it is.
  2. It needs no body.
  3. If the binding is missing, the reply is 503.
  4. The info content is decided by the room object.
  5. The route does not need a join, so a code holder can read it (proposal: limit the fields).
  6. A test asserts the 503 when off.
- **Data:** none.
- **API and events:** GET /api/v1/rooms/:code/info.
- **UI:** a room preview before joining.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1393
- **Acceptance:**
  - [ ] Returns room JSON.
  - [ ] 503 when off.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts forwards to the room's info; fields not read.
- **Arabic and RTL:** Preview text follows the room's language.

### COL-1395 Errors on worker routes

- **Parent / sub-features:** parent COL-1390, children COL-1395.1 to COL-1395.2
- **What it does:** States the common error replies.
- **Rules and edge cases:**
  1. A bad JSON body that throws gives 400 with Invalid JSON body.
  2. Any other thrown error gives 500 with Internal error and no detail.
  3. Only the error class is logged.
  4. An unknown path gives 404 with Not found.
  5. OPTIONS requests give 204 with the cors headers.
  6. A test asserts that no driver text reaches the reply.
- **Data:** none.
- **API and events:** error replies.
- **UI:** a generic try again message.
- **Repo placement:** `apps/worker/src/index.ts`
- **Dependencies:** COL-1390
- **Acceptance:**
  - [ ] No leaks.
  - [ ] 404 for unknown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] index.ts has these branches.
- **Arabic and RTL:** Error text is translated by the client.
