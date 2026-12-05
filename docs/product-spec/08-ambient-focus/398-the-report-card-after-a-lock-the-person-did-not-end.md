# 08.398 Ambient focus: the report card after a lock the person did not end

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The card is `MaxFocusReportCard` in `apps/web/src/components/MaxFocusReportCard.tsx`, mounted at `apps/web/app/focus/page.tsx` line 1292. Its native source is `focus_session_release` in `apps/native/src-tauri/src/focus.rs`. The history list is AMB-39700, and the exit by PIN is AMB-39500.

### AMB-39800 Four endings, two of them silent

- **Parent / sub-features:** child of AMB-900, children AMB-39800.1 (the reasons), AMB-39800.2 (the card), AMB-39800.3 (limits)
- **What it does:** Records that the native release can name five reasons while the card answers to two, and sets what the person sees for the rest.
- **Rules and edge cases:**
  - 1. The reasons the native side accepts are timer, pin, battery, failure and tamper, as `is_session_unlock_reason` checks.
  - 2. A timer end shows "Session complete" and a battery end shows "Session ended early, low battery", as the card does now.
  - 3. A failure or tamper release shows a card that says the lock was let go because the app could not be trusted to hold it, with no blame.
  - 4. A PIN exit shows no card, because the exit flow is the closure, as the file comment says.
  - 5. The failure card says the block may not have been counted in full, and that the history has the record.
  - 6. The card reads the reason from the event and never guesses one.
  - 7. A test sends a failure reason and finds a card with the failure words.
- **Data:** the release event payload.
- **API and events:** `max-focus://released` and `lh:max-focus-report`.
- **UI:** the focus page card; states: timer, battery, failure, tamper.
- **Repo placement:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Dependencies:** AMB-39700.
- **Acceptance:**
  - [ ] Timer and battery cards kept.
  - [ ] Failure card added.
  - [ ] Tamper card added.
  - [ ] PIN shows none.
  - [ ] Reason never guessed.
- **Test plan:** component test (each reason through the window event), manual script (release with each reason from the native shell).
- **Sources:** `apps/web/src/components/MaxFocusReportCard.tsx`, `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` `focus_session_release` refuses a reason outside the five and emits the event, and the card draws timer and battery; `[ ]` both listeners keep a report only when the reason is `timer` or `battery`, so a failure or tamper release shows nothing, at commit 37105ab.
- **Arabic and RTL:** The card text is translated and the icon sits on the start side.

### AMB-39801 A duration the native event cannot supply

- **Parent / sub-features:** child of AMB-39800, children AMB-39801.1 (the payload), AMB-39801.2 (the words), AMB-39801.3 (limits)
- **What it does:** Records that the native event carries a reason and a session id and no times, and sets how the minutes are found.
- **Rules and edge cases:**
  - 1. The payload from the shell is `reason` and `sessionId`, as the Rust code builds it.
  - 2. The card looks up the session by its id in the history route and reads the start, the end and the planned minutes.
  - 3. When the lookup fails the card uses the line with no minutes, as it does now.
  - 4. The minutes are `Math.round` of the span, one minute reads "minute" and not "minutes", as the code has it.
  - 5. A negative or unreadable span gives no minutes.
  - 6. A native session id is a string and the history row id is a number, so the lookup states how they match.
  - 7. A test releases with a session id and finds the minutes from the history row.
- **Data:** the session row.
- **API and events:** `GET /api/focus/max/history`.
- **UI:** the card words; states: with minutes, without.
- **Repo placement:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Dependencies:** AMB-39800.
- **Acceptance:**
  - [ ] Lookup by session id.
  - [ ] Fallback line kept.
  - [ ] One minute worded right.
  - [ ] Bad span gives none.
  - [ ] Id match stated.
- **Test plan:** unit (`reportDurationMinutes` with a negative and a one minute span), component test (a release with and without a lookup).
- **Sources:** `apps/web/src/components/MaxFocusReportCard.tsx`, `apps/native/src-tauri/src/focus.rs`.
- **Baseline:** `[x]` `reportDurationMinutes` returns null for missing or negative spans and rounds minutes, and the Rust emit holds `reason` and `sessionId` only; `[ ]` the native path in the card sets the report with the reason and id and no times, so the minutes line never shows from the shell, at commit 37105ab.
- **Arabic and RTL:** The count word follows the plural rules of the language.

### AMB-39802 Nothing on the web sends the window event

- **Parent / sub-features:** child of AMB-39800, children AMB-39802.1 (the sender), AMB-39802.2 (the host), AMB-39802.3 (limits)
- **What it does:** Records that only the native shell feeds the card, and sets what a web only person gets.
- **Rules and edge cases:**
  - 1. The web session machine sends `lh:max-focus-report` at the end of a max block with the reason, the id and the times it already holds.
  - 2. A web only person gets the same card as a person in the shell.
  - 3. The sender fires once per session id, so a repeat does not draw a second card.
  - 4. The card comment names the history handler as the future sender, and the spec makes it the sender now.
  - 5. A reload during a block does not lose the card, because the page reads the last ended session on mount.
  - 6. A block that ended while the page was closed shows its card once on the next open.
  - 7. A test ends a web block and finds the card.
- **Data:** the session row.
- **API and events:** `lh:max-focus-report`.
- **UI:** the focus page card.
- **Repo placement:** `apps/web/app/focus/page.tsx` and `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Dependencies:** AMB-39801.
- **Acceptance:**
  - [ ] Web block sends the event.
  - [ ] Same card on both hosts.
  - [ ] Once per session.
  - [ ] Reload keeps the card.
  - [ ] Closed-page end shown once.
- **Test plan:** component test (dispatch the event twice), manual script (end a block in the browser and reload).
- **Sources:** `apps/web/src/components/MaxFocusReportCard.tsx`, `apps/web/tests/max-focus-report-card.test.ts`.
- **Baseline:** `[x]` the card listens for `lh:max-focus-report` and the event name is checked by a test in `max-focus-report-card.test.ts`; `[ ]` a search of `apps` and `packages` found the event name only in that component and that test, so no code sends it, and the file comment says the future history handler will, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-39803 First wins, and what the code does

- **Parent / sub-features:** child of AMB-39800, children AMB-39803.1 (the rule), AMB-39803.2 (the dismiss), AMB-39803.3 (limits)
- **What it does:** Records that the file comment says the first report wins until dismissed while the code keeps the last, and sets one rule.
- **Rules and edge cases:**
  - 1. A second report while one is shown is ignored until the first is dismissed, as the comment says.
  - 2. The code today calls `setReport` on every valid event, so the last report replaces the first.
  - 3. The native event and the window event for one session draw one card, matched by session id.
  - 4. The card has two dismiss controls, a close button and a "Done" button, and both clear it.
  - 5. Dismiss is not saved, and a reload brings back no card.
  - 6. The close button is 36 pixels and 44 on a coarse pointer, as the classes set.
  - 7. A test sends two reports and finds the first one on screen.
- **Data:** none stored.
- **API and events:** none new.
- **UI:** the card; states: shown, replaced, dismissed.
- **Repo placement:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Dependencies:** AMB-39802.
- **Acceptance:**
  - [ ] First wins.
  - [ ] One card per session.
  - [ ] Two dismiss controls work.
  - [ ] Dismiss not saved.
  - [ ] Touch target 44.
- **Test plan:** component test (two events in a row), manual script (release twice).
- **Sources:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Baseline:** `[x]` the close button and the "Done" button both call `setReport(null)` and the close button has the coarse pointer size classes; `[ ]` both listeners call `setReport(detail)` with no check for an existing report, against the comment's "first-wins until dismissal", at commit 37105ab.
- **Arabic and RTL:** The close button sits on the end side, as `right-2` places it only for left to right, so it needs a logical property.

### AMB-39804 Limits of the report card

- **Parent / sub-features:** child of AMB-39800, children AMB-39804.1 (the limits), AMB-39804.2 (the words), AMB-39804.3 (checks)
- **What it does:** Holds the limits and the honest words of the card.
- **Rules and edge cases:**
  - 1. The battery line says "Your progress is saved", and the card only says so when the session row shows it was written.
  - 2. The timer line says the person "stayed for the full" time, and the card says so only for a timer end.
  - 3. The card has no confetti and no coins, as the file comment says, because that is another moment.
  - 4. The card is a status region with a label, so a reader announces it once.
  - 5. A card never covers the timer or the controls of a running block.
  - 6. The card adds no streak, score or comparison.
  - 7. A test ends by battery and finds the progress line only when the row exists.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the card words.
- **Repo placement:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Dependencies:** AMB-39801.
- **Acceptance:**
  - [ ] Saved line checked.
  - [ ] Full time only for timer.
  - [ ] No confetti or coins.
  - [ ] Announced once.
  - [ ] No streaks.
- **Test plan:** component test (battery with and without a row), manual script (read the card with a screen reader).
- **Sources:** `apps/web/src/components/MaxFocusReportCard.tsx`.
- **Baseline:** `[x]` the section has `role="status"` and the label "Max Focus session ended", and the card holds no confetti or coin code; `[ ]` the battery text says progress is saved with no check, at commit 37105ab.
- **Arabic and RTL:** The words are translated.
