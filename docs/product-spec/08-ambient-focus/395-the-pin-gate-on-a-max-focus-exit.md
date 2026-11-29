# 08.395 Ambient focus: the PIN gate on a max focus exit

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The gate is in `apps/web/src/server/handlers/focus/max/exit/route.ts`, the PIN code is `packages/core/src/focus-lock/pin.ts` (`createPinVault`, `verifyPin`, `verifySecurityAnswer`, `pinSchema`), and the headless route is `apps/server/src/routes/focus.ts`. The exit steps are AMB-39200 to AMB-39204.

### AMB-39500 A PIN that must come with every confirmed exit

- **Parent / sub-features:** child of AMB-39200, children AMB-39500.1 (the PIN), AMB-39500.2 (the two routes), AMB-39500.3 (limits)
- **What it does:** Records that the web exit route refuses a confirm with no PIN and no vault record, and that the headless server route has no PIN step, and sets one rule for both.
- **Rules and edge cases:**
  - 1. A confirm without a PIN and its vault record is refused with 400 and a plain line on both routes.
  - 2. A confirm through the headless route runs the same PIN check as the web route, from one shared function.
  - 3. The app never ends a lock early by a path that skips the PIN.
  - 4. A request and a cancel need no PIN, as they do not end the lock.
  - 5. A PIN is 4 to 12 digits, and anything else is refused before any hashing.
  - 6. A person with no PIN set up is asked to set one when they start a max lock, since an exit would otherwise be impossible.
  - 7. A test confirms through each route with no PIN and finds both refuse.
- **Data:** the PIN vault record, held on the person's device.
- **API and events:** `POST /api/focus/max/exit` and the server's `POST /focus/max/exit`, action `confirm`.
- **UI:** the exit sheet; states: PIN needed.
- **Repo placement:** both route files and `packages/core/src/focus-lock/pin.ts`.
- **Dependencies:** AMB-39200.
- **Acceptance:**
  - [ ] No PIN refused on both.
  - [ ] One shared check.
  - [ ] No path skips it.
  - [ ] Request and cancel free.
  - [ ] PIN shape checked first.
- **Test plan:** route test (confirm with a good reflection and no PIN on each route), manual script (start a lock with no PIN set).
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `apps/server/src/routes/focus.ts`, `packages/core/src/focus-lock/pin.ts`.
- **Baseline:** `[x]` the web route throws `ApiError(400, 'PIN verification is required to confirm an early exit.')` when `pin` or `vault` is missing and `pinSchema` is `/^\d{4,12}$/`; `[ ]` the `confirm` branch in `apps/server/src/routes/focus.ts` calls `confirmMaxFocusEarlyExit(body.reflection)` with no PIN step at commit 37105ab.
- **Arabic and RTL:** The PIN digits are entered left to right in any language.

### AMB-39501 Five wrong PINs in five minutes

- **Parent / sub-features:** child of AMB-39500, children AMB-39501.1 (the count), AMB-39501.2 (the wait), AMB-39501.3 (limits)
- **What it does:** Records that the web route counts wrong PINs per session in a map in memory and answers 429 after five inside five minutes, and sets what the person sees and what a restart does.
- **Rules and edge cases:**
  - 1. The fifth wrong PIN in a rolling five minutes starts a lockout, and the next confirm gets 429 with `retry-after`.
  - 2. The screen shows how many seconds are left, from the `retry-after` header.
  - 3. A right PIN clears every count, as the route does now.
  - 4. The count lives in memory, so a server restart clears it, and the spec says so in plain words.
  - 5. A person who is locked out can still cancel the exit and stay in the lock.
  - 6. The count is per session id, so a new lock starts at zero.
  - 7. The app never says which digit was wrong.
- **Data:** the counter, held in memory only.
- **API and events:** the 401 for a wrong PIN and the 429 for a lockout.
- **UI:** the exit sheet; states: wrong PIN, locked out.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts` for the counter.
- **Dependencies:** AMB-39500.
- **Acceptance:**
  - [ ] Fifth miss locks.
  - [ ] Seconds shown.
  - [ ] Right PIN clears.
  - [ ] Restart said plainly.
  - [ ] Cancel still works.
- **Test plan:** route test (five wrong PINs, then a right one inside the window), manual script (lock out, wait, try again).
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`.
- **Baseline:** `[x]` `MAX_PIN_ATTEMPTS` is 5, `PIN_ATTEMPT_WINDOW_MS` is `5 * 60_000`, the map is keyed by session id and `failedPinAttempts.clear()` runs on a right PIN; `[ ]` the header is set but the screen's use of it is not in this route, at commit 37105ab.
- **Arabic and RTL:** The seconds use the reader's digits.

### AMB-39502 A vault record that the device sends

- **Parent / sub-features:** child of AMB-39500, children AMB-39502.1 (the record), AMB-39502.2 (the threat), AMB-39502.3 (limits)
- **What it does:** Records that the server never stores the PIN record and trusts the one in the request, and flags what that means for the gate.
- **Rules and edge cases:**
  - 1. The PIN gate stops a person from leaving by impulse, and it is not a defense against someone who can call the route with a record of their own making.
  - 2. The spec says so in plain words, since the lock is a self-commitment and not a security boundary.
  - 3. The `iterations` field comes from the record sent, and a value far below 600,000 is refused when the record is checked.
  - 4. A tampered record that no longer parses fails closed and counts as a wrong PIN.
  - 5. Whether the owner wants the server to hold a copy of the record or a signed one is unverified and left to the owner.
  - 6. The app never logs the PIN or the record.
  - 7. A test sends a record with one iteration and finds it refused or the gap named in the test.
- **Data:** the vault record, with salt, hash and iterations.
- **API and events:** the confirm call carries `pin` and `vault`.
- **UI:** none; this is a design note.
- **Repo placement:** `packages/core/src/focus-lock/pin.ts` for `pinVaultSchema` and `verifyPin`.
- **Dependencies:** AMB-39500.
- **Acceptance:**
  - [ ] Plain words about the limit.
  - [ ] Low iterations refused.
  - [ ] Bad record fails closed.
  - [ ] Owner decision recorded.
  - [ ] Nothing logged.
- **Test plan:** unit (a record with `iterations: 1`, a record with a bad salt), manual script (read the logs after a wrong PIN).
- **Sources:** `packages/core/src/focus-lock/pin.ts`, `apps/web/src/server/handlers/focus/max/exit/route.ts`.
- **Baseline:** `[x]` `verifyPin` returns false when `pinVaultSchema.safeParse` fails or the PIN shape fails, and compares with `constantTimeEqual`; `[ ]` `iterations` is only `z.number().int().positive()` in the schema, and the threat model above is this spec's reading, not the code's comment, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39503 Forgetting the PIN

- **Parent / sub-features:** child of AMB-39500, children AMB-39503.1 (the question), AMB-39503.2 (the recovery), AMB-39503.3 (limits)
- **What it does:** Records that a vault may hold a security question and answer hash and that `verifySecurityAnswer` checks the answer, and sets where that is used.
- **Rules and edge cases:**
  - 1. A person who forgot the PIN can answer the question set at setup, when the vault has one.
  - 2. The answer is trimmed and lowercased on both sides, so My Dog and my dog match, as the code does.
  - 3. A vault with no question has no recovery, and the setup screen says so before the person saves the PIN.
  - 4. A recovery sets a new PIN and does not end a lock by itself.
  - 5. The recovery has its own wrong-answer count and lockout, which the exit route's count does not cover today.
  - 6. The question is 1 to 200 characters and the answer is 1 to 200 after trimming.
  - 7. The question is shown on the recovery screen, and the answer is never shown.
- **Data:** the question, and the answer's salt and hash.
- **API and events:** none found in the exit route.
- **UI:** the PIN setup and the recovery screen.
- **Repo placement:** `packages/core/src/focus-lock/pin.ts`.
- **Dependencies:** AMB-39500.
- **Acceptance:**
  - [ ] Recovery by answer.
  - [ ] Case and spaces forgiven.
  - [ ] No question said at setup.
  - [ ] Recovery does not end a lock.
  - [ ] Own count.
- **Test plan:** unit (answer with other case and extra spaces), manual script (set a question, then recover).
- **Sources:** `packages/core/src/focus-lock/pin.ts`.
- **Baseline:** `[x]` `verifySecurityAnswer` normalizes with `securityAnswerSchema`, returns false with no answer hash, and uses the vault's iterations; `[ ]` no route in `focus/max/exit` calls it, and I found no recovery route in this pass, so it is unverified whether one exists, at commit 37105ab.
- **Arabic and RTL:** The question and answer keep the script they were typed in.

### AMB-39504 Limits of the PIN gate

- **Parent / sub-features:** child of AMB-39500, children AMB-39504.1 (the limits), AMB-39504.2 (the person), AMB-39504.3 (checks)
- **What it does:** Holds the limits for the PIN gate, and the cost of checking one.
- **Rules and edge cases:**
  - 1. A check costs 600,000 rounds of hashing by default, so five wrong PINs a minute cannot overload the server.
  - 2. The check runs before the lock count is read for the answer, and a locked out session skips the hashing.
  - 3. A lockout is per session, and the app never locks the person out of cancelling.
  - 4. A 429 carries `retry-after` in whole seconds, rounded up.
  - 5. A PIN is sent once and never stored or logged on either route.
  - 6. An exit that passes the PIN still waits for the 60 second cooldown, on the rule in AMB-39201.
  - 7. A reader who reports a wrong lockout finds the count and the window in the route's constants.
- **Data:** none stored.
- **API and events:** none.
- **UI:** none; this is a route rule.
- **Repo placement:** `apps/web/src/server/handlers/focus/max/exit/route.ts` and `packages/core/src/focus-lock/pin.ts`.
- **Dependencies:** AMB-39500.
- **Acceptance:**
  - [ ] Cost stated.
  - [ ] Lockout skips hashing.
  - [ ] Cancel never blocked.
  - [ ] Seconds rounded up.
  - [ ] PIN never stored.
- **Test plan:** route test (lock out, then time a confirm), manual script (read the logs after a lockout).
- **Sources:** `apps/web/src/server/handlers/focus/max/exit/route.ts`, `packages/core/src/focus-lock/pin.ts`.
- **Baseline:** `[x]` `PIN_PBKDF2_ITERATIONS` is 600000, the route returns 429 with `retry-after: String(lockInfo.retryAfterSec)` before calling `verifyPin`, and `Math.ceil` rounds the seconds; `[ ]` the cooldown comes from the repo call that runs after the PIN check at commit 37105ab.
- **Arabic and RTL:** Direction independent.
