# 19.35 Study blueprint session runtime

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/blueprint/runtime.ts` (header, types and export list read): a pure serializable state machine with no clock, no I/O and no randomness; `startSession`, `completePhase`, `conditionHolds`, `currentPhase`, `roundsFor`, `abortSession`, `recordEvent`, `summarizeSession`; status running, finished or aborted; a session holds blueprint id and version, params, status, current phase id, 1-based round, a steps counter used as a loop guard, a history of phase records (phase id, round, score, confidence, next, optional time, skipped), counters by key and an end reason of finished, aborted or step-limit; a phase result carries a 0 to 100 score (required for a scored phase unless skipped), an optional 0 to 100 confidence, an optional time from the caller and a skipped flag; `completePhase` returns the new session or a list of issues. The first matching branch wins. Scores here are typed by the learner.

### PLN-386 A session is a replayable state

- **Parent / sub-features:** PLN-380.
- **What it does:** A session is plain JSON that can be stored, replayed and driven from any surface.
- **Rules and edge cases:**
  - 1. 1. `startSession` makes a running session at the first phase, round 1, steps 0.
  - 2. 2. Each function takes the state and returns a new state.
  - 3. 3. There is no clock, no I/O and no random choice.
  - 4. 4. The caller supplies timestamps.
  - 5. 5. A session can be stored as JSON and resumed.
  - 6. 6. The same blueprint, params and results always give the same session.
  - 7. 7. The web app, the CLI and a tool call drive the same functions.
  - 8. 8. A test replays a history on a new session and asserts equal state.
- **Data:** the session state.
- **API and events:** none.
- **UI:** a session screen.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:63`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Replay is equal.
  - [ ] No hidden input exists.
- **Test plan:** a replay test; a JSON round-trip test; a no-clock test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:1` to `:9` and `:63`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The screen mirrors.

### PLN-387 Completing a phase

- **Parent / sub-features:** PLN-386.
- **What it does:** Finishing a phase records a result and moves to the next phase by rule.
- **Rules and edge cases:**
  - 1. 1. A scored phase needs a 0 to 100 score unless skipped.
  - 2. 2. Confidence is optional and 0 to 100.
  - 3. 3. A bad score returns issues and leaves the session unchanged.
  - 4. 4. Skipping records a skipped round with no score.
  - 5. 5. A repeat count runs the same phase for that many rounds before moving on.
  - 6. 6. After the last round the first matching branch applies, else the next phase, else the following phase.
  - 7. 7. After the last phase the session finishes.
  - 8. 8. A test completes a three-round phase and asserts rounds 1 to 3 and then the next phase.
- **Data:** none new.
- **API and events:** none.
- **UI:** a score box and a skip button.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:133`.
- **Dependencies:** PLN-386.
- **Acceptance:**
  - [ ] Bad input leaves state unchanged.
  - [ ] Repeats run in full.
- **Test plan:** a bad-score test; a repeat test; a skip test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:49` to `:62` and `:133` to `:210`.
- **Baseline:** `[x]` exists, details `[unverified]`.
- **Arabic and RTL:** Score boxes accept Arabic-Indic digits, `proposal`.

### PLN-388 Branches by score or confidence

- **Parent / sub-features:** PLN-386.
- **What it does:** A branch jumps when a score or confidence test holds, and the first match wins.
- **Rules and edge cases:**
  - 1. 1. A condition is a metric, an operator and a value from 0 to 100.
  - 2. 2. Operators are less, less or equal, greater, greater or equal and equal.
  - 3. 3. Branches are checked in order.
  - 4. 4. The first branch that holds decides the next phase.
  - 5. 5. A missing metric makes the condition false.
  - 6. 6. A confidence branch works only if confidence was given.
  - 7. 7. The value may come from a param.
  - 8. 8. A test with two branches that both hold asserts the first wins.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:88`.
- **Dependencies:** PLN-386.
- **Acceptance:**
  - [ ] First match wins.
  - [ ] A missing metric is false.
- **Test plan:** an order test; a missing-metric test; a param-value test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:88` to `:110`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.

### PLN-389 The step limit stops loops

- **Parent / sub-features:** PLN-386.
- **What it does:** A session ends after 500 completed phases so a loop cannot run forever.
- **Rules and edge cases:**
  - 1. 1. Every completion adds 1 to steps.
  - 2. 2. At 500 steps the session ends with the end reason step-limit.
  - 3. 3. The learner sees a plain message that the limit was reached.
  - 4. 4. Validation warns when no path reaches the end.
  - 5. 5. A step-limit session is archived like a finished one.
  - 6. 6. The limit is `BLUEPRINT_LIMITS.maxSteps`.
  - 7. 7. A skipped phase counts as a step.
  - 8. 8. A test builds a loop, completes 500 times and asserts the status and reason.
- **Data:** none.
- **API and events:** none.
- **UI:** a limit message.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:31` and `schema.ts:29`.
- **Dependencies:** PLN-386, PLN-380.
- **Acceptance:**
  - [ ] The loop ends at 500.
  - [ ] The reason is step-limit.
- **Test plan:** a loop test; a message test; a skip-count test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:31` to `:46`.
- **Baseline:** `[x]` the field exists, the exact end behaviour `[unverified]`.
- **Arabic and RTL:** The message mirrors.

### PLN-390 Aborting a session

- **Parent / sub-features:** PLN-386.
- **What it does:** A learner can stop a session at any time without loss of the log.
- **Rules and edge cases:**
  - 1. 1. `abortSession` sets the status to aborted with the end reason aborted.
  - 2. 2. The history so far is kept.
  - 3. 3. An aborted session can be archived.
  - 4. 4. A finished session cannot be aborted again.
  - 5. 5. Abort needs no reason.
  - 6. 6. Abort never counts as failure.
  - 7. 7. There is no streak that abort breaks.
  - 8. 8. A test aborts at step 3 and asserts 3 records kept.
- **Data:** none.
- **API and events:** none.
- **UI:** a stop button.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:212`.
- **Dependencies:** PLN-386.
- **Acceptance:**
  - [ ] The log is kept.
  - [ ] Abort is neutral.
- **Test plan:** a keep-log test; a double-abort test; a neutral test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:212`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The button mirrors.

### PLN-391 Event counters and a summary

- **Parent / sub-features:** PLN-386.
- **What it does:** A session counts platform events by key and gives a short summary.
- **Rules and edge cases:**
  - 1. 1. Triggers name an event and a counter key.
  - 2. 2. `recordEvent` adds 1 to the counter when an event matches.
  - 3. 3. Ten events are allowed, from review completed to achievement unlocked.
  - 4. 4. A counter key is unique in a blueprint.
  - 5. 5. `summarizeSession` gives a short result for display.
  - 6. 6. A counter never holds a card or a note.
  - 7. 7. Counters are local.
  - 8. 8. A test fires three matching events and one other and asserts the counter is 3.
- **Data:** counters in the session.
- **API and events:** none.
- **UI:** a counter row.
- **Repo placement:** `packages/core/src/blueprint/runtime.ts:218` and `:231`.
- **Dependencies:** PLN-386.
- **Acceptance:**
  - [ ] Only matching events count.
  - [ ] No content is stored.
- **Test plan:** a match test; a unique-key test; a summary test.
- **Sources:** `packages/core/src/blueprint/runtime.ts:218` to `:240` and `schema.ts:113`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The row mirrors.
