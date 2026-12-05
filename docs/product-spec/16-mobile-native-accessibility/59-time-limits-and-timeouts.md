# 16.59 Time limits and timeouts

**Status:** reachable - `apps/web/src/ui/OfflineBanner.tsx` exists and the import graph reaches it; `packages/core/tests/privacy-lock.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover sessions, toasts and timers so users get enough time. Core accessibility is 16.1.

### TMP-001 Time limit inventory

- **Parent / sub-features:** TMP-000 time limits. Children TMP-002 to TMP-008.
- **What it does:** One table lists every timeout in the app with its value and extension rule.
- **Rules and edge cases:**
  1. Session, toast, undo, auth code, auto lock.
  2. Each can be extended or turned off where safe.
  3. Minimum 20 seconds warning (proposal).
  4. Review each release.
  5. Table in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/inventory.ts` (new), tests `packages/core/tests/inventory.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] Each timeout has a rule.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[~]` the table is now owned by `packages/core/src/time/inventory.ts` (verified by running, 4 cases in `packages/core/tests/inventory.test.ts`): `TIMEOUTS` holds one row per limit (the session, a toast, undo, the auth code and the auto lock) with its value, whether it can be extended, whether it can be turned off and the warning it gives; `shortWarningIds` is empty because the twenty second floor is checked over the table rather than remembered; and `adjustableTimeouts` is what a settings screen lists. Still open: the table is not shown in a screen, and the per release review is not automated.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-002 Session expiry warnings

- **Parent / sub-features:** TMP-001.
- **What it does:** A warning shows before the session ends with a chance to continue.
- **Rules and edge cases:**
  1. Warn 2 minutes before (proposal).
  2. Continue by key.
  3. Draft kept.
  4. Announced assertively.
  5. Sign in returns to the same place.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/session.ts` (new), tests `packages/core/tests/session.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Draft kept on expiry.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the decisions are now owned by `packages/core/src/time/session.ts` (verified by running, 10 cases in `packages/core/tests/session.test.ts`): `warningAtMs` puts the warning two minutes before the end, half way through a session shorter than four minutes, and at the start of one shorter than `MIN_WARNING_MS` (20 s); `sessionWarning` says whether it shows and how long is left; `continueSession` moves the end out by the session's own length; `isContinueKey` accepts Enter and Space; `expiryPlan` keeps a non-empty draft and remembers the page; `restoreAfterSignIn` only returns a path that is local; and `sessionWarningMessage`/`sessionExpiredMessage` are announced assertively, with the wording in `packages/core/src/i18n/catalogs/lanes/a16-time-limits.ts` in English and Arabic. Still open: nothing calls it, so no session warns, nothing continues by key and no draft is restored on a real expiry.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-003 Toast and banner timing

- **Parent / sub-features:** TMP-001.
- **What it does:** Toasts stay until read time passes and pause on focus or hover.
- **Rules and edge cases:**
  1. Time scales with text length.
  2. Pause on focus.
  3. Dismiss key.
  4. Errors persist.
  5. Setting for longer times.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/toasts.ts` (new), tests `packages/core/tests/toasts.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Pause on focus works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the timing decisions are now owned by `packages/core/src/time/toasts.ts` (verified by running, 9 cases in `packages/core/tests/toasts.test.ts`): `toastTiming` sizes the time from the text through `readTimeMs` at a reading pace, clamps it between `TOAST_MIN_MS` (4 s) and `TOAST_MAX_MS` (15 s), multiplies it by `LONGER_FACTOR` for a reader who asked for longer times, and gives a `danger` toast no timer at all so an error persists; `pauseToast`/`resumeToast` count holds so focus and hover hold it and one ending does not restart the clock under the other; `elapseToast` never ages a held toast; and `isDismissKey` is Escape. The existing toast owner `apps/web/src/ui/Toast.tsx` still uses one fixed 4200 ms for every toast, does not pause on focus or hover, and times an error out like anything else, so the rules are built and not yet wired. Still open: the longer-times setting, and the component calling this module.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-004 Auto lock and privacy timeout

- **Parent / sub-features:** TMP-001.
- **What it does:** App lock timeout is a user choice with clear options.
- **Rules and edge cases:**
  1. Options 1, 5, 15 minutes and never.
  2. Never has a note.
  3. Biometric fallback.
  4. Does not lose drafts.
  5. Per device.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/lock.ts` (new), tests `packages/core/tests/lock.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Draft survives lock.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[~]` the delay choice is owned by `packages/core/src/privacy/lock.ts`, the same module as LKS-001 (verified by running, 9 cases in `packages/core/tests/privacy-lock.test.ts`): the options are one, five and fifteen minutes plus immediately, off and never; `delayNote` explains what "never" means; `authRoute` falls back to the platform passcode when the biometric prompt fails; `lockState` keeps the draft whether or not the lock shows; and `LOCK_SETTING_SCOPE` keeps the choice per device. Still open: no setting screen shows the options or the note.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-005 Timed one time codes

- **Parent / sub-features:** TMP-001.
- **What it does:** Codes show remaining time and allow resend without losing the form.
- **Rules and edge cases:**
  1. Countdown in text.
  2. Resend after 30 seconds.
  3. Paste works.
  4. Screen reader updates sparse.
  5. Longer window option.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/codes.ts` (new), tests `packages/core/tests/codes.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Resend keeps form.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the timing is now owned by `packages/core/src/time/codes.ts` (verified by running, 5 cases in `packages/core/tests/codes.test.ts`): `codeCountdown` is the countdown as text, `canResend` opens after `CODE_RESEND_AFTER_MS` (30 s), `cleanPastedCode` keeps a pasted code that arrived with spaces, dashes or the words around it and `isCompleteCode` says when it is whole, `shouldAnnounceCountdown` keeps screen reader updates to once every `CODE_ANNOUNCE_EVERY_MS` (30 s) and always in the last ten seconds, and `codeWindow` offers the longer window. Still open: no code screen calls it, and the resend that keeps the form is a screen change.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-006 Timed exam and quiz modes

- **Parent / sub-features:** TMP-001.
- **What it does:** Timed study modes allow extra time settings per user.
- **Rules and edge cases:**
  1. Multiplier 1x to 2x.
  2. Saved per course.
  3. Shown in text.
  4. Pause allowed in practice mode.
  5. No penalty text.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/exam.ts` (new), tests `packages/core/tests/exam.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Multiplier applied.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-007 Animations and auto advance

- **Parent / sub-features:** TMP-001.
- **What it does:** Carousels and auto advancing content can be paused.
- **Rules and edge cases:**
  1. Pause control.
  2. No auto advance by default.
  3. Stop on focus.
  4. Reduced motion.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/time/auto.ts` (new), tests `packages/core/tests/auto.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Pause works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TMP-008 Timeout tests

- **Parent / sub-features:** TMP-001.
- **What it does:** Fake clock tests for every row of the TMP-001 table, starting with the two real timers that exist today: the toast and the exit transition.
- **Rules and edge cases:**
  1. Verified in `ToastProvider`: the default `durationMs` is 4200; a value of 0 or less never auto dismisses; the exit plays 180 ms before the item is removed; at most 4 toasts are kept (`prev.slice(-3)` plus the new one), so a fifth toast drops the oldest.
  2. Verified: the timer is a bare `setTimeout` that is not paused on hover or focus and is never cleared; TMP-003 requires pause, so the test for pause is expected to fail until the provider changes, and is marked as such.
  3. Use a fake clock (`vi.useFakeTimers`) so no test waits in real time; every test advances by exact milliseconds.
  4. Each row of TMP-001 gets one test at its value minus 1 ms (still present) and at its value (gone or warned).
  5. Warning timing: the session warning of TMP-002 shows at the configured lead time, at least 60 seconds before expiry (proposal), and Continue resets the full timer.
  6. Draft safety: expiry never discards an unsaved draft; the test types text, expires the session and expects the draft in storage.
- **Data:** Fixture `timeouts.json`: rows `{id, valueMs, extendable, warnLeadMs}`; seeded: toast 4200, toast exit 180, toast cap 4 (verified), session and lock values from TMP-001 (proposal).
- **API and events:** Test helper `advance(ms)` wrapping the fake clock; no runtime API.
- **UI:** Test only; toasts and the warning dialog are rendered with the screen reader spy.
- **Repo placement:** `packages/core/src/time/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TMP-001
- **Acceptance:**
  - [ ] Toast with default duration exists at 4199 ms and is leaving at 4200 ms; it is removed at 4380 ms.
  - [ ] A toast with durationMs 0 is still present after 60000 ms.
  - [ ] Five toasts in a row leave exactly 4, the oldest dropped.
  - [ ] The pause on hover test exists and is marked expected failure with a link to TMP-003.
  - [ ] The session warning appears at expiry minus lead and Continue resets it.
  - [ ] An unsaved draft survives expiry.
- **Test plan:** Named cases: `toast_default_4200_boundary`, `toast_exit_180ms`, `toast_zero_never_dismisses`, `toast_cap_4_drops_oldest`, `toast_pause_on_hover_expected_fail`, `session_warning_lead_time`, `continue_resets_timer`, `draft_survives_expiry`, `every_tmp001_row_has_a_test`. Inputs are in ms; outputs are presence in the live region.
- **Sources:** `apps/web/src/ui/Toast.tsx` and `apps/web/src/ui/OfflineBanner.tsx` (read).
- **Baseline:** `[~]` toast timing exists (4200 ms, 180 ms exit, cap 4, `apps/web/src/ui/Toast.tsx`, verified); no timeout tests exist; pause, session and lock rows are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
