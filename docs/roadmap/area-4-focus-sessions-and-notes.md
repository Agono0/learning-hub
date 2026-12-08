**Area 4 of 8 — focus: sessions, overlays, notes, plan handoff.** Ids here match the index in the issue body; the full text of each task is below, and this is where a PR body copies from.

<!-- Notes to main, not part of the issue: (1) One correction to the brief: focus rooms are not absent. A real room client exists at /rooms/[code] with seats, queue and chat, and the room object in apps/worker owns an authoritative shared timer, but the client never reads room.timer and a session never joins a room, so the bridge is what is missing (F21). (2) Planner handoff is the priority, and it is written as seven tasks because it cannot be one PR: F13 is the migration that must land first (replacePlannedBlocks deletes and re-inserts, so state must be carried forward), then F14 start-from-block, F15 write-back, F16 the plan strip, F17 plan changes, F18 suggestion, F19 week view. (3) 12 of 75 focus modules have no reader at `b6f0121139`, not 27 of 73: 19 of the 27 named in the older measurement have a reader now, so the rows below are behaviour questions, not wiring ones. (4) The section is paste-ready from the first heading down. -->

## Focus cluster (spec 08): sessions, overlays, notes, plan handoff

One section of the master issue. Every task below was checked against the tree at `main` on Dec 4, 2026, not against a spec baseline line: the spec Baselines say several things "are not built" that are built now (the wrap-up panel, the note panel, the notes list), and the reverse is true in two places. Where the two disagree, the code below is what I read.

**What is live today.** `apps/web/app/focus/page.tsx` (1625 lines, one page holding two unrelated systems: the legacy `/api/focus` XP timer and the AMB-900 lifecycle), `apps/web/src/components/focus/{FocusLifecycle,SessionStartSummary,SessionOverlays,SessionNotes,SessionHistory,CountdownOverlay,FocusScenePanel,FocusClock,LongSessionStudio,SessionReportPanel,FocusGoalCard,FocusLockPanel,SiteBlockList,BreathingBreak}.tsx`, the records API at `apps/web/src/server/handlers/sessions/route.ts` and `sessions/[id]/route.ts`, the notes API at `apps/web/src/server/handlers/session-notes/[id]/route.ts`, and the planner API at `apps/web/src/server/handlers/planner/blocks/route.ts` with `apps/web/src/components/planner/TodayBlocksCard.tsx`.

**Reader status, measured.** Focus is 12 of 75 modules with no reader at main `b6f0121139`, measured with `scripts/module-callers.mjs`: all 7 of `partner/*`, `breaks/room-breaks.ts`, `ring.ts`, `session-integrity.ts`, `stats-breakdown.ts`, `streak.ts`. The earlier "27 of 73" is stale: 19 of those 27 have a reader at the tip, `plan-handoff/*` among them. A barrel-only import counts as no reader, so 12 is an upper bound on the gap, and a reader is wiring, not behaviour - read the behaviour before assigning a row.

The tree-wide ratchet is 4,816 modules, 456 with no reader surface and 221 barrel-only, against a baseline of 465 and 0 outside it. The 457 this note used to carry became 456 once the Next proxy counts as an entry: the tool seeds reachability from `route.ts`, `page.tsx`, the Next special files and a seven-path `APP_ENTRIES` list that omitted `apps/web/proxy.ts`.

**Three groups, as asked.** Group 1 is broken or half-wired inside a screen that exists. Group 2 is missing entirely. Group 3 is screens and states nobody has rendered. The order inside each group is the order I would land them in.

---

## What is already in the tree (verified at main `45e7c6884`, 2026-12-08 11:40 EET)

Six tasks were closed after this section was written, four of them after the 08:24 audit that was still handing them out as gaps. **Read this table before opening any task below.** A lane that starts from the task text alone rebuilds work that is already on main, and that has now happened three times in this section.

| Task | State | Commit | PR | Proof in the tree |
| --- | --- | --- | --- | --- |
| F1 one start control | built | `ed275ef0a` (08:28) | #7384 | `apps/web/app/focus/page.tsx` renders one start: `FocusBlockCard`'s `onStart` presses `beginRef.current.begin()`, and `startSession.mutate(` appears once, inside `onRequestLegacyStart`, which `FocusLifecycle` calls after `begin()`. The legacy panel, its Start button and its preset block are gone. `apps/web/tests/focus-start-summary.test.ts:86` asserts one start control and one `startSession.mutate` call site. |
| F2 one length | built | `ed275ef0a` (08:28) | #7384 | the draft is what the legacy start receives: `page.tsx` passes `draft.plannedMinutes` and `draft.taskLabel` into `startSession.mutate`. `apps/web/tests/focus-start-summary.test.ts:99` asserts the payload carries the summary's length, not the page's copy. |
| F18 the suggestion | built | squashed into the plan-strip work; no single commit to name | - | `FocusPlanSuggestion` in `apps/web/src/components/focus/FocusPlanStrip.tsx`, mounted in `page.tsx` with `userScope` and `dayHasAnyBlock`; counter, switch and the two-ignore rule from `packages/core/src/focus/plan-handoff/suggestion.ts`. Unit tests in `apps/web/tests/focus-suggestion.test.ts`; the draft frame in `apps/web/tests/ui/focus-session-states.spec.ts` shoots it and drives the accept path. The ignore path is covered by the unit test, not by a shot. |
| F19 planned versus done week | built, except its shots | squashed into the section PRs | #2083, note #7389 | `packages/core/src/focus/plan-handoff/weekly-view.ts`; `apps/web/src/components/planner/PlannedVersusDone.tsx`; mounted at `apps/web/app/focus/review/page.tsx`; nav entry `apps/web/src/components/nav.ts:631`; parity test `apps/web/tests/weekly-review-parity.test.ts`. **Open:** the two shots its Verify line asks for are registered in the render sweep - `STATES['focus-review']` in `scripts/ux-shots.mjs`, `empty-week` and `busy-week` - and are owed, not taken: no frame exists yet. |
| F22 moving a session | display half built, transport absent | `16657303e` (08:28) | #7385 | `MovedSessionNotice` on `/focus` reads `MOVE_NOTICE_KEY` and clears it, so the resumed tab says it moved once; `packages/core/tests/focus-device-move.test.ts`; `apps/web/tests/dom/focus-moved-session.test.tsx`. Nothing writes that flag in production, because no transport exists. |
| F25 empty and broken states | built | `48bda532b` (08:30) | #7387 | the four states are in `apps/web/tests/ui/focus-session-states.spec.ts`: a day with no plan (315), no notes and no history (326), a scene that no longer exists (342), a block deleted mid-session (356). |

What is left in this section is F20 and F21, and both need a transport rather than a task. F20's transport is decided below; F21 rides the same one.

---

## Group 1 - broken or half wired

### F1. One start control: pressing Start never runs the session lifecycle

**In the tree.** Built at `ed275ef0a` (#7384); see the table above. The text below is the record of what was done, not work still to do.

**Why.** `apps/web/app/focus/page.tsx` renders two start buttons in the same draft state. `FocusLifecycle` renders `SessionStartSummary` with its own Start button (which calls `begin()`), and the page also renders its legacy panel whenever `!running && lifecyclePhase === 'draft'` (`page.tsx:912-990`) with a second "Start session" button that calls `startSession.mutate()` only. Pressing the page's button starts the legacy `/api/focus` session and never starts the core machine, so `finish()` returns early (`FocusLifecycle.tsx:361`, `if (!controller) return`) and the user gets no record, no wrap-up, no reflection. This breaks AMB-2700 rule 6 in the opposite direction: nothing starts on its own, but two controls start two different things.

**What to change.** Delete the start button and the preset/custom-length block from the legacy panel in `page.tsx` (lines ~944-976), leaving `FocusModePicker`, the task input, the ETA line and the phone protocol as draft inputs that feed the draft, and keep the summary's Start as the only start. Route the page's `onRequestLegacyStart` through `begin()` only (already the case), and delete the direct `startSession.mutate()` binding at `page.tsx:970`. If the legacy panel must stay for Max Focus, gate it on `activeTab === 'max'`.

**Done when.** In the draft state `/focus` shows exactly one control that starts a session; starting it produces a row in `focus_session_records` (or a 204 under 60 focused seconds) and a wrap-up panel; no path exists from the standard tab to a running legacy timer without a controller.

**Verify.** Extend `apps/web/tests/focus-start-summary.test.ts` with a case that renders the standard tab in draft and asserts one element with the start accessible name. Manual: start a session, end it, check `GET /api/sessions?from=today&to=today` has one row.

**Depends on.** Nothing. **Size.** S, one PR.

### F2. One length: the summary's length and the timer's length are two different numbers

**In the tree.** Built at `ed275ef0a` (#7384), with the test at `apps/web/tests/focus-start-summary.test.ts:99`; see the table above.

**Why.** The draft mirrors into the lifecycle from props (`FocusLifecycle.tsx:329-337`, `plannedMinutes: minutes`) but the reverse never happens. Edit the length inside the start summary to 50 and press Start: the core machine records `plannedMinutes: 50`, while `armTimer` in `page.tsx:481` runs the legacy timer for the page's `minutes` (say 25) because `startSession` reads page state. The session then ends at 25 minutes, `finish()` computes the wrap-up from the machine, and the record and the timer disagree about what the user asked for. Same divergence for the task field.

**What to change.** Make the draft the single source of truth: `begin()` in `FocusLifecycle.tsx:624` should pass its own `draftRef.current.plannedMinutes` and `taskLabel` up to the page (a new `onStartRequested(draft)` prop), and `startSession` in `page.tsx:550` should take those values instead of page state. Then delete the mirror effect in the other direction, or keep it one-way (page presets set the draft, never the reverse) and remove the page's own length state from the start path.

**Done when.** Changing the length only in the summary starts a timer of that length; the record's `plannedMinutes` and the timer's end time always agree; changing only the preset still prefills the summary.

**Verify.** DOM test that types 50 in the summary's length input, presses Start, and asserts the mutation payload carries 50. Manual: 5-minute session ends at 5.

**Depends on.** F1 (both touch the same start path). **Size.** S, one PR, can land with F1.

### F3. The wrap-up tells the truth about interruptions, including how many today

**Why.** `packages/core/src/focus/end/interrupted-end.ts` has no reader (grep: only `focus-interrupted-end.test.ts` calls `wrapUpWording`). The copy it needs already exists in `packages/core/src/i18n/catalogs/lanes/c4c-focus-wiring.ts` (`c4c.end.interrupted`, `c4c.end.complete`, `c4c.end.repeatNote`) and lane catalogs are merged into `LANE_EN`, so `t()` can render them today. The consequence: a session the user was interrupted out of reads exactly like a completed one, and the once-a-day neutral note at three interruptions is never shown. Spec AMB-1605 rules 2, 3 and 6.

**What to change.** `WrapUpPanel` in `apps/web/src/components/focus/SessionOverlays.tsx` already takes a `notes: string[]` prop and renders each line; feed it from `FocusLifecycle`. Note that `WrapUpSummary` (`packages/core/src/focus/session.ts:473`) has no interruption field, so do not try to read one: compute `interrupted` at `finish()` from `finishExtra().interruptions.count > 0` (the tracker summary that is already posted with the record) and pass it plus the day count into `WrapUpPanel` as props, or extend `buildWrapUpSummary` with an `interruptions` count so the panel stays a pure view of the summary. Then add the wording line above the `<dl>`: `t(wrapUpWording(interrupted))`. For the count, add one repository function in `packages/db/src/repos/sessions.ts` (`interruptionsOn(localDate)` summing `interruption_count` over `focus_session_records` for that `local_date`, ignoring tombstones) and expose it on `GET /api/sessions` as a `todayInterruptions` field beside `today`, so the wrap-up does not need a second round trip. Then `repeatedInterruptionNote(todayInterruptions)` supplies `c4c.end.repeatNote` with its count.

**Done when.** A session with `interruptions.count > 0` shows the interrupted line; a session with none shows the complete line; on the third interrupted session of a local day the note appears once with the day's count; an untouched session shows neither.

**Verify.** Unit test on the sum (two rows same `local_date`, one tombstoned). DOM test on `WrapUpPanel` with `notes` and a mocked count. Shot: the wrap-up in its interrupted shape (see F23).

**Depends on.** Nothing. **Size.** M, one PR (repo function + route field + panel + tests).

### F4. An interrupted session offers its remaining minutes, defaulting to no

**Why.** AMB-1605 rule 5 (`continueOffer` in `interrupted-end.ts`) has no reader. Today an interrupted session just ends; the leftover planned minutes are lost, and the user has to rebuild the same session by hand.

**What to change.** In `FocusLifecycle`'s `phase === 'ended'` branch (`FocusLifecycle.tsx:880-925`), add a line when `continueOffer(remainingMinutes).offered`, where `remainingMinutes = plannedMinutes - focusedSeconds/60`, with two buttons: "Start the remaining N min" (calls `settle()` then `begin()` with `plannedMinutes: remainingMinutes`) and "No" (the default, just closes). Do not preselect it and do not focus it: the existing `WRAP_UP_ACTIONS` order in `wrap-up.ts` stays the only action row, and this line sits above it. If the session had a block, the new session carries the same `blockId` (see F14).

**Done when.** An interrupted session with 12 of 25 minutes left shows one line offering 13 minutes; doing nothing leaves nothing started; pressing it starts a session of exactly that length with one record.

**Verify.** DOM test on the ended state with a mocked wrap-up; a test that the default action is still close.

**Depends on.** F3 (same branch, same data). **Size.** S.

### F5. Discard must know about a room and a strict lock

**Why.** `discard()` in `FocusLifecycle.tsx:678` calls `discardPlan({ elapsedSeconds, inRoom: false, lockRunning: false, lockStrict: false })`. Three of its four inputs are hardcoded. `packages/core/src/focus/start/discard.ts` refuses a discard under a strict focus lock and words a room exit differently, so today a strict lock can be discarded from this screen and a room member's exit never says it left the room. The page already holds the truth in `room` state (`page.tsx:400`, `RoomRecord`) and `isMaxFocusActive`/`activeLock` (`page.tsx:459-460`).

**What to change.** Pass `room`, `lockRunning` and `lockStrict` into `FocusLifecycle` as props and feed them to `discardPlan`. Render `plan.refusal` copy when `!plan.allowed` (today it silently returns, which reads as a dead button). When the plan allows a room exit, send the room leave message that `discard.ts` specifies (text only: the person left) through the same path the page uses for `leaveRoom` (`@learning-hub/core/focus-lock/room-lock`).

**Done when.** With a strict lock active the discard button is refused with a stated reason and the session keeps running; in a room the discard leaves the room and says only that; with neither, the current behaviour is unchanged.

**Verify.** Unit test on `discardPlan` inputs from the component (three cases); manual in a Max Focus lock.

**Depends on.** F1 (same component, same start/end path). **Size.** S.

### F6. Attach a note to its subject, and thread the subject through the session

**Why.** `packages/core/src/focus/notes/note-subject.ts` has no reader and the notes panel has no attach action: `SessionNotes.tsx` only displays `subjectLabel` in the list (line 450). The API is already there (`setSessionNoteSubject` in `packages/db/src/repos/session-notes.ts:103`, reachable from `PATCH /api/session-notes/:id` with a `subject` body field). AMB-2603 rule 1 says the attach is offered when the session started from a deck, course or reading, and nothing in the focus start path carries a subject at all: `postRecord` (`FocusLifecycle.tsx:104`) sends no `courseId`, and `page.tsx` parses only `?habit=` (`parseHabitStartQuery`, line 351).

**What to change.** (1) Add `?course=<id>&label=<text>` to the deep link parsed next to `parseHabitStartQuery`, and a `subject` prop on `FocusLifecycle` that flows into `SessionDraft` and into `postRecord` as `courseId`. (2) In `SessionNotePanel`, when `offerAttach({ sessionStartedFromSubject: Boolean(subject), alreadyAttached })` is true, show one action "Attach to <label>" that PATCHes `{ subject: { kind, id, label } }`; never infer it from the note text (`guessesSubjectFromKeywords()` is false by rule). (3) In `SessionNotesList`, show the subject as a link when present and keep the label as plain text after the subject is deleted (`afterSubjectDeleted`). (4) Update `validateSubject` call sites only if the subject kinds differ.

**Done when.** A session opened from a course offers the attach once; attaching shows the label in the list and in the note row; detaching leaves the note on its session; a deleted course leaves the old label as text.

**Verify.** Repo test already covers the subject write; add a DOM test for the offered-once behaviour and a route test for the PATCH shape. Shot: the note panel with the attach action at 390.

**Depends on.** Nothing for the API half; the deep link needs F14's pattern if both land together. **Size.** M, one PR.

### F7. The break offers the movement prompt the user opted into

**Why.** `packages/core/src/focus/breaks/movement.ts` has no reader. `BreakPanel` (`SessionOverlays.tsx:49`) renders the coffee icon, the countdown and the resume button, and its own doc comment says the movement prompt "is the one the user opted into (movement.ts), and it is absent unless they did", which is currently true only because it is never rendered at all. There is no toggle anywhere: the start summary's break line has interval and length selects only (`SessionStartSummary.tsx:110-150`), and `break-settings.ts` was deleted as a duplicate, so the defaults live in `session.ts`.

**What to change.** Add `movementPrompts: boolean` to `SessionDraft` with a default of `false` (rule 1) and a toggle on the break line of the summary, worded as one sentence. In `BreakPanel`, when the draft has it on, render one prompt from `nextPrompt()` plus its `seatedAlternative`, chosen by break index so consecutive breaks never repeat. The 20 sentences need writing and translating; they must pass `accepts()` (no calorie, weight, posture, pain, injury, health, burn, strain) and each must carry a seated alternative. Add the copy to a lane catalog file, not to `en.ts`/`ar.ts`.

**Done when.** Movement prompts are off for every existing user; turning the toggle on shows one prompt and its seated alternative on each break; nothing is timed, counted or stored; the prompts pass the prohibited-terms check in a test.

**Verify.** Unit test over all 20 prompts with `accepts()`; DOM test that the panel renders nothing when off; `npm run check:i18n` and `npm run check:arabic` green.

**Depends on.** Nothing. **Size.** M (copy is the bulk), one PR.

### F8. Notes that survive offline

**Why.** `packages/core/src/focus/notes/note-sync.ts` has no reader. `SessionNotePanel` saves straight to `/api/notes` through `createAutosaver` and, on failure, shows `NoteError` with a retry while keeping the text in the field (`SessionNotes.tsx:70-120`). Offline that means the user's note exists only in a textarea; a reload loses it. AMB-2604 rules 1, 2, 4, 6 and 7 ask for a local write first, a queue, both versions kept on conflict, a 7-day sync warning and a delete that stays visible until it syncs.

**What to change.** Add a local note store (`packages/core/src/focus/notes/note-sync.ts` already models it: `writeLocal`, `resolveConflict`, `syncWarning`, `deleteOffline`) backed by `localStorage` under a session-scoped key, written by the autosaver before the network call, flushed on reconnect and on close. Show `syncWarning(unsyncedDays)` in the list row, and render a pending-delete row with its undo. A conflict copy is created with the `-conflict-<updatedAt>` id and never deleted by the app. Do not change the API: `createSessionNote` already upserts on the same id, which is what makes a retry safe.

**Done when.** With the network off, a note typed mid-session survives a reload and appears in the list marked unsynced; coming back online syncs it once; two devices editing the same note produce the newer one plus a conflict copy; nothing is dropped.

**Verify.** Unit tests on the pure functions (they exist); a DOM test that stubs a failing `fetch`, reloads, and finds the text; one manual offline run.

**Depends on.** Nothing. **Size.** L, one PR, or two (store, then list surfacing).

### F9. Notes on a shared or borrowed device are session-scoped and cleared

**Why.** `packages/core/src/focus/notes/shared-device-notes.ts` has no reader. The toggle that should drive it exists and is read in three places (`focus.shared.enabled` in `SharedSpace.tsx:26`, `FocusScenePanel.tsx:61`, `FocusLifecycle.tsx:177`), but in the lifecycle it only feeds the end-of-session notice (`line 293`). `SessionNotesList` fetches `/api/session-notes` with no session filter and is rendered inside a `<details>` in the draft state (`FocusLifecycle.tsx:1010-1016`), so on a borrowed device the next person can open every past note by tapping one summary. AMB-2605 rule 6 says past notes are hidden and only the current session shows.

**What to change.** When `focus.shared.enabled` is true: hide the notes list and history `<details>` unless a session is running, filter the list to the current `sessionId`, and keep new note text in a session-scoped store only. Clear on session end, on sign-out and on a manual "Clear this device" action, and word the clear with `clearReport()` (removed local text, no claim that a backup was erased). `keeps` a note to the account only after a sign-in plus an explicit keep.

**Done when.** With the toggle on, a signed-out user sees only the current session's notes and an empty list after the session ends; the clear action removes local text and says only that; with the toggle off nothing changes.

**Verify.** DOM test with the setting on, asserting the list is not reachable in draft and that it shows only the current session's notes; manual sign-out clear.

**Depends on.** F8 (same store). **Size.** M.

### F10. A restored session says so on its record and in the wrap-up

**Why.** `packages/core/src/focus/resume/restore-notes.ts` has no reader. `FocusLifecycle` restores a saved session (`rebuild`, `continueRestored`, `closeRestored`) and posts `restored: true` on the record, but the wrap-up shows only the generic away notice (`sessionEndAwayNotice`, line 288) and never the two sentences the rule specifies: that the session was restored, and that a scene which no longer exists fell back to the default. It also never records the "interruptions were not tracked" note when `autoPause` was off (AMB-2906 rule 7), even though the column `interruptions_untracked` exists.

**What to change.** In `closeRestored` and `continueRestored`, compute `restoredSession({ sceneExists })` and `untrackedNote(draft.autoPause !== false)`, append their notes to the wrap-up's `notes` array, and post `interruptionsUntracked` with the record. That field is missing from the route: `postSessionSchema` in `apps/web/src/server/handlers/sessions/route.ts` accepts `restored` but not `interruptionsUntracked`, while `packages/core/src/focus/session-record.ts:211` and `insertSessionRecord` (`packages/db/src/repos/sessions.ts:150`) already carry it. Add it to the schema and to the `insertSessionRecord` call. `restore-notes.ts` also carries `autoPauseOffered(lockStrict)`: use it to hide the auto-pause toggle in the summary while a strict lock runs.

**Done when.** A session closed by an app quit and reopened within 12 h ends with the restored line; a scene that was deleted adds the fallback line; a session with auto-pause off carries `interruptions_untracked = 1` and says so once; the auto-pause toggle is absent under a strict lock.

**Verify.** DOM test driving the restore offer with a seeded `localStorage` snapshot; route test that `interruptionsUntracked` round-trips through `POST /api/sessions`.

**Depends on.** Nothing. **Size.** M.

### F11. A start that fails says why, and offers a retry

**Why.** `packages/core/src/focus/start/degraded-start.ts` has no reader. Today a blocked audio context, a scene that fails to load, or an offline start are all silent: `begin()` starts the machine and calls `onRequestLegacyStart()` with no diagnosis (`FocusLifecycle.tsx:624-655`). The spec's rule is that a start never fails silently: it starts, says what is wrong, and offers a retry (AMB-2704). Copy for this already exists in the module's `NOTES` map.

**What to change.** Collect the problems at start (`audio-blocked` when `readDeviceSound()` reports a silent device without an allowance, `scene-failed` when the scene module rejects, `offline` from `navigator.onLine`, `planner-loading` while the plan query is pending), pass them to `decideStart()`, and render `decision.note` above the running bar with a retry button when `decision.retry`. Post `recordEntry(decision)` as a record note. While `planner-loading`, use `startOptions()` so the plain start stays available and a start from a block is disabled rather than failing.

**Done when.** Starting with sound blocked shows the tap-first line and still runs; a failed scene start says the default scene is playing; an offline start says it will sync later and the record carries that note.

**Verify.** Unit tests exist for `decideStart`; add a DOM test for the note and retry in the running state; manual with the audio context suspended.

**Depends on.** F1. **Size.** M.

### F12. The weekly review

**Why.** `packages/core/src/focus/weekly-review.ts` has no reader. There is a daily goal page (`apps/web/app/focus/goals/page.tsx`) and a stats page, but nothing asks the weekly question, nothing records a skip, and the "three numbers" the spec asks for are not shown anywhere together.

**What to change.** A card component (place it on `/metrics` or as `/focus/review`; a page of its own is safer than adding a form to the timer surface, which is the reasoning `focus/goals/page.tsx` already states) built from `buildWeeklyReview(week, sessions, question)` with the week's sessions read from `listSessionRecordsBetween(from, to)` and `startMinute` derived from `startedAt`. Suggestions render as plain lines; the question is optional and capped at 500 characters; a skip writes a `SkipRecord` and `shouldPrompt` keeps the week quiet. The review is stored as a page through `reviewPage()`.

**Done when.** On the first day of the user's week at 18:00 the prompt is available; a week with fewer than three sessions shows the short form with no suggestions; a skip stops the prompt for that week; the numbers match `/metrics` for the same range.

**Verify.** The module's tests exist; add a parity test between the review's numbers and the stats route's response for the same week.

**Depends on.** Nothing. **Size.** M.

---

## Group 2 - missing entirely

### F13. The plan link: a migration that carries block state, and a replace that does not wipe it

**Why.** Nothing connects a session to a plan block. `focus_session_records` has no `block_id` (`packages/db/src/schema.ts:4321`), `planned_blocks` has no `status` and no partial time (`schema.ts:10234`, migration `350-planned-blocks.ts`, extended only by `516-planned-block-zone.ts`), and `POST /api/sessions` has no field to accept one (`sessions/route.ts` schema). This is the foundation for F14 to F19 and it must land first, because the moment the columns exist, `replacePlannedBlocks` will destroy them: it deletes the whole day-key range and re-inserts (`packages/db/src/repos/planned-blocks.ts:46`), which is also why every reschedule, rebalance and re-place would silently reset every block to planned. That is the trap to design against, not to discover later.

**What to change.**
1. `packages/db/src/migrations/622-focus-block-link.ts` (next free id: main's highest is `620-capture-conversion.ts`; 621 is claimed by an in-flight lane, so renumber on rebase). Use `ctx.addColumn` as 516 does: `focus_session_records.block_id TEXT`, `planned_blocks.status TEXT`, `planned_blocks.partial_seconds INTEGER`, `planned_blocks.actual_seconds INTEGER`. Additive and idempotent.
2. `packages/db/src/schema.ts`: the four columns on `focusSessionRecords` and `plannedBlocks`, plus `index('focus_session_records_block_idx').on(t.blockId)`.
3. `replacePlannedBlocks`: before the delete, read the rows of the range and index their state by `(date, startMinute)`; after the insert, re-apply `status`, `partial_seconds` and `actual_seconds` to any inserted row with the same `(date, startMinute)`. A block that moved keeps its time but loses its state; that is deliberate, and it must be stated in the function's doc comment and proven by a test, not left to be inferred. Do not carry state across a different date.
4. `packages/core/src/planner/block-rows.ts`: `blockGeometryId` is the only stable key today (`<startMinute>-<endMinute>`), and `rowsToStored` drops a row whose base block is gone. Extend `PlanStoredBlock` with the three state fields and carry them through `storedToRows`/`rowsToStored` the same way `label` and `source` are carried, so a reschedule does not lose them in the model either.
5. `insertSessionRecord` in `packages/db/src/repos/sessions.ts` and `rowToRecord`: accept and return `blockId`.

**Done when.** A block with `status = 'done'`, `partial_seconds = 900` and `actual_seconds = 1500` survives `replacePlannedBlocks` with the same geometry; the same block moved to another start minute comes back `status = 'planned'` with the partial and actual cleared; a session record with `block_id` round-trips through `POST` and `GET /api/sessions`; `npm run check:migration-order` and `npm run check:callers` are green.

**Verify.** New tests in `packages/db/tests/planned-block-zone.test.ts` style (same harness, one transaction): carry-forward, moved block, tombstoned session ignored. One route test for `block_id`.

**Depends on.** Nothing. **Blocks.** F14, F15, F19. **Size.** M, one PR. Land it alone, with its first reader and writer in the same PR only if the reviewer insists; otherwise F14 follows immediately.

### F14. Start a session from a plan block

**Why.** `start/planner-handoff.ts` and `plan-handoff/plan-start.ts` have no readers, and no surface offers it. `TodayBlocksCard` (`apps/web/src/components/planner/TodayBlocksCard.tsx`) lists today's blocks with only two actions, "start at" and "finished early", both of which are reschedule calls. A learner reading their plan has to retype the title and the length into the focus page, and the plan never learns the session happened. AMB-1801 and AMB-2702.

**What to change.**
1. A "Start this block" action on each block row in `TodayBlocksCard`, linking to `/focus?block=<id>`.
2. `page.tsx`: parse `?block=` beside the existing `parseHabitStartQuery` call (line 351), fetch the block (add `GET /api/planner/blocks/:id` or reuse the range GET and pick), and pass it to `FocusLifecycle` as `block`.
3. A mapper from `PlannedBlockRow` to `PlannerBlock` (`id`, `subject = label`, `plannedMinutes = minutes`, `window` built from `date` + `startMinute`/`endMinute` in `planningZone`, `state` from `status`). Put it in `packages/core/src/focus/plan-handoff/` next to the rule, not in the component.
4. In `FocusLifecycle`, apply `prefillFromBlock` (plus `prefill` from `plan-start.ts` for the 5-minute floor and its note) to the draft on mount, and show `shouldWarn(now, block, warned)` once when the start is outside the window.
5. On `begin()`, PATCH the block to `in-progress` and, if it was already in progress, ask once (`secondSessionOnBlock`).
6. `postRecord` sends `blockId`.

**Done when.** From the planner, a block titled "Biology - cell division, 45 min" opens `/focus` with that task and 45 minutes prefilled, both editable; starting it marks the block in progress and the record carries its id; starting a 3-minute block starts at 5 with the stated note; starting outside the block's window warns exactly once; a second session on the same block asks once and leaves one status.

**Verify.** Unit tests on the mapper and on the floor; a DOM test that the prefill lands in the summary; a route test for the status PATCH; a shot of `/focus?block=...` prefilled.

**Depends on.** F13. **Size.** L, one PR.

### F15. The session writes itself back to the block, once

**Why.** `plan-handoff/write-back.ts` has no reader. Without it the planner cannot tell a block the user finished from one they never opened, and "planned vs done" stays a fiction. AMB-1804.

**What to change.** At `finish()` in `FocusLifecycle`, call `writeBack({ blockId, actualSeconds, plannedMinutes, editedByHand })` and PATCH the block with `status`, `partial_seconds` and `actual_seconds`. Set `endedEarly` on the record at the same moment when the session ended before its planned length: the column exists (`focus_session_records.endedEarly`) and `insertSessionRecord` writes it, but `postSessionSchema` does not accept it and no caller sends it, so today every early end is stored as a normal one. Key idempotency on the session record, not the block (`session:<recordId>:write-back`), because a block's geometry can change under it. Handle the three exits the rule names: a deleted block (404) leaves the record's `block_id` and puts the minutes in the planner's unassigned row for that day; a hand-edited block keeps the user's edits and adds the time, with `historyNote` shown; a failed write keeps the record, sets a pending mark, and retries on the next `/focus` and `/planner` open (a small `localStorage` queue is enough). `TodayBlocksCard` then shows planned and actual minutes per block, and a short "N min not on a block" line for the day.

**Done when.** A normal end marks the block done with both numbers; an early end leaves it in progress with the partial time; ending twice adds nothing; a block deleted mid-session is not recreated and its time appears as unassigned; a failed write is retried on the next open and the pending mark clears.

**Verify.** Handler tests for the four cases; a DOM test for the planned/actual row; a shot of the planner with one done, one partial and one unassigned.

**Depends on.** F13, F14. **Size.** L.

### F16. The plan strip on the focus screen

**Why.** This is the "plan strip": the current block and the next one, on the screen where the session runs. `plan-handoff/ambient-read.ts` and `plan-cap.ts` have no readers, and `/focus` imports nothing from the planner. The consequence is that a learner in a session has no idea what comes next unless they leave the screen, which is exactly what a session should not ask for. AMB-1800 and AMB-1806.

**What to change.** A new `apps/web/src/components/focus/PlanStrip.tsx` rendered above the start summary on `/focus`, reading `/api/planner/blocks?from=today&to=today` and mapping rows to `PlanBlockView`. Render at most three lines (current, next, and the one after that if it starts within two hours), one plain count line from `remainingText(remaining)` ("2 more blocks in your plan"), never a carousel and never scrollable. Refresh on `PLAN_REFRESH_MINUTES` (5) while the page is open, and cache the last read in `localStorage` under a day-scoped key so the strip renders offline (`readsLocally()`). No plan means nothing rendered, not a prompt to plan.

Note a real defect to fix in the same PR: `visibleBlocks` in `plan-cap.ts` filters `startsAt >= now`, so it drops the current block, and it has no two-hour window, no cancelled-block skip and no overlap marker, all of which AMB-1806 rules 1, 4 and 5 require. Fix the rule and its tests before wiring the component, or the strip will be wrong in the state that matters most.

**Done when.** With five blocks today the strip shows at most three plus the count line; with none it renders nothing; a block that already ended is never shown as current; two overlapping blocks show one overlap marker; offline it renders the cached plan; nothing on the strip is a link that leaves the running session.

**Verify.** Unit tests on the fixed `visibleBlocks` (current included, window, cancelled, overlap); a DOM test for the empty case; shots at 1280 and 390 (see F23).

**Depends on.** F13 (for `status`). **Size.** M.

### F17. Plan changes during a session, applied quietly

**Why.** `plan-handoff/plan-changes.ts` has no reader. Today the plan strip would go stale for the whole session, and a block deleted in another tab would keep showing. AMB-1802's rules are precise about the manner: detected on the refresh, no animation, no sound, never confirmed mid-session, the wrap-up carries a single note.

**What to change.** In `PlanStrip`, diff the refreshed list against the shown one and apply `titleChange` (the displayed title follows the plan, the session task does not), `afterBlockDeleted` (the session keeps running, the line goes), `startsInsertedBlock()` (never), and `whileLocked(lockActive)` (hold while the focus lock is on; the page already knows `activeLock`). Pass `wrapUpNote(changed)` up to `FocusLifecycle` so the wrap-up says the plan changed once.

**Done when.** Deleting the current block in another tab removes its line within five minutes and leaves the session untouched; renaming it changes the strip and not the session's task; nothing is announced with sound or animation; the wrap-up notes the change once.

**Verify.** Unit tests exist on the rule; add a DOM test with a stubbed second fetch returning a changed list.

**Depends on.** F16. **Size.** M.

### F18. A suggestion when the day has no block

**In the tree.** Built; `FocusPlanSuggestion` in `apps/web/src/components/focus/FocusPlanStrip.tsx`. See the table above for the proof, including what is not shot.

**Why.** `plan-handoff/suggestion.ts` has no reader. A learner with an empty plan gets nothing from the app at the moment they most need a nudge, while their own history holds the answer. AMB-1803.

**What to change.** One line on the `/focus` draft state, built by `suggest()` from the user's own past sessions (read `/api/sessions?from=<30 days ago>&to=today`, derive `hour` from `startedAt`), with the basis stated ("based on your last 6 sessions"). Accept prefills the start summary and starts nothing. Two ignores hide it (`IGNORES_BEFORE_HIDDEN`), the counter and the on/off switch live per user (`offSwitchScope()`), and nothing is offered on a day with any block or under five past sessions.

**Done when.** With five or more sessions in the last month at this hour and no block today, one line appears with its basis; accepting prefills and does not start; ignoring twice hides it for good until re-enabled; a day with a block shows nothing.

**Verify.** Unit tests exist; a DOM test for the three states; a copy review (no comparison, no missed block).

**Depends on.** F16 for placement (or place it in the summary). **Size.** M.

### F19. Planned versus done, the week view

**Why.** `plan-handoff/weekly-view.ts` has no reader. After F15 the data exists and nobody can see it: the planner shows today, `/metrics` shows focus stats, and nothing shows the two together. AMB-1805.

**What to change.** Seven day rows, three numbers each (`dayNumbers`), with unplanned minutes counted and marked inside the focus total, zeros on a day with no plan, no percentage and no grade (`completionPercentage()` and `grade()` return null for a reason), and the week starting on the user's first day (`weekStart`). Place it on `/focus/review`, read only, which is the weekly review (AMB-904). Not on `/planner` under the blocks card: that was written before `/focus/review` existed, and the weekly framing belongs on the review page rather than duplicated under today's blocks.

**Done when.** A week with two planned days and one unplanned session shows the three numbers per day, the unplanned minutes marked, and the focus total matching `/metrics` for the same range.

**Verify.** A parity test against the stats aggregates; shots of an empty week and a busy week.

**In the tree.** Built in #2083: `apps/web/src/components/planner/PlannedVersusDone.tsx`, mounted at `apps/web/app/focus/review/page.tsx` and linked from the nav as Weekly review, with `apps/web/tests/weekly-review-parity.test.ts` as its parity test. The "no reader" above is the audit's problem statement, not the current state.

**Depends on.** F13, F15. **Size.** M.

### F20. Paired sessions: two people, one start moment

**Why.** All seven `partner/*` modules have no readers and there is no pairing surface anywhere: `pairing.ts` (two devices confirm, three facts shared, the pairing ends with the session), `timing.ts` (a fixed shared second, each device counting in its own language, no length ever changed by the pairing), `privacy.ts` (only running, ended and the planned end time cross the wire), `early-end.ts` (one line, no reason, the other session untouched), `membership.ts` (workspace membership is the only route in), `shared-device.ts` (hidden until sign in, no name on a shared display), `claims.ts` (no accountability promise, no shared goal, no history of the other person). This is a whole feature, not a fix, and it is the one that needs a decision before code: the only realtime transport in the tree is the `StudyRoom` Durable Object in `apps/worker/src/study-room.ts` (seats, presence, chat, an authoritative `SharedTimer`), and nothing in the repo shows the worker deployed. Confirm that before building on it.

**Decision (2026-12-08): option 2, pairing over the app's own HTTP API with short polling.** Decided 2026-12-08 by Instinct under the Learning Hub decide-alone rule, after weighing the three options below, so this is a product decision rather than a lane's choice.

1. Reuse the `StudyRoom` Durable Object as a two-seat room: uncomment the Durable Object bindings in `apps/worker/wrangler.toml`, deploy the worker, and pair over the presence frames the object already validates. Richest option and it also gives F21 its transport, but it needs a Cloudflare account and a deploy before any of it is code, and a live service to own.
2. Pair over the app's own HTTP API with short polling. **Chosen.**
3. LAN or local sync between the two devices. Matches the LAN-sync direction in the product vision, but that transport does not exist yet, so it is a project rather than a section.

Why 2: the Durable Object bindings in `apps/worker/wrangler.toml` are commented out ("Commented out for crash-reporter-only mode"), so the worker cannot host a room today and nothing in the repo shows it deployed. Option 2 needs no new service: a `focus_pairings` table (workspace, two actors, state, planned end, expiry), invite/confirm/end routes, and a poll of a few seconds while paired. The shared start moment is an instant the server names in the confirm response, so both devices count to the same moment instead of both pressing at once, which is what "one start moment" means and what the polling granularity would otherwise break.

The one contract that has to be right now, because it is what lets option 1 replace the transport later without touching the surface: **the three facts cross the wire through the serializer that already exists**, `payload()` in `packages/core/src/focus/partner/privacy.ts`, whose `PAIRING_PAYLOAD_FIELDS` is `running`, `ended`, `plannedEndMs` and whose `NEVER_SHARED` list is the rule for what may not be added. A transport that builds its own frame is a second contract, and the frame shape is asserted in a test against that module. Anything that needs a fourth fact is a new decision, not a field.

Two further decisions belong here rather than in a thread, because both shape the surface:

1. **A pairing is a named pair.** One member invites one named member of the same workspace. The rules already say this: `canPair` in `membership.ts` requires `sharedWorkspace && invitedIsMember`, `invite(id, invitedBy, invited)` in `pairing.ts` takes the invitee by name, and `pairingByAddress()` returns false. An open invite any member may accept is not this feature: it turns a two-person commitment into a lobby, and it lets a member be paired with someone they did not choose.
2. **An unconfirmed invite lives ten minutes, then expires and is marked expired, never deleted**, so the surface can say they did not answer instead of showing nothing. Ten because the thing being paired is happening now: an invite accepted forty minutes later pairs two people at two different moments, and the shared start instant would then count to a time one of them has already passed.

**Finding, before the build:** `INVITE_EXPIRY_MINUTES` in `timing.ts:11` is 5 and `inviteExpired` reads it, which contradicts the ten minutes above. The constant and the test that pins it change in F20's implementation; it is not a default a transport may pick. Everything else in `partner/*` agrees: `MAX_PAIRING_PEOPLE` is 2, `PAIRING_COUNTDOWN_SECONDS` is 3, and `privacy.ts` already holds the three-fact serializer.

**What to change.** A "Study with someone" action on the `/focus` draft state, listing workspace members; a pairing request the other person confirms; a shared start moment with `ROOM_COUNTDOWN_SECONDS` (3) counted per device; three facts on the wire and nothing else; an early end that shows one neutral line; the pairing torn down when the session ends. Server side: a small presence channel (reuse the room object with a two-seat room, or a sibling object) carrying exactly `running`, `ended` and `plannedEnd`. No names on a shared display, no reason on an early end, no history of the other person afterwards.

**In the tree (2026-12-08).** Option 2 is built, and the row above described the tree before it existed. What is there: migration 809 and `focus_pairings` (schema file 76), `packages/db/src/repos/focus-pairings.ts`, and the routes `GET`/`POST /api/focus/pairings`, `POST /api/focus/pairings/:id/confirm`, `POST /api/focus/pairings/:id/end`, `POST /api/focus/pairings/:id/length` and `GET /api/focus/pairings/:id`. The poll answers `pollFrame` from `lifecycle.ts` verbatim - the three facts and nothing else, so no route builds a frame by hand and a fourth field would have to arrive by changing `privacy.ts` and its test. The invite names a **person**: `POST` takes the actor id the roster returned and `memberIdForActor` is the seat check, so an account with two seats is one person in the picker rather than two. `GET /api/focus/pairings/members` answers the roster keyed by actor id, and `GET /api/focus/pairings/:id` answers the invite's own record to one of its two people, which is how the card names whoever asked without putting a name on the frame. The surface is `apps/web/src/components/focus/StudyWithSomeone.tsx` on the `/focus` draft state, with `focPhone.pair.*` in both locales, and the pairing is torn down when a session ends (`endOpenPairingsForActor` from `PATCH /api/focus/[id]`). `INVITE_EXPIRY_MINUTES` is 10, as the finding above required. All of `partner/*` that a surface can express now has a product reader: `lifecycle.ts` and `timing.ts` in the routes, `pairing.ts` on the end route, `early-end.ts` through `endPairing()` and painted by the card as the line the end route answers with, `claims.ts`'s own sentence painted under the card's header while a pairing is live, and `shared-device.ts` deciding that a shared device shows the state and no name - the invite picker, which is nothing but names, is replaced by a line saying where the invite belongs. `packages/core/tests/focus-pairing-copy.test.ts` pins both sentences to the modules, so a card that drifts from the rule fails there. **Decision (2026-12-08): pairing is invite-only, and permanently so.** A pairing is a named person chosen by the person pairing. There is no stranger or public pairing surface, and none is planned: a stranger surface would have to reopen `privacy.ts`'s three-field frame and the shared-device rules for a case nobody has asked for. `membership.ts` therefore stays the guard it already is - `sharedWorkspace && invitedIsMember`, enforced by the invite route's seat check and `openPairing`'s own refusal - and `canPair` has nothing to decide until a non-invite surface exists, which is a decision not to build one rather than a gap. It is the one module in `partner/*` without a product reader, by that decision rather than by omission.

**Owed (2026-12-08).** The two-browser run: two signed-in members pairing, starting within the same second, each seeing the other as running, each session ending on its own. It is owed to the render lab, not done here, and the runbook for it is with them. The DOM test for the card (`apps/web/tests/study-with-someone.test.tsx`, 12 cases) has been run and passes; it was written before it was ever executed, which is why this line said otherwise.

**Done when.** Two signed-in workspace members can pair, start within the same second, see each other as running or ended, and have their sessions end independently; a stranger outside the workspace cannot be invited; nothing but the three facts appears in the payload (assert on the frame shape); the pairing leaves no trace after the session.

**Verify.** Run green on 2026-12-08: the DOM test for the invite, the confirm and the name on the card (`apps/web/tests/study-with-someone.test.tsx`, 12 cases) and the frame-shape assertion that pins the three fields (`packages/core/tests/focus-pairing-privacy.test.ts`, 5 cases). Those two prove the card and the wire: an invite names a person, the confirm puts both cards in the running state, and the payload carries `running`, `ended` and `plannedEndMs` and nothing else. Neither can show two devices counting to the same instant - one process, one clock - so the manual two-browser run above is still owed to the render lane, and the runbook for it is with them.

**Depends on.** Nothing now - option 2 needs no deployed service. **Size.** L, several PRs.

### F21. A room should be a session

**In the tree.** Not built. It rides the transport F20 decided on (option 2, the app's own API), so it is the next PR after F20's pairing lands, and it must not open a second transport of its own.

**Why.** Rooms exist and sessions do not meet them. `/rooms/[code]` renders seats, the queue, mute, host handover and chat from `apps/web/src/components/rooms/RoomScreen.tsx`, the room object owns an authoritative shared timer (`apps/worker/src/study-room.ts`, `core/ambient/shared-timer.ts`, `StudyRoomState.timer`), and `RoomScreen` never reads `room.timer`, so the shared timer has no client at all. Meanwhile `/focus` keeps its "room" in `localStorage` (`focus.lock.room`, `joinRoom`/`leaveRoom` from `core/focus-lock/room-lock`, page lines 51 and 400): joining a room there sets a local flag and nothing else, and `focus_session_records.room_id` is accepted by `POST /api/sessions` but never sent by any caller (grep `roomId` across `apps/web/src` finds only the route). `room-start.ts`, `room-clock.ts`, `room-breaks.ts` and `room-presence.ts` have no readers. So the five room rules that exist describe a room the app does not have.

**What to change.** (1) Render the room timer from `room.timer` plus a measured clock offset in `RoomScreen`, with the host's start/pause/resume actions sent as `HostAction` frames (the object already validates them). (2) When a block starts and the person is in a room, start their own `FocusSession` and post the record with `room_id`. (3) Replace the `/focus` room toggle with a join that actually connects (or remove it and link to `/rooms`), so no screen claims a room the person is not in. (4) Wire `room-breaks.ts` (breaks are per device, the room scene does not change, a break does not remove anyone), `room-presence.ts` (presence only, never a reason, removed after 30 minutes away with a neutral note, the room keeps running) and `room-start.ts` (only planned length and start moment shared, per-device ready check, late joiner starts at join time, leaving does not end the session).

**Done when.** A person in a room sees the same timer as everyone else within a second; their own session record carries the room id; their break changes nothing for anyone else; a long interruption shows presence and eventually a neutral "Left the room" without ending their session; leaving the room keeps the session running.

**Verify.** Worker tests exist for host tools; add a client DOM test with a stubbed socket; a manual two-browser run; a shot of the room with the timer at 390.

**Depends on.** The deployed worker (same prerequisite as F20). **Size.** L, several PRs.

### F22. Moving a running session to another device

**Why.** `resume/device-move.ts` has no reader and there is no transport that could carry a session between two devices. AMB-2902 is explicit that it is a move and not a copy: the timer position, the subject and the break rhythm travel, the scene and sound stay, the first device stops and says only that it moved, and notes stay where they were written. Building this without a sync channel would produce two devices both counting the same session.

**What to change.** Nothing until a sync transport exists. When it does: publish the moved-session payload (`movedSession`), reconcile breaks with `reconcileBreaks` and show its one note, stop the first device with `afterMove`'s line, and keep notes local.

**In the tree (2026-12-08).** Both halves, on F20's transport. The move is its own frame and its own table: migration 812 and `focus_session_moves` (schema file 77), migration 815 adds `planned_minutes`, `packages/db/src/repos/focus-session-moves.ts`, and the routes `GET`/`POST /api/focus/moves` plus `POST /api/focus/moves/:id/claim`. `MovedSession` carries the position, the subject, the break rhythm and the length - the four things a session is - and still not the scene, the sound or the volume (`LOCAL_TO_DEVICE`) and not the notes (`notesFollowSession() === false`), because those are the room and where the notes were written. The device that gives the session away posts that frame from the running bar, calls `recordMove` on the 201 and stops with `discard()`, writing no record: the session is not over, and a record there would count it twice. A tab in the draft state reads for a waiting move on arrival and again when the person comes back to the tab, and continues it only when pressed - a claim is permanent - at which point `resumeFromMove` in `device-move.ts` builds the machine and `useGlobalTimer.startAt` starts this device's clock at the moved position with no server row. `MovedSessionNotice` now has a writer in production, which it did not have before.

**Owed (2026-12-08).** Both test files have now been run and pass: `apps/web/tests/dom/focus-move-client.test.tsx` (6 cases) drives both halves at the component, and `packages/core/tests/focus-device-move.test.ts` (14 cases) names what the receiving device builds. Four of their cases failed when first executed and were fixed at the cause in #8415; the rhythm note was then found painted in the draft block rather than in the running bar, which is the state the person is not in after a claim, and fixed in #8418. Still owed: the two-device run, the only thing that can show a session actually continuing on another device - the runbook for it is with the render lane. The claim card also reads only on arrival and on returning to the tab, so a move published while the tab is visible arrives at the next return rather than within `MOVE_WINDOW_SECONDS`, and that window is 15 seconds, which the runbook has to respect.

**Done when.** Two of one person's devices, signed in as that person, can move a running session: the first stops and says only that it moved, the second continues at the same position, subject, rhythm and length, and exactly one session record exists afterwards. Not shown yet.

**Verify.** Run green on 2026-12-08: `apps/web/tests/dom/focus-move-client.test.tsx` (6 cases) and `apps/web/tests/dom/focus-moved-session.test.tsx` (3 cases) with `packages/core/tests/focus-device-move.test.ts` (14 cases). What those prove: the giving device posts the frame, records the move, stops and writes no record of its own; the receiving device claims once and continues at the moved position, on its own break rhythm, at the length that travelled rather than a default; and the sentence about the rhythm is on screen exactly once while the session runs and gone once it ends. What they cannot prove: that a session continues on another device, because both halves run in one process against a stubbed transport. That is the manual two-device run, still owed to the render lane, and the only thing that can show the one record.

**Depends on.** Nothing now; it rides F20's transport. **Size.** L.

---

## Group 3 - screens that exist and have never been looked at

### F23. Shoot the session states at 390 and in Arabic, then fix what the shots show

**Why.** `apps/web/tests/ui/visual-redesign.spec.ts` covers `/focus` at 1280 dark and light and at 390 dark, and asserts no horizontal overflow, but it only ever sees the **draft** state: no session running, no break, no wrap-up, no note panel, no reflection, no restore offer. Those are the states where a session actually lives, and nobody has rendered one. `docs/render-verification.md` asks for both viewports, both themes, both languages and every state; the focus page is at none of the state rows.

**What to change.** A new spec, `apps/web/tests/ui/focus-session-states.spec.ts`, that drives the page through the states and shoots each: draft, countdown, running with the notes panel open, break (fixed and open-ended), wrap-up (short version and full), reflection, restore offer, and the notes list with one note. Matrix: 1280 dark, 390 dark, 390 light, 390 Arabic (`language.locale` set through `useStoredSetting`, the same way `dashboard-ar-shots.spec.ts` does it). Assert on each shot: no horizontal overflow, no element with an `h1` missing, and no rendered string matching a dotted key pattern (a cheap raw-i18n-key check). Then read the pixels and file what is wrong as follow-ups on this same issue.

**Done when.** Every state above has a shot at 390 in Arabic and at 1280 dark, the overflow assertion passes in all of them, and the shots are attached to the PR.

**Verify.** `npm run test:ui --workspace @learning-hub/web -- focus-session-states`.

**Depends on.** F1, F2, F3, F10 (the states are being changed). **Size.** M for the spec, plus follow-ups.

### F24. The start screen at 390: one primary action, no overflow

**Why.** The draft state at 390 currently stacks: the mixer, a breathing-break button, an immersive-scene link, the five summary lines plus countdown, auto-pause, DND and the phone protocol, then the preset row, the task field, the ETA and a second start button. It has never been shot at 390 in Arabic, where the labels are longer. AMB-2700 rule 5 wants the start action first in focus order and visually last, which the component does with `order` classes, but the duplicate button (F1) puts a competing primary in the middle of the page.

**What to change.** After F1 and F2, re-shoot and fix: one primary button, the protocol collapsed behind a summary, the summary lines at 44px tap targets (`npm run check:touch-targets`), and `dir="auto"` on the task label and on any user text in the summary.

**Done when.** At 390 in Arabic and English the page has one primary action above the fold, no overflow, and every control is reachable by keyboard in a sensible order.

**Verify.** The spec from F23 plus `npm run check:direction` and `npm run check:touch-targets`.

**Depends on.** F1, F2, F23. **Size.** M.

### F25. The empty and broken states nobody has rendered

**In the tree.** Built at `48bda532b` (#7387): the four states are shot in `apps/web/tests/ui/focus-session-states.spec.ts`, at lines 315, 326, 342 and 356.

**Why.** Four states have no design and no shot: a day with no plan (the strip must render nothing, AMB-1800 rule 4), a user with no notes and no history (both lists are inside `<details>` and show whatever their empty branch does), a scene that no longer exists (the restore fallback, F10), and a block deleted mid-session (F17). Each has a rule that says what it must not do, and none has been seen.

**What to change.** Render and shoot each; fix whatever the shots expose (missing empty copy, a summary that opens to an empty panel, a fallback that says nothing).

**Done when.** Each of the four states has a shot at 390 and a stated line of copy; none of them shows an empty box without words and none shows a prompt to plan where the rule forbids it.

**Verify.** Extend F23's spec with the four states.

**Depends on.** F16, F17, F10. **Size.** S.

---

## Order I would land them

1. F1, F2 (one start, one length) - smallest, fixes two real defects, unblocks every shot.
2. F13 (migration) alone, then F14, F15, F16, F17, F19 (planner handoff, in that order; F16 can run parallel to F15 once F13 is in).
3. F3, F4, F5, F10 (honest end states) in parallel with the handoff work; they touch `FocusLifecycle` and will conflict with each other if two lanes take them at once.
4. F6, F7, F8, F9 (notes and breaks).
5. F11, F12, F18.
6. F23 as soon as F1 and F2 land, so later PRs can show their state; F24 and F25 after it.
7. F20, F21, F22 last: each needs a decision or a transport that does not exist yet.

Every PR in this section records, in its own body, the row id it closes and the code path that proves it, in the same shape AMB-4's Verify line uses. The `Baseline:` lines this section used to require went with the spec folder at `97ddee95b`, and `npm run check:spec` no longer exists, so there is no line to update and no scan to run.

