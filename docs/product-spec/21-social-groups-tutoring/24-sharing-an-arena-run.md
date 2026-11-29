# 21.24 Sharing an arena run and personal bests

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/arena/share.ts` (read in full): `ShareRunInput` at line 10, `formatRunShareText` at line 25 which builds a plain recap, says Self-reported practice log, includes no identifier, deck name or card content, and rounds accuracy to a percent clamped 0 to 1; `BestsRun`, `PersonalBests` (best score, best combo, best accuracy, fastest per card, longest win streak) and `personalBests` at line 67, with `MIN_ROUNDS_FOR_ACCURACY_BEST` = 8 at line 64 and the stated rule that ties keep the earliest run. Sharing is text the player copies. Nothing is uploaded.

### SOC-2401 The run recap text

- **Parent / sub-features:** SOC-2301 area 21.
- **What it does:** A finished run produces a short plain text recap the player can copy.
- **Rules and edge cases:**
  - 1. 1. The first line names the result (Victory or Defeat) and the guardian, with (boss) when it is a boss.
  - 2. 2. The second line gives correct over rounds, accuracy percent, best combo, crits and score.
  - 3. 3. Crits use the singular for one and the plural otherwise, as the code does at line 36.
  - 4. 4. Accuracy is clamped to 0 to 100 percent before showing.
  - 5. 5. A twist name and a practice rank name are added on a third line only when present.
  - 6. 6. The last line says it is a self-reported practice log.
  - 7. 7. The text is built on the device and the function is pure.
  - 8. 8. A test builds one victory and one defeat and asserts the exact lines, and one with accuracy 1.4 and asserts 100 percent.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a Copy recap button on the run result.
- **Repo placement:** `packages/core/src/arena/share.ts`.
- **Dependencies:** SOC-2301.
- **Acceptance:**
  - [ ] The last line marks the text as self-reported.
  - [ ] Accuracy is clamped.
- **Test plan:** an exact-lines test; a clamp test; a plural test.
- **Sources:** `packages/core/src/arena/share.ts:25`.
- **Baseline:** `[x]` the formatter exists, the UI button is `[unverified]`.
- **Arabic and RTL:** The recap text is English in the function as read; an Arabic recap is a `proposal` and must keep numbers in order.

### SOC-2402 What a recap never contains

- **Parent / sub-features:** SOC-2401.
- **What it does:** The recap holds no identity or study content.
- **Rules and edge cases:**
  - 1. 1. The recap has no user id, device id, name or handle.
  - 2. 2. The recap has no deck name and no card text.
  - 3. 3. The recap has no link and no way to open the learner's data.
  - 4. 4. A guardian name is a game name and holds no learner data.
  - 5. 5. The input type has no field that could carry identity, which is the guard.
  - 6. 6. Adding a field to `ShareRunInput` needs a review note in the spec.
  - 7. 7. A scan test builds a recap from a run with a deck named Secret and asserts the word is absent.
  - 8. 8. The function never calls the network.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/arena/share.ts`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] No identity field exists in the input.
  - [ ] The scan test passes.
- **Test plan:** a deck-name scan test; a field-list test; a no-network test.
- **Sources:** `packages/core/src/arena/share.ts:10` and the header comment.
- **Baseline:** `[x]` holds by design, the scan test is `[unverified]`.
- **Arabic and RTL:** Not applicable beyond SOC-2401.

### SOC-2403 Honest wording of a recap

- **Parent / sub-features:** SOC-2401.
- **What it does:** A recap says it is practice and never claims proof.
- **Rules and edge cases:**
  - 1. 1. The text says practice run and self-reported.
  - 2. 2. The words verified, official and ranked are not used.
  - 3. 3. A recap does not compare the learner to others.
  - 4. 4. A recap does not say who the learner beat other than the guardian.
  - 5. 5. A pasted recap is plain text and cannot be checked by anyone, and the help says so.
  - 6. 6. A test scans the output for the three banned words.
  - 7. 7. A rank name is a personal practice tier, never a position among learners.
  - 8. 8. The practice rank is shown only if the player has one.
- **Data:** none.
- **API and events:** none.
- **UI:** a help line on the share action.
- **Repo placement:** `packages/core/src/arena/share.ts`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] Banned words are absent.
  - [ ] The help line is shown.
- **Test plan:** a banned-word test; a no-comparison test; a rank-optional test.
- **Sources:** `packages/core/src/arena/share.ts:25`.
- **Baseline:** `[x]` by design.
- **Arabic and RTL:** The help line is in both languages.

### SOC-2404 Personal bests

- **Parent / sub-features:** SOC-2401.
- **What it does:** The player sees their own records over their own runs.
- **Rules and edge cases:**
  - 1. 1. `personalBests` takes runs oldest first.
  - 2. 2. Five records come back: best score, best combo, best accuracy, fastest per card and longest win streak.
  - 3. 3. A tie keeps the earliest run, so a record is set once.
  - 4. 4. Best accuracy counts only runs of at least 8 rounds.
  - 5. 5. Fastest per card counts victories with timing only.
  - 6. 6. A record is null when no run qualifies.
  - 7. 7. Records compare the learner to themselves and never to others.
  - 8. 8. A test with a tie asserts the earlier run id, and a 7 round run asserts it is excluded from accuracy.
- **Data:** none stored, computed.
- **API and events:** none.
- **UI:** a records card.
- **Repo placement:** `packages/core/src/arena/share.ts`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] Ties keep the earliest.
  - [ ] Short runs are excluded from accuracy.
- **Test plan:** a tie test; a seven-round test; a null test.
- **Sources:** `packages/core/src/arena/share.ts:64` and `:67`.
- **Baseline:** `[x]` exists, ordering of input by callers is `[unverified]`.
- **Arabic and RTL:** Records show in the user's numerals.

### SOC-2405 A record that was beaten

- **Parent / sub-features:** SOC-2404.
- **What it does:** When a run sets a new record the player is told once and plainly.
- **Rules and edge cases:**
  - 1. 1. A new record is detected by comparing bests before and after the run.
  - 2. 2. The message names the record and the old and new values.
  - 3. 3. One message per run, listing every record that moved.
  - 4. 4. A first run sets no record message because nothing was beaten.
  - 5. 5. The message is in the result screen only, not a notification.
  - 6. 6. No reward, currency or badge is tied to a record here.
  - 7. 7. An undone or deleted run recomputes bests and no message is shown.
  - 8. 8. A test sets two records in one run and asserts one message with both.
- **Data:** none.
- **API and events:** none. Events: `arena.record.set` (`new`).
- **UI:** a record line on the result screen.
- **Repo placement:** `packages/core/src/arena/records.ts` (`new`).
- **Dependencies:** SOC-2404.
- **Acceptance:**
  - [ ] One message per run.
  - [ ] The first run sets none.
- **Test plan:** a two-record test; a first-run test; a deleted-run test.
- **Sources:** `packages/core/src/arena/share.ts:67`.
- **Baseline:** `[ ]` no before-and-after comparison found.
- **Arabic and RTL:** The line mirrors.

### SOC-2406 Copying and the clipboard

- **Parent / sub-features:** SOC-2401.
- **What it does:** Copying works on every surface and failure is stated.
- **Rules and edge cases:**
  - 1. 1. A copy puts exactly the recap text on the clipboard.
  - 2. 2. A success shows Copied for 2 seconds.
  - 3. 3. A refusal by the platform shows the text in a selectable box instead.
  - 4. 4. The copy does not clear or read the existing clipboard.
  - 5. 5. Nothing is logged about the content.
  - 6. 6. A copy is counted without content.
  - 7. 7. A keyboard user can reach the action.
  - 8. 8. A test mocks a refused clipboard and asserts the fallback box.
- **Data:** none.
- **API and events:** none. Events: `arena.recap.copied` (`new`).
- **UI:** a copy action and a fallback box.
- **Repo placement:** `apps/web/src/features/arena/share.tsx` (`new`).
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] A refusal shows a fallback.
  - [ ] The content is not logged.
- **Test plan:** a refused-clipboard test; a keyboard test; a no-log test.
- **Sources:** `packages/core/src/arena/share.ts:25`.
- **Baseline:** `[ ]` UI not found.
- **Arabic and RTL:** The fallback box sets direction by its first letter.
