# 17.44 Capture confirmation and undo

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover what the user sees after capturing and how to undo. Core capture is 17.1 to 17.16.

### ORB-001 Confirmation toast and badge
- **Parent / sub-features:** ORB-000 confirmation. Children ORB-002 to ORB-008.
- **What it does:** After capture a short confirmation shows the destination and an undo action.
- **Rules and edge cases:**
  1. Toast 5 seconds at least (proposal).
  2. Text names the destination.
  3. Undo in the toast.
  4. Screen reader announces once.
  5. Badge shows inbox count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/toast.ts` (new), tests `packages/core/tests/toast.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] Toast has undo.
  - [ ] Announced once.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-002 Undo window
- **Parent / sub-features:** ORB-001.
- **What it does:** Undo deletes the capture and its media if nothing else uses it.
- **Rules and edge cases:**
  1. Window 30 seconds in the toast, longer from inbox trash.
  2. Edited captures ask first.
  3. Linked items warn.
  4. Media removed after window.
  5. Result stated.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Undo removes capture.
  - [ ] Linked warns.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-003 Inbox trash and restore
- **Parent / sub-features:** ORB-001.
- **What it does:** Deleted captures stay 30 days in a trash list.
- **Rules and edge cases:**
  1. Restore and delete forever.
  2. Count and age shown.
  3. Auto purge after 30 days (proposal).
  4. Media purge with it.
  5. Search excludes trash.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/trash.ts` (new), tests `packages/core/tests/trash.test.ts` (new)
- **Dependencies:** ORB-002
- **Acceptance:**
  - [ ] Restore works.
  - [ ] Purge after 30 days.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-004 Silent capture mode
- **Parent / sub-features:** ORB-001.
- **What it does:** A setting reduces confirmations for quick repeat capture.
- **Rules and edge cases:**
  1. Off by default.
  2. Only a haptic or short sound.
  3. Never silent on errors.
  4. Visible badge still updates.
  5. Per device.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/silent.ts` (new), tests `packages/core/tests/silent.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Errors still show.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-005 Capture receipts for long items
- **Parent / sub-features:** ORB-001.
- **What it does:** Large items show progress and a final receipt.
- **Rules and edge cases:**
  1. Receipt has size and time.
  2. Failure receipt has reason.
  3. Kept in activity list.
  4. Cleared after 14 days.
  5. Link to item.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/receipt.ts` (new), tests `packages/core/tests/receipt.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] Receipt shows size.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-006 Wrong destination fix
- **Parent / sub-features:** ORB-001.
- **What it does:** One tap moves a just captured item to another course or tag.
- **Rules and edge cases:**
  1. Move action in the toast and item.
  2. Recent destinations first.
  3. Keeps capture time.
  4. Undo of move.
  5. Audit entry.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/confirm/move.ts` (new), tests `packages/core/tests/move.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Move keeps time.
  - [ ] Undo works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-007 Accessibility of confirmations
- **Parent / sub-features:** ORB-001.
- **What it does:** The capture confirmation is a toast; this entry fixes what the real toast does and what must change so a confirmation with an Undo action is usable by keyboard and screen reader users.
- **Rules and edge cases:**
  1. Verified in `ToastProvider`: the live region has `aria-live="polite"` and `aria-atomic="false"`; each toast is `role="alert"` for tone `danger` and `role="status"` otherwise; the default duration is 4200 ms; the dismiss button is an `IconButton` named 'Dismiss notification'; at most 4 toasts show; exit takes 180 ms.
  2. Verified gap: a toast carries only `title`, `description`, `tone` and `durationMs`; there is no action button, so 'Undo' (ORB-001) cannot exist yet; add `action {label, onSelect}` (proposal), rendered as a `Button` of 44 px before the dismiss button.
  3. Verified gap: the timer is not paused on hover or focus (a bare `setTimeout`), which fails WCAG 2.2.1 for a toast with an action; rule: a toast with an action lasts at least 10000 ms (proposal), pauses while the pointer is over it or focus is inside it, and restarts at 4000 ms after leaving.
  4. Rule: a success confirmation without an action may keep 4200 ms; a danger confirmation does not auto dismiss.
  5. Rule: the toast never takes focus; a keyboard shortcut, Alt+Z (proposal), runs Undo for the newest toast with an action, so keyboard users can reach it without tabbing through the page.
  6. Rule: the announcement text is 'Saved to Inbox. Undo available.' so the action is known to screen readers; the toast keeps the same words after a language switch.
  7. Rule: with `prefers-reduced-motion` the enter and exit animations are removed; verified the enter uses `animate-fade-in-up` and exit a 180 ms transition, so reduced motion must override both.
  8. Rule: when 4 toasts are already shown the oldest with an action is not dropped silently; its Undo moves to the capture list (proposal).
- **Data:** Proposed toast record `{id, title, description?, tone, durationMs, action?: {label, shortcut?}}`; the existing fields are verified.
- **API and events:** `toast({title, action})` returns the id; event `capture.undo_used {captureId, viaShortcut}`.
- **UI:** Toast at the bottom end above the phone tab bar (verified offset `4.5rem` plus the safe area inset); Undo button, then dismiss; paused state shown by a stopped progress bar.
- **Repo placement:** `packages/core/src/confirm/a11y.ts` (new), tests `packages/core/tests/a11y.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] A confirmation with Undo stays at least 10000 ms and does not expire while hovered or focused.
  - [ ] The announcement contains the word Undo.
  - [ ] Pressing Alt+Z with the toast shown undoes the newest capture.
  - [ ] Focus stays where it was when the toast appears.
  - [ ] Reduced motion removes both animations.
  - [ ] Five captures in a row keep 4 toasts and the oldest Undo is still reachable from the capture list.
- **Test plan:** Named cases: `toast_polite_status_role` (existing behavior), `toast_danger_alert_role`, `toast_action_min_10s` (expected fail until built), `toast_pause_on_hover`, `toast_pause_on_focus_within`, `toast_does_not_steal_focus`, `alt_z_runs_undo`, `reduced_motion_no_animation`, `fifth_toast_undo_moves_to_list`. Fake clock advances: 4199, 4200, 9999, 10000 ms.
- **Sources:** `apps/web/src/ui/Toast.tsx` (read in full) and our design.
- **Baseline:** `[~]` the toast exists with live region, roles, 4200 ms default and cap 4 (`apps/web/src/ui/Toast.tsx`, verified); action button, pause, shortcut and reduced motion override are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### ORB-008 Confirmation copy list
- **Parent / sub-features:** ORB-001.
- **What it does:** One copy file holds every capture confirmation text in English and Arabic, with a test that no text is missing or reused for different meanings.
- **Rules and edge cases:**
  1. Verified: toast text is passed as plain strings at call sites through `useToast().toast(string | {title, description, tone})`, so copy is scattered in components today and is not translated.
  2. Rule: all capture texts live in one file `packages/core/src/capture/copy.ts` as `{id: {en, ar}}` and call sites use ids.
  3. Rule: each text is a full sentence of at most 60 characters (title) and 120 (description); no text is only 'Done'.
  4. Rule: placeholders are named, for example `{count}` and `{destination}`; Arabic plurals use the six forms (zero, one, two, few, many, other) as proposal.
  5. Rule: a text does not use a long dash; the tone is calm.
  6. Required ids: `saved_inbox`, `saved_course`, `undo_done`, `undo_expired`, `moved_destination`, `queued_offline`, `sync_failed_retry`, `import_done_count`, `import_undone`, `trash_restored`.
  7. Rule: the same meaning never has two ids and one id never serves two meanings.
- **Data:** Copy map `{id: {en, ar, maxLen}}` (proposal).
- **API and events:** Function `t(id, params)` (new).
- **UI:** No screen; a review table in the docs build.
- **Repo placement:** `packages/core/src/confirm/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] All 10 ids have both languages.
  - [ ] No English title is longer than 60 characters.
  - [ ] A grep finds no raw string toast in capture code.
  - [ ] Arabic counts of 1, 2, 3, 11 and 100 pick different forms.
- **Test plan:** Named cases: `copy_all_ids_have_en_and_ar`, `copy_max_length`, `copy_no_long_dash`, `copy_placeholders_match_between_languages`, `copy_ar_plural_1_2_3_11_100`, `no_raw_toast_strings_in_capture` (grep). Inputs: ids and counts; outputs: strings.
- **Sources:** `apps/web/src/ui/Toast.tsx` (read in full) and our design.
- **Baseline:** `[ ]` no copy file exists; toast call sites use plain strings (verified in `apps/web/src/ui/Toast.tsx` API).
- **Arabic and RTL:** no direction-specific behavior.

