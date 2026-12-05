# 16.52 Screen reader announcements

**Status:** reachable - `apps/web/src/ui/LiveAnnouncer.tsx` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover live regions, status messages and announcement rules. Core accessibility is 16.1.

### LNS-001 Live region policy

- **Parent / sub-features:** LNS-000 announcements. Children LNS-002 to LNS-008.
- **What it does:** One policy decides which messages are polite and which are assertive, and the app routes every announcement through the existing announcer queue in `packages/core/src/a11y/wcag.ts` so repeats and floods are controlled.
- **Rules and edge cases:**
  1. Polite is the default. Assertive is allowed only for an error that blocks the current task (save failed, session expired) and for nothing else.
  2. Every message goes through `enqueueAnnouncement(state, message, priority, now)`. The queue trims the text, drops empty messages and drops the same text seen in the queue or the last history within `dedupeWindowMs` (default 1500 ms).
  3. An assertive message is placed at the front of the queue. A polite one goes to the back. The queue holds at most `maxQueueSize` (default 20) and the overflow is cut from the end, so a polite flood never pushes out an assertive message.
  4. History keeps the last 50 spoken items (`dequeueAnnouncement`), and the history is the dedupe source for 'saved' style repeats.
  5. One live region pair (polite and assertive) per app root, not per component, so two components never speak the same event twice.
  6. Message text is at most 120 characters (proposal) and starts with the item name, then the result.
  7. A message is never used for hover or focus changes: focus already speaks.
- **Data:** No new table. The queue state is an in memory `AnnouncerQueueState {queue, currentAnnouncement, history, dedupeWindowMs, maxQueueSize}` and a UI setting `announce.dedupe_ms` (default 1500, range 500 to 5000, proposal).
- **API and events:** Client only: `enqueueAnnouncement`, `dequeueAnnouncement` (both verified). New wrapper `announce(message, priority)` that every feature calls. Event `a11y.announced {priority, length}` for local debug only, no message text.
- **UI:** Two visually hidden live regions mounted once (`aria-live=polite` and `aria-live=assertive`, `aria-atomic=true`). A debug panel in dev builds lists the queue and history.
- **Repo placement:** `packages/core/src/announce/policy.ts` (new), tests `packages/core/tests/policy.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] A polite message sent twice within 1500 ms is spoken once; sent again at 1600 ms it is spoken again.
  - [ ] An assertive message enqueued behind 5 polite ones is dequeued first.
  - [ ] With 25 polite messages enqueued before any dequeue, 20 remain and the first 20 sent are the ones kept.
  - [ ] A message of only spaces is ignored.
  - [ ] Grep shows no feature writes to a live region directly, only through `announce`.
- **Test plan:** Extend `packages/core/tests/a11y-wcag.test.ts` (verified, has 'enqueues messages with deduplication', 'promotes assertive announcements', 'trims queue when exceeding maxQueueSize'). New named cases: `dedupe_at_1499_and_1500_ms`, `assertive_jumps_ahead_of_5_polite`, `overflow_25_keeps_first_20`, `whitespace_only_ignored`, `history_capped_at_50` (dequeue 60 items, expect 50). Screen reader pass: VoiceOver and TalkBack read a save once.
- **Sources:** our design
- **Baseline:** `[~]` the queue, dedupe, assertive priority, size cap and history exist and are tested (`packages/core/src/a11y/wcag.ts`, `packages/core/tests/a11y-wcag.test.ts`, verified). The single `announce` wrapper and the live region mounting are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-002 Save and sync status messages

- **Parent / sub-features:** LNS-001.
- **What it does:** What a screen reader hears when something saves, fails or goes offline. Today saves are heard only if a toast shows; the announcer is used by one component.
- **Rules and edge cases:**
  1. Verified by grep: only `AccessibleFlashcard.tsx` calls `useAnnounce`; 22 lines use `role="status"` and 26 use `aria-live`, scattered by component; so there is no single save announcement path, and each screen decides alone.
  2. Verified in `OfflineBanner.tsx`: it renders nothing while online; when `navigator.onLine` is false it shows a `role=status` banner 'You're offline. Saved data still works...' with a 44 px dismiss button (`aria-label` 'Dismiss offline notice'); it is dismissible for the session and shows again on a new drop. Because the region is mounted at the moment of the drop, some screen readers do not read it (a region that appears with its text is not always announced); unverified on a real reader.
  3. Verified in earlier reads of `Toast.tsx`: toasts use a polite live region and `role=alert` for danger, 4200 ms default, at most 4; a toast disappears after 4.2 s, so a screen reader that is slow to speak can lose it, and there is no way to hear it again.
  4. Rule: one helper `announceSaved(name)` in the announcer gives the text 'Saved, <item name>' (polite) once per save; it is called from the save success path, not from each screen's effect.
  5. Rule: a batch of N saves in one 1000 ms window gives one message 'Saved N items' (proposal window).
  6. Rule: a failed save is assertive and says what failed and why in one sentence: 'Could not save <name>: you are offline' or 'Could not save <name>: server error, will retry'; the error code text from core errors is mapped to the words, never shown raw.
  7. Rule: a background sync that finishes in under 3000 ms is silent; one that ran longer announces 'Sync complete' once (proposal numbers).
  8. Rule: going offline is announced once when the state changes (polite, 'You are offline, changes will not save'); coming back online announces 'Back online'; a flapping connection announces at most once per 10 seconds.
  9. Rule: the live region for these messages is mounted at app start (the provider already hosts it) and never created at the moment of the message.
  10. Rule: the same string appears in the toast and the announcement; the toast is marked `aria-hidden` when the announcer has spoken it, to avoid hearing it twice.
- **Data:** Announcement log in memory only: last 20 messages with time and kind (for the test spy); no stored data.
- **API and events:** `announce(message, priority)` (exists); new pure `saveMessage(name|count, result, reason)` returning the text and priority; event `a11y.announced {kind}` with no text.
- **UI:** Visually hidden polite and assertive regions (exist); toast and banner as today.
- **Repo placement:** `packages/core/src/announce/save.ts` (new), tests `packages/core/tests/save.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] One save gives one polite message 'Saved, Chapter 3 notes'.
  - [ ] Three saves within 1000 ms give one message 'Saved 3 items'.
  - [ ] A failed save gives one assertive message with the reason words.
  - [ ] A sync of 2500 ms is silent; a sync of 3500 ms announces once.
  - [ ] An offline event gives one message; 5 flaps in 10 s give one.
  - [ ] The offline region exists before the drop.
- **Test plan:** Tests (new, with a live region spy that records text and priority): `save_one_message_with_name`, `batch_3_in_1000ms_one_message`, `batch_3_over_1000ms_three_messages`, `failure_assertive_with_reason_offline`, `failure_code_mapped_not_raw`, `sync_2500ms_silent`, `sync_3500ms_announces_once`, `offline_once_on_change`, `flapping_5_in_10s_one_message`, `back_online_message`, `region_mounted_before_message`, `toast_and_announce_not_duplicated`, `empty_name_falls_back_to_saved`.
- **Sources:** `apps/web/src/ui/OfflineBanner.tsx`, `apps/web/src/ui/LiveAnnouncer.tsx`, `apps/web/src/ui/Toast.tsx` (named in earlier entries) and grep counts over `apps/web/src` and `apps/web/app` (22 `role="status"` lines, 26 `aria-live` lines, 1 file calling `useAnnounce`).
- **Baseline:** `[~]` the live regions, the offline banner and the toast regions exist (verified by reading, not run); one caller of the announcer only, so the save, batch, sync and flap rules are `[ ]`.
- **Arabic and RTL:** Messages are translated with the item name in its own direction (wrap the name in an isolate so 'Saved' and an Arabic title do not reorder); counts use the chosen digits.

### LNS-003 Focus management after actions

- **Parent / sub-features:** LNS-001.
- **What it does:** After delete, add or navigate, focus lands on a stated element.
- **Rules and edge cases:**
  1. Delete moves to next item.
  2. Add moves to the new item.
  3. Dialog close returns to the trigger.
  4. Route change moves to the heading.
  5. Table of rules in the spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Focus target matches table in 12 cases.
- **Test plan:** UI tests.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-004 Progress and loading announcements

- **Parent / sub-features:** LNS-001.
- **What it does:** Long tasks announce start, milestones and end.
- **Rules and edge cases:**
  1. Start and end always.
  2. Milestones every 25 percent.
  3. No per second updates.
  4. Cancel announced.
  5. Spinner has a text label.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/progress.ts` (new), tests `packages/core/tests/progress.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] No more than 6 messages per task.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-005 Form error announcements

- **Parent / sub-features:** LNS-001.
- **What it does:** Errors announce on submit with a summary and link to the first field.
- **Rules and edge cases:**
  1. Summary at top gets focus.
  2. Each field has error text linked by id.
  3. Fixed errors clear.
  4. Count in summary.
  5. No error on first focus.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/errors.ts` (new), tests `packages/core/tests/errors.test.ts` (new)
- **Dependencies:** DTP-008
- **Acceptance:**
  - [ ] Summary focus works.
  - [ ] Fields linked.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-006 Reader page and position announcements

- **Parent / sub-features:** LNS-001.
- **What it does:** Page turns announce the page label and position in a gentle way.
- **Rules and edge cases:**
  1. Announce on turn if setting on.
  2. Page label first.
  3. Not on auto scroll.
  4. Heading names on chapter change.
  5. Setting default on for screen readers.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/reader.ts` (new), tests `packages/core/tests/reader.test.ts` (new)
- **Dependencies:** PTN-001
- **Acceptance:**
  - [ ] Label announced on turn.
  - [ ] Auto scroll silent.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-007 Ink and canvas alternative announcements

- **Parent / sub-features:** LNS-001.
- **What it does:** Canvas actions have text equivalents like stroke added or page cleared.
- **Rules and edge cases:**
  1. Few, high level messages.
  2. No per stroke noise.
  3. Undo and redo announced.
  4. Tool change announced.
  5. Text description of the page on request.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/announce/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Undo announced.
  - [ ] No per stroke messages.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### LNS-008 Announcement test kit

- **Parent / sub-features:** LNS-001.
- **What it does:** A small test helper wraps the announcer queue so any UI test can assert what was announced, in what order and with what priority, without a real screen reader.
- **Rules and edge cases:**
  1. The helper `createAnnouncerSpy()` returns the queue state plus `messages()` (spoken texts in order) and `lastPriority()`.
  2. It uses a fake clock so dedupe cases are exact: tests pass `now` explicitly to `enqueueAnnouncement`.
  3. Every UI flow test for save, delete, sync, error and page turn must assert both the message and that it appears exactly once.
  4. A flow that produces more than 6 messages fails the test with the list printed (the progress budget from LNS-004).
  5. The spy never stores message text in logs outside the test run.
  6. The helper lives in test utilities and is not shipped in the app bundle.
- **Data:** Test only: `{state: AnnouncerQueueState, spoken: AnnouncementItem[]}`.
- **API and events:** Test only: `createAnnouncerSpy(opts)`, `spy.enqueue(msg, priority, now)`, `spy.drain()` (calls `dequeueAnnouncement` until empty), `spy.messages()`.
- **UI:** none, test utility.
- **Repo placement:** `packages/core/src/announce/testkit.ts` (new), tests `packages/core/tests/testkit.test.ts` (new)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Ten named flows use the spy and assert exact message lists.
  - [ ] A flow that double announces fails with both entries printed.
  - [ ] A flow over 6 messages fails the budget test.
  - [ ] The helper is absent from a production build analysis.
- **Test plan:** Cases: `save_note_announces_once` (expects ['Saved: Note 3']), `delete_then_undo_two_messages_in_order`, `sync_error_is_assertive_and_first`, `page_turn_label_only_when_setting_on`, `progress_task_at_most_6`, `same_message_after_1600ms_repeats`. Run in `apps/web` unit tests and `packages/core/tests`.
- **Sources:** our design
- **Baseline:** `[~]` queue functions to build on exist (`packages/core/src/a11y/wcag.ts`, verified). The spy helper and the ten flow tests are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
