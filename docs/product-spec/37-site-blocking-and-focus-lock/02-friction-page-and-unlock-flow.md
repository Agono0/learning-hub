# 37.02 Unlock flow: early exit, PIN and extension

**Status:** reachable - `apps/web/src/server/handlers/focus/max/exit/route.ts` exists and the import graph reaches it; `packages/core/tests/focus-lock-pin.test.ts` imports it; not driven in a browser.

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. The shipped exit is a gate with a 60 second wait, a typed reflection and a PIN. Folder 08 entry AMB-1302 describes a different exit for the ambient screen, with no countdown. The two are different surfaces, but the divergence stays open for reconciliation and is named in each entry below.

### LOK-201 Early exit request and the 60 second cooldown

- **Parent / sub-features:** parent of LOK-202; related LOK-203, LOK-204
- **What it does:** AS-BUILT: conflicts with AMB-1302 rule 3 ("no countdown timer"). The divergence stays open for reconciliation. A locked Max Focus session can be left early only by first asking to exit. The request starts a 60 second reflection wait. After the wait the state becomes `can_confirm` and the user may confirm. Cancelling returns the session to `locked`.
- **Rules and edge cases:**
  1. `COOLDOWN_SECONDS` is 60 and is defined once in `session.ts`; `exitGate` and the session machine both read it, so they cannot drift.
  2. `exitGate` returns `ended` when the session is flagged ended early or the lock time has passed, `locked` with no request, `cooldown` with seconds remaining (rounded up), and `can_confirm` after the wait.
  3. `requestSessionExit` only works from `locked`. Asking again during the wait keeps the earliest request, so repeated taps cannot push the wait later and cannot restart it.
  4. If the planned end or the hard cap arrives during the wait, the session ends with reason `timer`, not `pin`.
  5. `confirmMaxFocusEarlyExit` refuses with a conflict (HTTP 409) while the wait is active and says how many seconds remain.
  6. Cancel writes a friction row with the text "Decided to stay in focus and resist the impulse." and `proceeded: false`. A cancel when no request is pending changes nothing and writes nothing.
  7. A confirmed early exit sets `completed: false`, `endedEarly: true` and adds one to `leaks` on the session row.
- **Data:** `focusSessions` columns `exitRequestedAt`, `state`, `exitReason`, `endedEarly`, `leaks`; no new migration.
- **API and events:** `POST /api/focus/max/exit` with `{action: 'request' | 'confirm' | 'cancel'}`. No event is emitted; the friction row is the record (LOK-703).
- **UI:** the exit gate component is named `MaxFocusExitGate.tsx` in the folder 08 baseline; its path was not verified here, `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`exitGate`), `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts` (`requestMaxFocusEarlyExit`, `cancelMaxFocusEarlyExit`), `apps/web/src/server/handlers/focus/max/exit/route.ts`.
- **Dependencies:** LOK-202, LOK-703.
- **Acceptance:**
  - [ ] Confirm during the wait returns 409 with the remaining seconds.
  - [ ] A second request during the wait does not move the end of the wait.
  - [ ] Cancel returns the state to `locked` and logs a row with `proceeded: false`.
- **Test plan:** unit on `exitGate` states at fixed clocks; repo test for request, cancel and confirm; manual: request, wait 60 seconds, confirm.
- **Sources:** `packages/core/src/focus-lock/index.ts`, `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/max/exit/route.ts`, `docs/product-spec/08-ambient-focus/13-focus-lock-and-ambient.md` (all read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/index.ts` `exitGate` and the exit handler.
- **Arabic and RTL:** the countdown shows locale digits; seconds remaining are a plain number in the API.

### LOK-202 Reflection and PIN confirmation

- **Parent / sub-features:** child of LOK-201; uses LOK-203
- **What it does:** AS-BUILT: conflicts with AMB-1302 rule 3 and AMB-1305 (no phrase gate, no failure framing). The divergence stays open for reconciliation. After the wait, the user must type a reflection of at least 20 characters and enter the PIN. Only then does the lock end with reason `pin`.
- **Rules and edge cases:**
  1. The reflection is trimmed and must be at least 20 characters, checked by `focusExitActionSchema`.
  2. The handler requires both `pin` and `vault`. A confirm without either returns HTTP 400 with a PIN required message, so a reflection alone never ends a lock.
  3. A wrong PIN returns 401 and counts as a failure.
  4. After 5 failures inside 5 minutes for the same session the handler returns 429 with a `retry-after` header in seconds.
  5. A correct PIN clears the whole failure map, not only the current session.
  6. The failure counter lives in process memory. A server restart clears it (LOK-905).
  7. The vault travels in the request body because it is stored on the device that created it. A client without the vault cannot confirm.
- **Data:** friction row with `trigger: 'max_focus_exit'`, `delaySec` 60, `reflection`, `proceeded: true`, `sessionId`.
- **API and events:** `POST /api/focus/max/exit` with `{action: 'confirm', reflection, pin, vault}`; responses 200, 400, 401, 409, 429.
- **UI:** a reflection field, a PIN field, an error line for each status; component path `unknown` (see LOK-201).
- **Repo placement:** `packages/core/src/focus-lock/index.ts` (`focusExitActionSchema`), `packages/core/src/focus-lock/pin.ts` (`verifyPin`), `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/db/src/repos/focus-lock.ts` (`confirmMaxFocusEarlyExit`).
- **Dependencies:** LOK-201, LOK-203, LOK-703.
- **Acceptance:**
  - [ ] A 19 character reflection is rejected; 20 is accepted.
  - [ ] Confirm without a PIN returns 400 and the lock stays on.
  - [ ] The sixth wrong PIN inside 5 minutes returns 429 with a retry time.
- **Test plan:** handler tests for each status; unit on the schema; manual: wrong PIN five times, then correct after the window.
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/core/src/focus-lock/index.ts`, `packages/core/src/focus-lock/pin.ts` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/focus/max/exit/route.ts`.
- **Arabic and RTL:** the reflection may be Arabic; the 20 character count is on UTF-16 code units, so combining marks count. The PIN stays ASCII, and the exit gate converts Arabic-Indic and Persian digits to ASCII as they are typed (`toAsciiDigits` in `packages/core/src/focus-lock/pin.ts`, covered by `packages/core/tests/focus-lock-pin.test.ts`), so a PIN typed on an Arabic or Persian keyboard is accepted instead of being silently emptied by the field.

### LOK-203 PIN vault creation and recovery

- **Parent / sub-features:** child of LOK-201 flow
- **What it does:** The exit PIN is stored as a salted hash record, never as the PIN. An optional security question lets the user set a new PIN later; answering it never reveals the old one.
- **Rules and edge cases:**
  1. A PIN is 4 to 12 digits.
  2. The hash is PBKDF2 with SHA-256, 600,000 iterations by default, with a fresh 16 byte random salt per record. The iteration count is stored in the record so it can be raised later.
  3. A security question and its answer must be given together. One without the other throws.
  4. The answer is trimmed and lowercased before hashing, with its own salt. An empty answer is refused and the maximum is 200 characters.
  5. `verifyPin` returns false on a malformed vault instead of throwing, so a damaged record fails closed.
  6. `verifySecurityAnswer` throws on a malformed vault and returns false when no question is set. Callers must catch it.
  7. Comparison is constant time over the hash bytes.
- **Data:** `PinVault` `{version: 1, iterations, salt, hash, question?, answerHash?, answerSalt?}`, held device-local; the exit handler comment says it is kept outside the synced settings row.
- **API and events:** none of its own; the vault is created client side with `createPinVault` and sent with the confirm call.
- **UI:** PIN setup and recovery screens; component paths `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/pin.ts`, tests `unknown`.
- **Dependencies:** LOK-202.
- **Acceptance:**
  - [ ] Two vaults for the same PIN differ.
  - [ ] "My Dog " and "my dog" both pass the recovery check.
  - [ ] A vault with a bad hash length makes `verifyPin` return false.
- **Test plan:** unit with a low iteration count override for speed; manual: set a PIN, restart the app, confirm an exit.
- **Sources:** `packages/core/src/focus-lock/pin.ts`, `apps/web/src/server/handlers/focus/max/exit/route.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/pin.ts`; recovery UI not located.
- **Arabic and RTL:** the security question text is user written and may be Arabic; the normalization is Latin lowercase only, so Arabic letter variants are not folded.

### LOK-204 Extending a running lock

- **Parent / sub-features:** child of LOK-201 flow
- **What it does:** While a lock is plain `locked`, the user can add minutes to the planned end. The new end can never pass the 4 hour hard cap.
- **Rules and edge cases:**
  1. `extraMinutes` is an integer from 1 to 240.
  2. The new planned end is the smaller of the proposed end and the hard cap, so an over-long extension is clamped, not refused.
  3. Extending is refused while an exit request is pending, with a conflict (409), so a session cannot outrun its own wait.
  4. With no active Max Focus session the call returns 409.
  5. The hard cap is the start time plus 240 minutes and is stored on the row; it is never moved by an extension.
  6. A clamped result is not flagged to the caller. The response carries the new `lock`, and the client must compare the end time to know (UI note not built).
- **Data:** `focusSessions.lockedUntil`, `hardCapAt`.
- **API and events:** `POST /api/focus/max/extend` with `{extraMinutes}`. No event.
- **UI:** an extend control on the lock screen; path `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/session.ts` (`extendMaxSession`), `packages/db/src/repos/focus-lock.ts` (`extendMaxFocusSession`), `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Dependencies:** LOK-201.
- **Acceptance:**
  - [ ] Extending by 240 on a fresh 25 minute lock ends at the hard cap, not at 265 minutes.
  - [ ] Extend during a pending exit returns 409.
  - [ ] The hard cap value is unchanged after any extension.
- **Test plan:** unit on `extendMaxSession`; handler test for 409; manual: extend twice near the cap.
- **Sources:** `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts`, `apps/web/src/server/handlers/focus/max/extend/route.ts` (read, verified).
- **Baseline:** [x] `apps/web/src/server/handlers/focus/max/extend/route.ts`.
- **Arabic and RTL:** no direction-specific behavior in the logic; the end time uses the locale clock format.

### LOK-205 Natural end, hard cap and expired locks

- **Parent / sub-features:** related LOK-201, LOK-204, LOK-801
- **What it does:** A lock ends by itself at its planned end or at the 4 hour hard cap, whichever comes first, and a lock that ran out while the app was closed never blocks the next start.
- **Rules and edge cases:**
  1. `advanceSession` checks in a fixed order: clock tamper, then time end, then cooldown progress. A manipulated clock therefore cannot pass as a natural end.
  2. Both the planned end and the hard cap end the session with reason `timer`. The row keeps `hardCapAtMs`, so the two can be told apart afterward.
  3. A time end during a pending exit wins over the exit. The user does not need to confirm anything.
  4. `advanceSession` is idempotent: calling it again at the same instant adds no event, and on an ended session it returns the session unchanged.
  5. The hard cap is the start plus 240 minutes. A session whose planned end is later than its cap fails the schema check (`plannedEndMs must not exceed the hard cap`).
  6. On the database side, `closeExpiredMaxSession` closes a lock past its end or cap without marking it completed, so a new start is allowed. A live lock still blocks a new start with 409.
  7. The signed proof also refuses an end more than 4 hours away, so the extension cannot be talked into a longer block than the product allows.
- **Data:** `focusSessions.lockedUntil`, `hardCapAt`, `state`, `exitReason`.
- **API and events:** session event names `cooldown_elapsed` and `session_ended` come from `advanceSession`; no route emits them.
- **UI:** the lock screen switches to the ended view; component `unknown`.
- **Repo placement:** `packages/core/src/focus-lock/session.ts` (`advanceSession`, `MAX_FOCUS_HARD_CAP_MINUTES`), `packages/db/src/repos/focus-lock.ts` (`closeExpiredMaxSession`).
- **Dependencies:** LOK-201, LOK-204.
- **Acceptance:**
  - [ ] A session reaching its end mid-cooldown ends with `timer`.
  - [ ] Two advances at the same instant yield one `session_ended` event.
  - [ ] An expired row does not block a new start.
- **Test plan:** unit on `advanceSession` at boundary clocks; repo test for the expired-row start; manual: set a 10 minute lock and let it run out.
- **Sources:** `packages/core/src/focus-lock/session.ts`, `packages/db/src/repos/focus-lock.ts`, `packages/core/src/focus-lock/fallback-proof.ts` (read, verified).
- **Baseline:** [x] `packages/core/src/focus-lock/session.ts`.
- **Arabic and RTL:** no direction-specific behavior; the end time is formatted in the user's locale.
