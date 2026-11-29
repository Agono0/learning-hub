# 18.70 Idle handling for reading sessions

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover idle classification and its use in reading sessions, grounded in `packages/core/src/tasks/idle.ts`, `packages/core/tests/tasks-idle.test.ts` and `apps/native/src-tauri/src/idle.rs` (read). Core reading is 18.4.

### IDG-001 Idle gap classification
- **Parent / sub-features:** IDG-000 idle handling. Children IDG-002, IDG-003.
- **What it does:** The idle rules for task time tracking already exist as pure math; reading sessions reuse them instead of inventing a second timer rule.
- **Rules and edge cases:**
  1. Verified in `classifyIdle(idleMs, thresholds?, {maxFocusActive?})` (`packages/core/src/tasks/idle.ts`): below `ignoreMs` (default 120000 ms, 2 minutes) the verdict is `active` and nothing is prompted; from `ignoreMs` up to below `discardMs` (default 600000 ms, 10 minutes) the verdict is `suggest-break` and nothing is subtracted; at or above `discardMs` the verdict is `suggest-discard` and `subtractMs` is `min(idle, discardMs)`.
  2. Verified: `discardMs` must be at least 60000 ms and `ignoreMs` at least 0; thresholds are validated by a schema; negative idle input clamps to 0; fractions are floored.
  3. Verified: with Max Focus active the verdict is `active` with `suppressedBy: 'max-focus'` whatever the idle time.
  4. Verified `applyIdleSubtraction(trackedMs, classification, action)`: only the action `discard` subtracts, `assign` and `break` keep the time, and the result never goes below zero.
  5. Worked values: idle 119999 gives active; 120000 gives suggest-break; 599999 gives suggest-break; 600000 gives suggest-discard with subtract 600000; 8 hours idle gives suggest-discard with subtract 600000 (the cap protects the day); tracked 300000 minus a discard of 600000 gives 0.
  6. Rule: a prompt is never shown without both choices visible and a third, 'Keep the time'; the default focused button is Keep, so Enter never discards.
  7. Rule: the prompt states the length in words ('You were away for 12 minutes').
- **Data:** No data. Types `IdleClassification {verdict, idleMs, subtractMs, suppressedBy}` (verified).
- **API and events:** Functions `classifyIdle`, `applyIdleSubtraction` (exist).
- **UI:** A dialog with the sentence, the three buttons and focus on Keep the time.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/idle.ts (exists).ts` (new), tests `packages/core/tests/idle.ts (exists).test.ts` (new)
- **Dependencies:** FCL-001
- **Acceptance:**
  - [ ] The five worked values give the listed verdicts and subtractions.
  - [ ] Max Focus gives active with the reason.
  - [ ] Enter on the dialog keeps the time.
  - [ ] The dialog states the gap in minutes.
  - [ ] Subtraction never goes below zero.
- **Test plan:** Existing tests in `packages/core/src/tasks/idle.ts`, `packages/core/tests/tasks-idle.test.ts` and `apps/native/src-tauri/src/idle.rs` (read) ('jitter under the ignore threshold stays active', 'mid-length idle suggests a break', 'at/over the discard threshold suggests discarding the gap', 'a forgotten-overnight gap cannot wipe the whole day (cap)', 'negative input clamps to zero', 'Max Focus suppresses the gate', 'thresholds are configurable and validated', 'discard subtracts the capped gap', 'assign keeps the time', 'break keeps the time and never subtracts'). New: `boundary_119999_vs_120000`, `boundary_599999_vs_600000`, `dialog_default_focus_keep`, `dialog_states_minutes`.
- **Sources:** `packages/core/src/tasks/idle.ts`, `packages/core/tests/tasks-idle.test.ts` and `apps/native/src-tauri/src/idle.rs` (read).
- **Baseline:** `[x]` the classification math exists with ten tests (`packages/core/src/tasks/idle.ts`, verified). The dialog defaults and wording are `[ ]`.
- **Arabic and RTL:** Dialog wording exists in both languages.

### IDG-002 Where idle time comes from
- **Parent / sub-features:** IDG-001.
- **What it does:** Each platform supplies idle time differently; the reading session must work when no reader exists.
- **Rules and edge cases:**
  1. Verified in `apps/native/src-tauri/src/idle.rs`: the Tauri command `system_idle_ms` returns `{idle_ms, available}`; on Windows it reads `GetLastInputInfo` and `GetTickCount` through a self contained extern binding with a wrapping subtract (the counter wraps about every 49.7 days), and has one second resolution (the value is seconds times 1000).
  2. Verified: on every other desktop platform it returns `available: false` and `idle_ms: 0`, and the web view hides the dialog.
  3. Rule: when `available` is false the reading session uses its own signal: the time since the last scroll, key, pointer or touch event on the reader, and page visibility (hidden counts as idle after 10 seconds, proposal).
  4. Rule: the in page signal measures reader activity only, so reading on a second screen without touching the page looks idle; the dialog therefore only suggests, never discards by itself.
  5. Rule: on mobile no OS idle is read; only the in page signal and visibility are used.
  6. Gap: macOS and Linux have no idle reader; proposal for later: macOS `CGEventSourceSecondsSinceLastEventType` and Linux through the screensaver idle service; both unverified and not planned for v1.
  7. Rule: a failed read (`available` false at any time) is treated as 'unknown' and falls back to the in page signal, never as zero idle.
- **Data:** Command result `{idle_ms, available}` (verified).
- **API and events:** Tauri command `system_idle_ms`; in page events `scroll`, `keydown`, `pointerdown`, `touchstart`, `visibilitychange`.
- **UI:** No visible UI except the dialog of IDG-001.
- **Repo placement:** `packages/core/src/apps/native/src-tauri/src/idle.rs (exists), reader activity tracker (new).ts` (new), tests `packages/core/tests/idle.rs (exists), reader activity tracker (new).test.ts` (new)
- **Dependencies:** IDG-001
- **Acceptance:**
  - [ ] On Windows the command returns available true and a multiple of 1000 ms.
  - [ ] On other platforms it returns available false and the web view falls back to the in page signal.
  - [ ] A hidden page counts as idle after 10 seconds.
  - [ ] An unavailable read never counts as zero idle.
- **Test plan:** Tests: Rust unit for the wrapping subtract (`wrapping_sub` across the 4294967295 to 0 boundary gives a small positive number) (new); web: `unavailable_falls_back_to_page_signal`, `hidden_10s_counts_idle`, `second_screen_reading_only_suggests`. Existing core tests cover classification only.
- **Sources:** `apps/native/src-tauri/src/idle.rs` (read in full).
- **Baseline:** `[~]` the Windows reader and the unavailable result exist (`apps/native/src-tauri/src/idle.rs`, verified). The in page signal, other platforms and visibility rule are `[ ]`.
- **Arabic and RTL:** No direction handling.

### IDG-003 Reading session idle rule
- **Parent / sub-features:** IDG-001, IDG-002, FCL-001.
- **What it does:** The reading session counts active time with the same two thresholds, so the numbers in the task timer and the reading timer agree.
- **Rules and edge cases:**
  1. Rule: the reading session reuses `classifyIdle` with the defaults `ignoreMs` 120000 and `discardMs` 600000, which also match the 2 minute idle proposal in FCL-001; there is no separate reading idle constant.
  2. Rule: a gap below 2 minutes counts as reading time; a gap from 2 to under 10 minutes asks 'Were you still reading?' with Keep, Take a break and Discard; a gap of 10 minutes or more asks the same question with Discard first suggested.
  3. Rule: Keep adds the gap to the session, Break ends the session at the last activity time, Discard removes up to 10 minutes (the cap), exactly as `applyIdleSubtraction` does.
  4. Rule: the question appears when the user returns (next activity), never as a notification while away.
  5. Rule: it never appears in focus mode (RCH-001) or exam mode; in focus mode the session counts only visible time.
  6. Rule: a reading session with no answer to the question for 30 minutes ends itself at the last activity and says so in the session list.
  7. Rule: the session summary shows 'Counted 42 min, removed 10 min' in words so the user sees what was subtracted.
- **Data:** Session record `{docId, startedAt, endedAt, countedMs, removedMs}` (proposal).
- **API and events:** Function reuse `classifyIdle`, `applyIdleSubtraction`; events `reading.idle_prompted {verdict}`, `reading.idle_answered {action}`.
- **UI:** The question dialog of IDG-001 and a session summary line.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/idle.ts (exists), reading session module (new).ts` (new), tests `packages/core/tests/idle.ts (exists), reading session module (new).test.ts` (new)
- **Dependencies:** IDG-001, FCL-001, RCH-001
- **Acceptance:**
  - [ ] A 1 minute gap is counted and asks nothing.
  - [ ] A 5 minute gap asks and Keep adds 5 minutes.
  - [ ] A 12 minute gap with Discard removes exactly 10 minutes and the summary says so.
  - [ ] Focus mode shows no question.
  - [ ] A session left unanswered for 30 minutes ends at the last activity.
- **Test plan:** Tests (new, in `packages/core/tests/reading-session.test.ts`): `gap_1m_counted_no_prompt`, `gap_5m_keep_adds_5m`, `gap_12m_discard_removes_10m`, `focus_mode_no_prompt`, `unanswered_30m_ends_at_last_activity`, `summary_words_counted_and_removed`. Classification itself is covered by `packages/core/tests/tasks-idle.test.ts` (read).
- **Sources:** `packages/core/src/tasks/idle.ts`, `packages/core/tests/tasks-idle.test.ts` and `apps/native/src-tauri/src/idle.rs` (read).
- **Baseline:** `[~]` the math exists for tasks (`packages/core/src/tasks/idle.ts`, verified). Reading session use, prompts and summary are `[ ]`.
- **Arabic and RTL:** Question and summary wording exist in Arabic.
