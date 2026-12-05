# 08.16 Ambient focus: ending a session

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-break-offer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/app/journal/page.tsx`, `packages/core/src/habits.ts` and the session records described in AMB-900. Everything below is our design unless a Sources line says otherwise.

### AMB-1600 End of session screen

- **Parent / sub-features:** child of AMB-030, children AMB-1600.1 (content), AMB-1600.2 (actions), AMB-1600.3 (skip)
- **What it does:** When a session ends, the ambient screen turns into a short wrap up with what was done, an optional note and one next action, and nothing that demands attention.
- **Rules and edge cases:**
  - 1. Content: session length, the task title if there was one, the scene name and today's total.
  - 2. Actions: add a note, start a break, start another session, or close.
  - 3. The wrap up appears in place, never as a modal over the ambient screen, and it fades in over 400 ms.
  - 4. Closing returns to the ambient screen or the app home depending on where the session started.
  - 5. A session under 2 minutes shows a shorter wrap up with no stats, because there is nothing to summarize.
  - 6. The wrap up never shows a comparison with other users, a lost streak warning or a countdown to the next session.
  - 7. The screen is fully keyboard operable and the note field takes focus only if the user turned on "focus the note at end".
- **Data:** session summary object.
- **API and events:** events `session.ended` with duration.
- **UI:** an in place panel with the summary, a note field and four actions.
- **Repo placement:** `apps/web/app/focus/page.tsx` (extended), session components.
- **Dependencies:** AMB-030, AMB-900.
- **Acceptance:**
  - [ ] In place, not a modal.
  - [ ] Short session gets the short version.
  - [ ] No comparison or streak warning.
  - [ ] Keyboard operable, no surprise focus.
- **Test plan:** UI (end a long and a short session), a11y (keyboard path), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/wrap-up.ts` holds the in place panel with the 400 ms fade, the four actions, the line set (length, task, scene, today), the short version under two minutes, the close destination and the rule that the note takes focus only when asked; `buildWrapUpSummary` in `focus/session.ts` already built the summary object; the focus page panel is not built.
- **Arabic and RTL:** The panel mirrors; durations use locale digits and the note keeps its own direction.

### AMB-1601 The session note

- **Parent / sub-features:** child of AMB-1600, children AMB-1601.1 (note), AMB-1601.2 (prompts), AMB-1601.3 (privacy)
- **What it does:** A one line note about the session can be added at the end, with an optional rotating prompt, and it lands in the journal with a link back to the session.
- **Rules and edge cases:**
  - 1. The note is 500 characters, plain text, saved on blur and on close.
  - 2. Optional prompts rotate from a short local list ("what got in the way", "what helped"), and can be turned off.
  - 3. The note creates or appends to the journal entry for that day, with a link to the session record.
  - 4. A note is never required; skipping leaves no empty entry behind.
  - 5. Notes are searchable from the journal, and the search index includes them.
  - 6. A note marked private is excluded from any shared or public view (DSG-806 rules apply).
  - 7. Deleting a session does not delete the note; it keeps the note and removes the session link.
- **Data:** session note linked to a journal entry.
- **API and events:** events `journal.note.added` with source `session`.
- **UI:** one line field that grows to three lines with the prompt above it.
- **Repo placement:** session components, journal module.
- **Dependencies:** AMB-1600, journal area.
- **Acceptance:**
  - [ ] Saved on blur and close.
  - [ ] Skip leaves no empty entry.
  - [ ] Notes are searchable.
  - [ ] Private notes excluded from shared views.
- **Test plan:** UI (note and skip), handler (journal link), manual script (delete a session with a note).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/end-note.ts` holds the 500 character plain text note, saving on blur and close, the rotating prompts that can be turned off, the skip that leaves no entry, the journal link, searchability, the private note kept out of shared views and the note kept when the session is deleted; the journal page wiring is not built.
- **Arabic and RTL:** The field grows correctly for Arabic text; the prompt list is translated.

### AMB-1602 Break and next session offers

- **Parent / sub-features:** child of AMB-1600, children AMB-1602.1 (break), AMB-1602.2 (next), AMB-1602.3 (limits)
- **What it does:** The wrap up offers a break timer sized to the session length and a next session with the same scene, without pushing either.
- **Rules and edge cases:**
  - 1. Break length follows the user's break setting, defaulting to a fifth of the session length capped at 15 minutes.
  - 2. The break runs as a session record with `kind: break` so it never counts as focus time.
  - 3. The next session offer appears only if the plan has another block today; otherwise it is absent, not disabled.
  - 4. Neither offer is preselected, and pressing Enter in the panel closes it rather than starting a session.
  - 5. Starting a break hides the ambient content sources and shows a break screen with the timer only.
  - 6. Two breaks in a row are allowed; a third within the same hour warns once about the plan but never blocks.
  - 7. Offers never repeat after dismissal; the panel closes and stays closed until the next session ends.
- **Data:** break setting, plan lookup.
- **API and events:** events `session.started` with `kind: break`.
- **UI:** two secondary buttons and a close action.
- **Repo placement:** session components, planner lookup.
- **Dependencies:** AMB-1600, AMB-500.
- **Acceptance:**
  - [ ] Breaks recorded separately from focus.
  - [ ] Next session only when a block exists.
  - [ ] Nothing preselected.
  - [ ] No repeat offers after dismissal.
- **Test plan:** UI (break, next, dismiss), unit (break length math), handler (break kind in stats).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/break-offer.ts` holds the break length from the user setting or a fifth of the session capped at fifteen minutes, the break record kind, the next session offered only when a block is left today, nothing preselected, Enter closing the panel, the third-break warning that never blocks and the offers staying closed after a dismissal; the buttons are not built.
- **Arabic and RTL:** Durations use locale digits; the panel mirrors.

### AMB-1603 Ending a session from another surface

- **Parent / sub-features:** child of AMB-1600, children AMB-1603.1 (global chip), AMB-1603.2 (tray), AMB-1603.3 (sync)
- **What it does:** A session can be ended from the global session chip, the desktop tray or the mini window, and the wrap up appears where the user is.
- **Rules and edge cases:**
  - 1. Ending from the chip or tray ends the session everywhere within 2 seconds and shows the wrap up in the active window.
  - 2. If no app window is visible, ending from the tray shows a system notification with the summary and a link to open the wrap up.
  - 3. Ending from a second device (AMB-1306) leaves the wrap up on the device that started the session.
  - 4. The end action is always two steps from the tray to avoid an accidental click, and one step from the chip where the context is clear.
  - 5. A focus locked session ends from the tray only through the lock's own exit path (AMB-1302), so the lock cannot be bypassed.
  - 6. The wrap up state is stored with the session, so opening the app later still shows it once.
  - 7. Ending a session twice from two surfaces is idempotent and shows one wrap up.
- **Data:** session end source.
- **API and events:** events `session.ended` with `source`.
- **UI:** end action in the chip menu and the tray menu.
- **Repo placement:** session store, shell tray integration.
- **Dependencies:** AMB-1600, AMB-1000, AMB-1302.
- **Acceptance:**
  - [ ] Ends everywhere within 2 seconds.
  - [ ] Wrap up shows once and only once.
  - [ ] Tray end needs two steps.
  - [ ] Lock cannot be bypassed from the tray.
- **Test plan:** manual script (end from chip, tray, second device), unit (idempotency).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/end-source.ts` holds the two second propagation, the two step tray end and one step chip end, the wrap up shown in the active window, as a notification when no window is visible, or on the origin device for a second device end, the idempotent single wrap up, the stored wrap up and the lock exit path that cannot be bypassed; the chip and tray menus are not built.
- **Arabic and RTL:** Chip and tray labels are translated; notifications mirror.

### AMB-1604 Session end when the app was closed

- **Parent / sub-features:** child of AMB-1600, children AMB-1604.1 (timer end), AMB-1604.2 (missed), AMB-1604.3 (recovery)
- **What it does:** A session that ends while the app is closed is recorded correctly on next open, with the wrap up offered once and the elapsed time computed from the real start.
- **Rules and edge cases:**
  - 1. The session end time is computed from the stored start and duration, not from when the app reopens.
  - 2. On next open the app shows the wrap up for a session that ended less than 12 hours ago, once.
  - 3. A session that ended more than 12 hours ago is recorded and summarized in the journal without a wrap up.
  - 4. A device clock change is detected and the session is recorded with the duration the timer saw, not the wall clock difference.
  - 5. If the app was closed before the start was persisted, the session is not recorded and the app says a session may have been lost.
  - 6. The recovery notice names the approximate time and asks whether to keep the session, defaulting to keep.
  - 7. No missed session is ever silently deleted.
- **Data:** session start and end timestamps, clock change flag.
- **API and events:** events `session.recovered`.
- **UI:** wrap up on open, or a recovery notice.
- **Repo placement:** session store, app start hook.
- **Dependencies:** AMB-1600, AMB-600.
- **Acceptance:**
  - [ ] End computed from the stored start.
  - [ ] 12 hour window for the wrap up.
  - [ ] Clock change handled.
  - [ ] Nothing silently deleted.
- **Test plan:** unit (clock change, 12 hour boundary), manual script (close the app mid session and reopen later).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/closed-recovery.ts` holds the end computed from the stored start, the timer duration used after a clock change, the twelve hour wrap up window with the journal only after it, the unpersisted start that records nothing and says a session may have been lost, the keep default and the refusal to delete silently; the app start hook is not built.
- **Arabic and RTL:** Times use locale digits and the locale calendar; notices are translated.

### AMB-1605 Wrap up for interrupted sessions

- **Parent / sub-features:** child of AMB-1600, children AMB-1605.1 (interrupt), AMB-1605.2 (partial), AMB-1605.3 (honesty)
- **What it does:** A session cut short by a device restart, a crash or a forced quit is recorded with what actually happened, and the wrap up says so plainly.
- **Rules and edge cases:**
  - 1. An interrupted session is recorded with the elapsed time up to the last checkpoint, saved every 15 seconds.
  - 2. The record marks `interrupted: true` and the wrap up says the session was interrupted rather than completed.
  - 3. Interrupted time counts toward focus minutes but never toward a completed session count, and the stats screen shows both numbers separately.
  - 4. A session interrupted within 60 seconds of the start is not recorded, to avoid noise from accidental starts.
  - 5. The wrap up offers to continue with a new session for the remaining time, defaulting to no.
  - 6. Repeated interruptions on the same device (3 in a day) show a one time note suggesting the power settings, without blame.
  - 7. No interrupted session ever triggers a streak break message.
- **Data:** `interrupted`, `lastCheckpointAt`.
- **API and events:** events `session.interrupted`.
- **UI:** a wrap up variant that states the interruption.
- **Repo placement:** session store, checkpointing module.
- **Dependencies:** AMB-1600, AMB-1604.
- **Acceptance:**
  - [ ] Checkpoint every 15 seconds.
  - [ ] Interrupted time counted separately.
  - [ ] Short interrupted sessions not recorded.
  - [ ] No streak blame.
- **Test plan:** unit (checkpoint recovery), manual script (force quit mid session), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/interrupted-end.ts` holds the interrupted flag wording, the rule that interrupted time counts toward focus minutes but not completed sessions, the sixty second floor before a record, the continue offer defaulting to no, the once-a-day neutral note and the refusal of any streak message; `focus/interruption.ts` already held the fifteen second state write and the twelve hour restore window; the checkpoint reader is not built.
- **Arabic and RTL:** Copy is translated with neutral wording; durations use locale digits.

### AMB-1606 What the wrap up must not do

- **Parent / sub-features:** child of AMB-1600, children AMB-1606.1 (no pressure), AMB-1606.2 (no upsell), AMB-1606.3 (audit)
- **What it does:** Lists the things the end of session screen is not allowed to do, so a future change cannot quietly turn a calm moment into a growth surface.
- **Rules and edge cases:**
  - 1. No upsell, no feature promotion, no rating request and no newsletter prompt on the wrap up.
  - 2. No countdown, no "streak at risk", no comparison with other users or with the user's past self.
  - 3. No confetti or reward animation beyond the 400 ms fade; celebration is limited to a short text line when a personal record is beaten.
  - 4. No autoplay audio on the wrap up.
  - 5. No request for permissions (notifications, location, contacts) at this moment.
  - 6. No hidden default that starts another session; every action needs a deliberate press.
  - 7. The rules are checked in the copy review checklist and in a UI test that asserts the absence of these elements.
- **Data:** none.
- **API and events:** none.
- **UI:** the wrap up as defined, with the prohibitions enforced by tests.
- **Repo placement:** session components, copy checklist file, UI test.
- **Dependencies:** AMB-1600.
- **Acceptance:**
  - [ ] None of the seven prohibited patterns appears.
  - [ ] A UI test asserts their absence.
  - [ ] The checklist covers this screen.
  - [ ] No autoplay audio.
- **Test plan:** UI test (element absence), copy review against the checklist, manual script (end a session and check every surface).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/end/wrap-up-limits.ts` holds the prohibited element list, the absence check a UI test runs, celebration limited to a text line, no autoplay audio, no hidden default action and the checklist coverage; the UI test itself is not written.
- **Arabic and RTL:** Prohibitions apply in every locale; the checklist includes the translated strings.
