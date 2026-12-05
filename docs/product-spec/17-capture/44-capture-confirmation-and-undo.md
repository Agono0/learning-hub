# 17.44 Capture confirmation and undo

**Status:** reachable - `apps/web/src/platform/update-progress.ts` exists and the import graph reaches it; `apps/web/tests/update-progress.test.ts` imports it; not driven in a browser.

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
- **What it does:** A receipt for long captures: progress while a big item saves and one final line with size, time and result. No upload progress exists in the app today, so the receipt is built from the timings the client already knows.
- **Rules and edge cases:**
  1. Verified: the only real progress source in the web app is the update downloader (`progressRatio` clamps downloaded over total to 0..1 and returns 0 when total is 0 or not finite); capture saves send one request and have no progress events, so a bar is shown only for items over 1 MiB, where the client can read upload progress; below that the toast just says 'Saved'.
  2. Verified `Toast.tsx`: default 4200 ms, at most 4 toasts, polite live region, `role='alert'` for danger, no action button; a receipt therefore cannot live in a toast and lives in the activity list.
  3. Rule: a receipt row has `{id, itemId|null, kind, bytes, ms, result 'saved'|'failed', reason|null, at}`; text example 'Saved, 4.2 MB, 3 s'.
  4. Rule: failure receipts keep the fixed reason code from the capture failure list (SNB-006) and one sentence; Retry is on the row.
  5. Rule: the activity list keeps receipts 14 days, then removes them on the next open; the list is device local and never synced (proposal).
  6. Rule: at most 200 receipts are kept; the 201st removes the oldest.
  7. Rule: the row links to the item when `itemId` still exists; if the item was deleted the link is replaced by 'Item removed'.
  8. Rule: sizes use MB with one decimal over 1 MiB and KB below; times use seconds, or 'under 1 s'.
- **Data:** Receipt records as above in local storage, cap 200, age 14 days.
- **API and events:** Pure `buildReceipt(input): Receipt` and `pruneReceipts(list, now): Receipt[]` (new); events `capture.receipt {result, bytes}` with no titles.
- **UI:** Activity list rows with size, time and result, a Retry on failed rows and a link to the item; a progress bar with percent and text for items over 1 MiB.
- **Repo placement:** `packages/core/src/confirm/receipt.ts` (new), tests `packages/core/tests/receipt.test.ts` (new)
- **Dependencies:** OFL-003
- **Acceptance:**
  - [ ] A 4404019 byte save that took 3100 ms reads 'Saved, 4.2 MB, 3 s'.
  - [ ] A failed save shows its reason sentence and Retry.
  - [ ] A receipt older than 14 days is gone after the next open.
  - [ ] The 201st receipt removes the oldest.
  - [ ] A receipt for a deleted item says 'Item removed'.
  - [ ] Items under 1 MiB show no bar.
- **Test plan:** Tests (new): `size_text_4404019_is_4_2_mb`, `time_text_under_1s`, `failed_receipt_has_reason_and_retry`, `prune_14_days_boundary` (day 13 kept, day 15 removed), `cap_200_drops_oldest`, `deleted_item_row_text`, `no_bar_under_1_mib`, `progress_ratio_total_0_is_0` (existing helper behavior), `event_has_no_title`.
- **Sources:** `packages/db/src/schema.ts` (`notes`), `packages/db/src/repos/notes.ts`, `apps/web/src/server/handlers/notes/[id]/route.ts` and `apps/web/src/ui/Toast.tsx` (read) and `apps/web/src/platform/update-progress.ts` (read).
- **Baseline:** `[ ]` no receipt list or upload progress for captures exists; `progressRatio` and the toast limits exist (verified).
- **Arabic and RTL:** Receipt text exists in Arabic; sizes and seconds use the chosen digit set.

### ORB-006 Wrong destination fix

- **Parent / sub-features:** ORB-001.
- **What it does:** Fix a wrong destination right after capture. Real constraint: a note has one status (`inbox`, `project`, `area`, `resource`, `archive`) and an optional home deck; there is no tag list or course column on notes.
- **Rules and edge cases:**
  1. Verified: `PATCH /api/notes/[id]` accepts `title`, `content`, `supertag`, `fields` and `status` (one of the 5 PARA values); the body has no `deckId`, so the home deck of a note cannot be changed through this route today (the `notes.deck_id` column exists).
  2. Verified: the update keeps `created_at` and sets `updated_at` to now, and an unknown id returns 404 `{error:'not found'}`; so 'keeps capture time' holds for the created time and the list must sort by `created_at` for captures.
  3. Verified: delete is a hard delete (`deleteNote`), there is no trash column on notes, so a trash and restore (ORB-003) needs a new column or table.
  4. Rule: the Move action offers the 5 statuses, with the last 3 used first (recent destinations), and a deck picker once `deckId` is patchable (proposal: add `deckId: number|null` to the patch schema).
  5. Rule: Move is one request; its undo sends the previous status back as a second PATCH; both are shown in the audit list as 'Moved from inbox to project'.
  6. Rule: the Move button is in the capture toast area only while the toast lives (4200 ms default) and always in the item menu, so a missed toast is not a loss.
  7. Rule: moving to `archive` asks nothing but shows 'Archived' with Undo for 8 seconds (proposal).
  8. Rule: an audit entry has `{noteId, from, to, at}` stored locally, last 100 kept.
- **Data:** Audit entries as above, local, cap 100; proposed patch field `deckId`.
- **API and events:** `PATCH /api/notes/{id} {status}` (exists); proposed `{deckId}`; events `capture.moved {from, to}` with no titles.
- **UI:** Move menu with 5 statuses and recent ones first; confirmation line 'Moved to project' with Undo; item menu entry 'Move to'.
- **Repo placement:** `packages/core/src/confirm/move.ts` (new), tests `packages/core/tests/move.test.ts` (new)
- **Dependencies:** ORB-001
- **Acceptance:**
  - [ ] Moving a note to project changes `status` and keeps `created_at`.
  - [ ] Undo restores the old status with one more request.
  - [ ] An unknown note id shows the not found message.
  - [ ] The recent list shows the last 3 destinations first.
  - [ ] The item menu offers Move after the toast is gone.
  - [ ] The audit row reads 'Moved from inbox to project'.
- **Test plan:** Tests (new): `move_inbox_to_project_keeps_created_at`, `move_sets_updated_at`, `undo_sends_previous_status`, `unknown_id_404_message`, `invalid_status_rejected_400` (input 'trash'), `recent_destinations_last_3_first`, `move_available_after_toast_expires`, `audit_cap_100`, `deck_id_patch_after_change` (expected fail today), `event_has_no_title`.
- **Sources:** `packages/db/src/schema.ts` (`notes`), `packages/db/src/repos/notes.ts`, `apps/web/src/server/handlers/notes/[id]/route.ts` and `apps/web/src/ui/Toast.tsx` (read).
- **Baseline:** `[~]` status change by PATCH exists and keeps `created_at` (verified); deck change, recent list, undo and audit are `[ ]`; hard delete means no trash exists.
- **Arabic and RTL:** Status names exist in Arabic; the menu aligns to the start side.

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
