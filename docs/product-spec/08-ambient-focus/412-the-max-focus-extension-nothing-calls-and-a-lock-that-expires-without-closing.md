# 08.412 Ambient focus: the Max Focus extension nothing calls and a lock that expires without closing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The routes are `apps/web/src/server/handlers/focus/max/extend/route.ts` (28 lines), `apps/web/src/server/handlers/focus/max/route.ts` (80 lines) and `apps/web/src/server/handlers/focus/max/history/route.ts` (22 lines). The repo functions are in `packages/db/src/repos/focus-lock.ts`: `closeExpiredMaxSession` (line 72), `extendMaxFocusSession` (line 222), `getActiveFocusLock` (line 435) and `startMaxFocusSession` (line 545). The schemas are in `packages/core/src/focus-lock/index.ts` and `session.ts`. The page that starts a session is `411` (AMB-41100 to AMB-41104), the unlock and friction flow is lane 37 (`02-friction-page-and-unlock-flow.md`), and the native watchdog is lane 25 and `407`. All claims are a reading of the code and nothing was run.

### AMB-41200 An extension route with no screen and no watchdog update

- **Parent / sub-features:** child of AMB-41100, children AMB-41200.1 (the caller), AMB-41200.2 (the page timer), AMB-41200.3 (the native end)
- **What it does:** Sets what an extension must change besides the database row.
- **Rules and edge cases:**
  - 1. `POST /api/focus/max/extend` takes `extraMinutes` (1 to 240), checks that an open Max Focus session exists and that no early exit is pending, adds the minutes to `lockedUntil` and clamps the result to `hardCapAt` (four hours after the start). It answers 409 for the two refused cases and 400 for other errors.
  - 2. Nothing in the web app calls the route. A search finds the handler, its registry entry, a route re-export and a test. The focus page has no extend button, so the feature exists only for the MCP and CLI callers named in the handler comment.
  - 3. If a caller does extend, the page's own countdown is not told. The page keeps `endTimeRef` from the start (`411`, AMB-41100) and at zero it sends `PATCH /api/focus/:id` with `completed: true`, which ends the session at the old time. The extension then has no effect on a page that is open.
  - 4. The native watchdog was given `ends_at` once at the start. An extension changes neither the watchdog's end nor the extension proof that the GET route signs, so the desktop lock can release at the old end while the server says it runs longer (a reading, since the native side is lane 25's).
  - 5. The proposal: the page reads `lockedUntil` from the lock query it already polls (every 2 seconds during a lock) and uses it as the end time. The native apply is called again with the new `ends_at`. A visible "Add 15 minutes" button exists on the Max Focus panel, with the cap shown.
  - 6. The cap text says how many minutes are left before the four hour ceiling, and the button is disabled at the ceiling.
  - 7. A test extends from the route and expects the page's countdown to grow.
- **Data:** none new.
- **API and events:** `POST /api/focus/max/extend`, `GET /api/focus/max`.
- **UI:** the Max Focus running panel.
- **Repo placement:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Dependencies:** AMB-41104.
- **Acceptance:**
  - [ ] The page has an extend control.
  - [ ] The countdown follows `lockedUntil`.
  - [ ] The watchdog is told the new end.
  - [ ] The cap is shown.
  - [ ] A test covers an extension made elsewhere.
- **Test plan:** component test (the lock query returns a later `lockedUntil` while the timer runs), manual script (extend through the route and watch the page).
- **Sources:** `apps/web/src/server/handlers/focus/max/extend/route.ts`, `packages/db/src/repos/focus-lock.ts`, `apps/web/app/focus/page.tsx`.
- **Baseline:** `[x]` the route, the clamp, the two 409 cases, the absence of a web caller and the page's start-time end as read; `[ ]` a control and a synced end. The effect on the native lock is a reading.
- **Arabic and RTL:** The button and the cap text are translated. Minutes use locale digits.

### AMB-41201 A lock that ran out while the app was closed and stays open

- **Parent / sub-features:** child of AMB-41200, children AMB-41201.1 (the closer), AMB-41201.2 (the callers), AMB-41201.3 (the read)
- **What it does:** Sets who closes a Max Focus session whose time has passed.
- **Rules and edge cases:**
  - 1. `closeExpiredMaxSession` ends a Max session at the earlier of `lockedUntil` and `hardCapAt`, with `state: 'ended'`, `exitReason: 'timer'` and `actualMinutes` set to the planned minutes. It does not mark the session completed, and its comment says completion and XP come only from the session-end route.
  - 2. The only caller is `startMaxFocusSession` (line 556). So a session that ran out while the app was closed stays open in the table until the person starts another Max Focus session. A search finds no timer, no start-up job and no read path that calls it.
  - 3. Meanwhile `getOpenFocusSession` still returns the row (not completed, no `endedAt`). `GET /api/focus` answers it as `running`, and `getActiveFocusLock` reports `active: false` because the gate says ended. The two answers disagree about one row.
  - 4. The history list (`397`) and the stats count open rows in their own way, so the stale row can show as a session that is still running in a list.
  - 5. The proposal: the read paths (`GET /api/focus`, `GET /api/focus/max`) call the closer before they answer, so any read repairs the row, and a start-up pass closes old rows.
  - 6. The closer's `actualMinutes` equals the plan, which is an assumption and not a measure. It is the best value when nobody was watching, and the report card marks it as an estimate.
  - 7. A test creates a Max session that ended an hour ago and expects `GET /api/focus` to show no running row.
- **Data:** none new (an "estimated" marker as a proposal).
- **API and events:** `GET /api/focus`, `GET /api/focus/max`.
- **UI:** none directly.
- **Repo placement:** `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/route.ts`.
- **Dependencies:** AMB-41200.
- **Acceptance:**
  - [ ] Reads close expired Max sessions.
  - [ ] The two answers agree.
  - [ ] A start-up pass exists.
  - [ ] The estimate is marked.
  - [ ] A test covers an old row.
- **Test plan:** unit (an expired Max row, then each read), manual script (start a 10 minute Max session, quit the app, return after 20 minutes).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/route.ts`.
- **Baseline:** `[x]` the closer, its single caller and the open row that `getOpenFocusSession` returns as read; `[ ]` the read time repair. The list display is a reading.
- **Arabic and RTL:** None.

### AMB-41202 A page that pays XP for a lock that ended hours ago

- **Parent / sub-features:** child of AMB-41201, children AMB-41202.1 (the restore), AMB-41202.2 (the PATCH), AMB-41202.3 (the minutes)
- **What it does:** Sets what happens when the page opens on an expired session that is still open.
- **Rules and edge cases:**
  - 1. The page restores any `running` row (`411`, AMB-41100). For an expired Max row, the end time is in the past, so the first tick finds zero seconds left and calls `endSession(true, ...)`.
  - 2. The PATCH route pays XP when the body says `completed: true` and the row has no `endedAt` and is not completed (`XP_REWARDS.focusSession`), and it updates the streak. It does not compare the time with the plan. So the page pays the reward for a session whose lock closed hours ago, if nobody had started another Max session to close it first.
  - 3. The page computes `actualMinutes` from the start time to the present, so a lock that ended at 14:00 and was found at 20:00 reports six extra hours (a 25 minute plan can report 385 minutes). The route stores that number as given, rounded to one decimal, with no upper bound.
  - 4. The closer's own comment says completion is granted only by the session-end route. The route and the closer therefore disagree: one refuses completion for a timer end and the other awards it on the next page open.
  - 5. The proposal: the PATCH route caps `actualMinutes` at the planned minutes plus a grace (for example 5 minutes) for sessions with a `lockedUntil`, and awards XP only when the end instant is not later than the plan plus the grace. A session found long after its end is closed by the closer, with no XP, or with XP if the owner decides that a full session earned it.
  - 6. The owner decides the rule, and the choice is written down: a finished full session that the person did not see end deserves credit or not (an open question for the owner of the reward rules).
  - 7. A test restores a session that expired two hours ago and expects `actualMinutes` equal to the plan, and the XP result to match the written rule.
- **Data:** none new.
- **API and events:** `PATCH /api/focus/:id`, the `focus.completed` event.
- **UI:** the XP toast on the page.
- **Repo placement:** `apps/web/src/server/handlers/focus/[id]/route.ts`, `apps/web/app/focus/page.tsx`.
- **Dependencies:** AMB-41201.
- **Acceptance:**
  - [ ] Minutes are capped by the plan.
  - [ ] The XP rule for late finds is written.
  - [ ] The closer and the route agree.
  - [ ] No six hour rows appear.
  - [ ] A test covers an expired session.
- **Test plan:** unit (the PATCH body with 385 minutes on a 25 minute plan), manual script (leave an expired session open and reopen the page).
- **Sources:** `apps/web/app/focus/page.tsx`, `apps/web/src/server/handlers/focus/[id]/route.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Baseline:** `[x]` the restore of any running row, the wall clock minutes, the XP branch without a time check and the closer's comment as read; `[ ]` a cap and a rule. The long stored value is a reading of the two code paths.
- **Arabic and RTL:** The toast is translated.

### AMB-41203 An extension from a time that already passed

- **Parent / sub-features:** child of AMB-41200, children AMB-41203.1 (the base), AMB-41203.2 (the clamp), AMB-41203.3 (the count)
- **What it does:** Sets what an extension means once the planned end is in the past.
- **Rules and edge cases:**
  - 1. `extendMaxFocusSession` computes the base as `lockedUntil` (or the start plus the plan) and adds the minutes. It does not look at the current time. For an expired but open row, extending by 10 minutes gives a new end that can still be in the past.
  - 2. The route then answers `ok: true` with the session and a lock whose `active` is false. The caller sees success, and the lock is not running again.
  - 3. The core machine's `extendMaxSession` has the same base rule (the planned end plus the minutes), but it works on a session in the `locked` state, which a session past its end is not once `advanceSession` ran. The repo function checks only that the row is open and that no exit is pending.
  - 4. There is no limit on how many times a session is extended, only the four hour ceiling from the start. A person can add 240 minutes in one call, so a 10 minute lock can become a four hour lock with one request.
  - 5. A person who wants to stay locked has no way to do that after a lapse, and a person who is trapped by a mistaken extension has the normal early exit gate (lane 37).
  - 6. The proposal: refuse an extension when the base is not in the future (409, "The lock has ended"), return the new remaining minutes and the cap in the answer, and ask for a confirm in the UI for any extension over 60 minutes.
  - 7. A test extends an expired row and expects 409.
- **Data:** none.
- **API and events:** `POST /api/focus/max/extend`.
- **UI:** the extend control (AMB-41200).
- **Repo placement:** `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Dependencies:** AMB-41202.
- **Acceptance:**
  - [ ] An expired lock refuses an extension.
  - [ ] The answer carries the remaining time.
  - [ ] Large extensions ask for a confirm.
  - [ ] The cap is stated.
  - [ ] A test covers the refusal.
- **Test plan:** unit (an extension on a row that ended an hour ago), manual script (wait past the end and call the route).
- **Sources:** `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/session.ts`, `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Baseline:** `[x]` the base from `lockedUntil`, the missing time check, the 240 minute input limit and the cap as read; `[ ]` the refusal and the confirm. The result for an expired row is a reading of the maths.
- **Arabic and RTL:** The refusal text is translated.

### AMB-41204 A signed proof, a history route and a start that all trust one clock

- **Parent / sub-features:** child of AMB-41200, children AMB-41204.1 (the proof), AMB-41204.2 (the history), AMB-41204.3 (the start)
- **What it does:** Lists what the Max Focus routes do with time and with the lists they return.
- **Rules and edge cases:**
  - 1. The GET route signs a proof for the companion extension only when a `nonce` is given, a pairing token exists and the lock can be shown. The proof says `active` only when the lock has an end. It never returns the token. When signing throws, the route drops the proof and answers without it, so the extension falls back to a mode with no proof and nothing tells the person.
  - 2. The proof covers the server's clock (`Date.now()`) and the lock end. A proof is valid for at most 120 seconds, and the allowed clock skew is 120 seconds. A computer whose clock is wrong by more than two minutes gets proofs that the extension refuses (a reading of the constants).
  - 3. The start route returns 409 when the message contains "already in progress", and 400 for every other error, including a failed save. A server fault is reported as a client error, and the message text decides the status code.
  - 4. The start schema sets the minutes from 10 to 240 and the page offers 15 to 120, so a 10 minute lock from another client works and the page cannot start one.
  - 5. The history route takes `limit` (1 to 100, default 20) and returns sessions and exits separately, so the page must join them. The two lists use one limit, so 20 sessions can come with 20 exits that belong to other sessions.
  - 6. The proposal: the start route uses error classes and not message text, the history route returns each exit under its session, and the response of the proof route carries a flag that says "proof unavailable" when signing failed.
  - 7. A test makes signing throw and expects the flag.
- **Data:** none.
- **API and events:** `GET /api/focus/max`, `POST /api/focus/max`, `GET /api/focus/max/history`.
- **UI:** the history section of the page (`397`).
- **Repo placement:** `apps/web/src/server/handlers/focus/max/route.ts`, `apps/web/src/server/handlers/focus/max/history/route.ts`, `packages/db/src/repos/focus-lock.ts`.
- **Dependencies:** AMB-41203.
- **Acceptance:**
  - [ ] Errors use classes, not message text.
  - [ ] A failed proof is flagged.
  - [ ] History joins exits to sessions.
  - [ ] The minutes range is the same on both sides.
  - [ ] A test covers a failed signing.
- **Test plan:** unit (signing throws, a server error on start), manual script (call the history route with 20 sessions and 3 exits).
- **Sources:** `apps/web/src/server/handlers/focus/max/route.ts`, `apps/web/src/server/handlers/focus/max/history/route.ts`, `packages/core/src/focus-lock/fallback-proof.ts`.
- **Baseline:** `[x]` the nonce gated proof, the dropped proof on error, the message based 409, the 10 to 240 range against the page's 15 to 120 and the two separate lists as read; `[ ]` the flag, the classes and the join. The clock skew effect is a reading.
- **Arabic and RTL:** None. The routes return codes, and the page translates them.
