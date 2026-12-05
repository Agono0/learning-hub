# 08.414 Ambient focus: the bridge route, a heartbeat anyone can send, a badge that never expires and a rotation with no button

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `apps/web/tests/routes-smoke.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The route is `apps/web/src/server/handlers/focus/bridge/route.ts`, the repo is `packages/db/src/repos/focus-lock.ts` (`getOrCreateFocusBridge`, `rotateFocusBridgeToken`, `recordFocusBridgeHeartbeat`), the page card is in `apps/web/app/focus/page.tsx` (the query at line 358, the copy at line 630 and the card at line 1181), and the origin guard is `apps/web/src/lib/host-guard.ts`. The signed proof and the rotation effect are `393` (AMB-39302), the extension sync order is `399`, and the native bridge is `405`. This entry covers the web route and its card only. All claims are a reading of the code and nothing was run.

### AMB-41400 A bridge route that hands the secret to any local caller

- **Parent / sub-features:** child of AMB-39302, children AMB-41400.1 (the read), AMB-41400.2 (the guard), AMB-41400.3 (the field)
- **What it does:** Records who can read the pairing token through the web route.
- **Rules and edge cases:**
  - 1. `GET /api/focus/bridge` returns the pairing token, the last heartbeat time, the extension id and the loopback port, and it creates the row on first use (`getOrCreateFocusBridge` inserts a token). A read changes state.
  - 2. The origin guard lists `/api/focus/bridge` as a secret route, so a cross-site page, even one with an allowed origin or an extension id, gets a 403. A request with no origin header (a script, a local program) or with the app's own origin is allowed. The guard file says so itself: it is a browser side defence and authenticates no client.
  - 3. So any program that can reach the port can read the token and then use the loopback bridge or ask for a rotation. The record is honest, and the token protects against a web page, not against a local process.
  - 4. The page shows the token in a password type input, with a copy button, so it is masked on screen but sits in the field value and on the clipboard. The entry 393 rule 4 says the app never shows the token on a screen. That is not what the card does, so one of the two changes (proposal: the card stays, because the person must paste the token into the extension, and 393 says so).
  - 5. The copy button writes to the clipboard and never clears it. The token stays there until another copy replaces it.
  - 6. The proposal: the first read does not insert (use `getFocusBridgeToken`), a "show pairing token" action creates the row, and the clipboard is cleared after 30 seconds where the platform allows.
  - 7. A test reads the route with an empty database and expects no row.
- **Data:** the bridge row.
- **API and events:** `GET /api/focus/bridge`.
- **UI:** the pairing card.
- **Repo placement:** `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Dependencies:** AMB-39302.
- **Acceptance:**
  - [ ] A read does not insert a row.
  - [ ] The card creates the token on demand.
  - [ ] 393 and the card agree on the screen rule.
  - [ ] The clipboard is cleared after a delay.
  - [ ] A test covers the empty database.
- **Test plan:** route test (empty database, then GET), unit (the guard verdict for no origin), manual script (copy, wait, paste elsewhere).
- **Sources:** `apps/web/src/server/handlers/focus/bridge/route.ts`, `apps/web/src/lib/host-guard.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the insert on read, the secret route entry, the no-origin allowance, the password input and the plain copy as read; `[ ]` the lazy row and the clipboard clear.
- **Arabic and RTL:** The card text is translated. The token field stays left to right.

### AMB-41401 A heartbeat that proves nothing

- **Parent / sub-features:** child of AMB-41400, children AMB-41401.1 (the post), AMB-41401.2 (the id), AMB-41401.3 (the check)
- **What it does:** Sets what a heartbeat on the web route means.
- **Rules and edge cases:**
  - 1. `POST /api/focus/bridge` with `action: heartbeat` writes the time and, when given, an extension id. It needs no token, and the schema accepts any string for the id, with no length limit.
  - 2. The real extension sends its heartbeat to the loopback server and not to this route (399 rule 5). No file in the web app or the extension calls the web heartbeat; only the route smoke test and the guard test do (a search of the app and extension sources, not run). So the route is a second, unused door.
  - 3. Any local program can post a heartbeat and make the card read "Extension Connected" with no extension installed, which hides the "needs pairing" state from the person.
  - 4. A heartbeat from a cross-site page is refused by the guard only when the browser sends an origin, so the guard's protection is the same as in 41400.
  - 5. The proposal: the web heartbeat needs the pairing token in the body and a maximum id length of 64 characters, or the route is removed if the loopback server is the only sender.
  - 6. The extension id is stored for the later "which extension" display, so it is trimmed and limited to the characters of a browser extension id.
  - 7. A test posts a heartbeat without a token and expects 401.
- **Data:** the last heartbeat time and the extension id.
- **API and events:** `POST /api/focus/bridge`.
- **UI:** none.
- **Repo placement:** `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Dependencies:** AMB-41400.
- **Acceptance:**
  - [ ] A heartbeat needs the token, or the route is removed.
  - [ ] The id is length limited.
  - [ ] A forged heartbeat no longer shows connected.
  - [ ] The loopback path is unchanged.
  - [ ] A test covers the missing token.
- **Test plan:** route test (no token, wrong token, right token, long id), manual script (post a heartbeat by hand and read the card).
- **Sources:** `apps/web/src/server/handlers/focus/bridge/route.ts`, `apps/web/tests/routes-smoke.test.ts`.
- **Baseline:** `[x]` the unauthenticated write, the free string id and the two test only callers as read; `[ ]` a token check.
- **Arabic and RTL:** None.

### AMB-41402 A connected badge that never goes out

- **Parent / sub-features:** child of AMB-41400, children AMB-41402.1 (the time), AMB-41402.2 (the rotation), AMB-41402.3 (the poll)
- **What it does:** Sets when the card says the extension is connected.
- **Rules and edge cases:**
  - 1. The badge shows "Extension Connected" when `lastHeartbeatAt` has any value. It never compares the value with the clock, so an extension that was removed last month still reads as connected with a pulsing dot.
  - 2. The rotation clears the extension id but not `lastHeartbeatAt`, so after a rotation the old heartbeat time stays and the badge still says connected while the extension holds a dead token.
  - 3. The query has no refetch interval and no refocus rule beyond the library default, so a heartbeat that arrives while the page is open does not change the badge until a reload (a reading, not run).
  - 4. The card shows no time and no extension id, though both are in the response.
  - 5. The proposal: connected means a heartbeat in the last 3 minutes (the extension syncs on a timer, see 399), older means "Last seen 4 days ago", a rotation clears the time, and the query refetches every 30 seconds while the card is open.
  - 6. The badge text is also a status for a reader, not only a colour and a pulse.
  - 7. A test uses an old heartbeat and expects the "last seen" state.
- **Data:** none.
- **API and events:** `GET /api/focus/bridge`.
- **UI:** the status badge.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-41401.
- **Acceptance:**
  - [ ] An old heartbeat shows last seen.
  - [ ] A rotation clears the time.
  - [ ] The card polls while open.
  - [ ] The id and time show.
  - [ ] A test covers the old time.
- **Test plan:** component test (a mocked old time and a fresh time), repo test (rotate clears the time), manual script (rotate and read the card).
- **Sources:** `apps/web/app/focus/page.tsx`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the truthy only test, the rotation that keeps the time and the missing interval as read; `[ ]` the age rule. The three minute window is a proposal.
- **Arabic and RTL:** The relative time uses the locale format.

### AMB-41403 A rotation that has no button

- **Parent / sub-features:** child of AMB-39302, children AMB-41403.1 (the caller), AMB-41403.2 (the confirm), AMB-41403.3 (the lock)
- **What it does:** Records that the rotate action exists on the route and nowhere in the page.
- **Rules and edge cases:**
  - 1. `POST /api/focus/bridge` with `action: rotate` writes a new token. The page code has no rotate button and no call to it (a search of the web app, not run). A person who pasted the token into the wrong place, or who lost a device, has no way to rotate it in the app.
  - 2. The route allows a rotation at any time, including during a Max Focus lock (393 rule 2). A rotation in a lock stops the native bridge from accepting the page's release token, because the page sends the token it read, so the next release call may fail with the old one until the card is read again (a reading).
  - 3. The rotate response does not include the extension id and clears it in the row, so the page and the row differ until the next heartbeat.
  - 4. The proposal: a "Rotate token" button on the card with a confirm step that names the effect ("the extension must be paired again"), disabled while a Max Focus lock is active.
  - 5. After a rotation the page refetches the bridge query and the native bridge call gets the new token on the next apply.
  - 6. The route refuses a rotation during an active lock with a 409, which the card shows as text.
  - 7. A test rotates during an active lock and expects 409.
- **Data:** the token and the extension id.
- **API and events:** `POST /api/focus/bridge`.
- **UI:** the rotate button and its confirm dialog.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/bridge/route.ts`.
- **Dependencies:** AMB-41402.
- **Acceptance:**
  - [ ] The card has a rotate button.
  - [ ] The confirm names the effect.
  - [ ] A rotation in a lock is refused.
  - [ ] The query refetches after it.
  - [ ] A test covers the lock case.
- **Test plan:** route test (rotate during a lock), component test (the confirm), manual script (rotate and pair again).
- **Sources:** `apps/web/src/server/handlers/focus/bridge/route.ts`, `packages/db/src/repos/focus-lock.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the rotate action, the id clear and the missing button as read; `[ ]` the button and the lock refusal. The failure of a release token after a rotation is a reading.
- **Arabic and RTL:** The confirm text is translated.

### AMB-41404 A card with no error state and a port written twice

- **Parent / sub-features:** child of AMB-41400, children AMB-41404.1 (the error), AMB-41404.2 (the port), AMB-41404.3 (the native call)
- **What it does:** Sets how the card fails and where the loopback port comes from.
- **Rules and edge cases:**
  - 1. The card reads `bridge.data` only. When the query fails, the field keeps the text "Loading token..." for good, the copy button does nothing without a message, and the native lock calls send an empty token (`bridge.data?.pairingToken ?? ''`).
  - 2. An empty token sent to the native apply call is a call that cannot succeed, and the page code wraps it in a try that treats a native failure as "optional". So a failed bridge query can start a Max Focus session that the native side does not enforce, and the page does not say so (a reading, with the catch at the lines near 532).
  - 3. The route writes the loopback port 47615 in two places as a literal. The extension has its own copy of the number (found in its sync sources, not compared line by line here). A change in one place breaks the pairing without a warning.
  - 4. The proposal: an error callout on the card with a retry, the start button of Max Focus shows a warning when the token is missing, and the port is one exported constant that the route and the extension both import.
  - 5. The warning does not stop the start, since the web fallback of 393 still locks. It says which layer is missing.
  - 6. A reader announces the error callout as an alert.
  - 7. A test fails the bridge query and expects the callout and the warning.
- **Data:** none.
- **API and events:** `GET /api/focus/bridge`.
- **UI:** the card error and the start warning.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `packages/core/src/focus-lock`.
- **Dependencies:** AMB-41403.
- **Acceptance:**
  - [ ] The card has an error state.
  - [ ] The start shows a missing token warning.
  - [ ] The port is one constant.
  - [ ] The native call does not send an empty token silently.
  - [ ] A test covers the failed query.
- **Test plan:** component test (a failed bridge query), unit (the port constant is shared), manual script (stop the route and open the page).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/bridge/route.ts`, `apps/extension/src/sync.ts`.
- **Baseline:** `[x]` the permanent loading text, the empty token fallback and the literal port in the route as read; `[ ]` the error state and the shared constant. Whether the extension and the route use the same number was not compared in code.
- **Arabic and RTL:** The error text is translated.
