# Focus wiring backlog

The core focus rules in `packages/core/src/focus` were written from spec 08 and unit tested, but a lot of them were never called by a screen. `/focus` had reimplemented the same rules inline. This is the per-module disposition, kept so the next person does not have to rediscover it.

Measure with `node scripts/module-callers.mjs packages/core/src/focus`. A module counts as reached when production code reaches it; a unit test importing it does not count. `scripts/module-callers-baseline.json` is the ratchet and is not edited by hand.

**Where this started:** 96 modules in the directory, 64 with no production reader. Blind spots were checked first and account for none of them: every computed `import()` in production is a test loading a route handler, Next file routing already makes the page and route files entries, and grepping every tracked production file in `apps/`, `packages/` and `plugins/` for each module's basename and path turned up only word matches and `/focus` UI copy.

**Where it stands:** 64 unreachable, now 27. This file covers `packages/core/src/focus` only; `docs/wiring-backlog.md` is the whole-tree analysis. Every row below is one of: wired, deleted, or deliberately left with a reason.

## Wired

| module                                    | reached from                                                                                                                                                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `breaks/break-state`                      | `apps/web/src/components/focus/SessionOverlays.tsx` (BreakPanel), `FocusLifecycle.tsx`                                                                                                          |
| `breaks/break-boundary`                   | `packages/core/src/focus/session.ts` `tick()`                                                                                                                                                   |
| `end/break-offer`                         | `SessionOverlays.tsx` (the wrap-up break action)                                                                                                                                                |
| `end/end-note`                            | `SessionOverlays.tsx` (`END_NOTE_MAX_CHARS`, `clampNote`, `nextPrompt`)                                                                                                                         |
| `end/wrap-up`                             | `SessionOverlays.tsx` (`wrapUpView`)                                                                                                                                                            |
| `start/discard`                           | `FocusLifecycle.tsx` (`discardPlan`)                                                                                                                                                            |
| `start/start-summary`                     | `apps/web/src/components/focus/SessionStartSummary.tsx` (`SUMMARY_LINE_ORDER`)                                                                                                                  |
| `notes/note-capture`                      | `focus/session-notes.ts` imports `NOTE_MAX_CHARS` from it and re-exports it                                                                                                                     |
| `notes/notes-list`                        | `focus/session-notes.ts` imports `DELETE_UNDO_SECONDS` from it as `NOTE_UNDO_SECONDS`                                                                                                           |
| `notes/reflection`                        | `focus/session-notes.ts` imports `REFLECTION_TIMEOUT_SECONDS` and `shouldShow` from it                                                                                                          |
| `resume/break-away`                       | `focus/interruption.ts` imports `STALE_BREAK_MINUTES` from it                                                                                                                                   |
| `habit-link/routine`, `habit-link/review` | `habits/scene-link.ts` takes `ROUTINE_MAX_STEPS` (3), `ROUTINE_STALE_HOURS` (6) and `HABIT_TIME_WINDOW_DAYS` (30) from them, so the habits screen and routines read one definition              |
| `resume/interruption-record`              | `focus/interruption.ts` imports `addInterruption`, `emptyRecord` and the diagnostics retention from it; `InterruptionTracker` accumulates through `addInterruption` instead of its own counters |
| `plan-handoff/ambient-read`, `plan-handoff/plan-cap` | `apps/web/src/lib/focus-plan.ts` (`focusPlan`) reads today's `planned_blocks` for `/focus`: which block is running, which is next, the three the screen shows and how many the cap leaves out; `components/focus/FocusPlanStrip.tsx` draws it |
| `plan-handoff/plan-start` (`prefill`) | `focus-plan.ts` `startFromBlock` turns a block into the start screen's task and length, and the five minute floor and its note come from the module |
| `plan-handoff/plan-changes` | `focus-plan.ts` `planRefreshIntervalMs` sets the plan query's refresh, `titleAfterRefresh` follows a block renamed in another tab, and `planChangedNote` decides whether the strip carries the line after a session |

`break-boundary` rule 4 is wired end to end: `buildSessionRecord` splits break time at 40 percent of session time, `POST /api/sessions` takes `breakSeconds`, and migration 616 adds `focus_session_records.away_seconds`. Pinned by `apps/web/tests/session-away-seconds-api.test.ts`. Rules 1 and 3 already hold by construction (a break closes at the end time; a fixed length break never extends the session).

The plan strip is pinned by `apps/web/tests/focus-plan.test.ts` (the rules the screen asks) and `apps/web/tests/focus-plan-strip.test.ts` (the rendered copy in both languages, and that the page and the strip keep asking the modules instead of deciding for themselves). It is hidden while `focus.shared.enabled` is on, which is what that setting promises about the plan. The Arabic shot comes from `apps/web/render-preview/focus-plan.html` driven by `shoot-focus-plan.cjs`.

Reachability is proved by DOM tests that render the real `/focus` tree, not by unit tests: `apps/web/tests/focus-wrap-up-and-break.test.ts`, `apps/web/tests/focus-start-summary.test.ts`. The core modules above are covered by the existing `packages/core/tests/focus-*` suites, which pass unchanged after the swap.

## Deleted

Each had one unit test and no other reader. The test was deleted with the module. The reason is also in the commit message.

| module                                                                                                                                                    | why                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `offline/cache`, `offline/clock-problem`, `offline/limits`, `offline/reconnect`, `offline/room-offline`, `offline/session-offline`, `offline/status-line` | A focus session never needs the network, so there is no offline queue for it to own, and `OfflineBanner` plus `platform/connectivity` already own the connection line. Nothing would ever call these. |
| `breaks/nudge`                                                                                                                                            | The app auto-starts the break at the boundary and never nudges. Its chime forms also contradict the existing rule of exactly three sounds.                                                            |
| `session-export`                                                                                                                                          | It emits CSV; the history panel's export button already emits a text table through `exportHistoryTable`. Changing the file users download is not a wiring decision.                                   |
| `breaks/break-statement`, `end/wrap-up-limits`                                                                                                            | Copy checklists with no runtime consumer. Their rules are enforced by the DOM tests for the panels they describe.                                                                                     |
| `end/end-source`                                                                                                                                          | Distinguishes tray, mini-window and second-device ends. None of those surfaces exist in the web app.                                                                                                  |
| `history/record-merge`                                                                                                                                    | No merge path exists; device sync does not merge records.                                                                                                                                             |
| `habit-link/attachment`, `habit-link/habit-start`, `habit-link/shared-device`                                                                             | Superseded by `habits/scene-link.ts` (`resolveHabitLink`, `offerSession`, `visibleHabitLinks`, `clearHabitLinksOnSignOut`), which the habits screen calls and `habit-scene-link.test.ts` covers.      |
| `habit-link/missed`, `habit-link/not-linking`                                                                                                             | Copy checklists and `false`-returning constants. The habit link copy test over both catalogs enforces the same wording rules.                                                                         |
| `breaks/break-settings`                                                                                                                                   | The defaults (45 min, 5 min) equal the session machine's; `nudgeForm` belongs to the deleted nudge. Per-mode settings are the session presets.                                                        |
| `audit/edit-audit`                                                                                                                                        | The history view is read-only on purpose ("Nothing here edits a record"), so there is nothing to audit.                                                                                               |

## Left in place, waiting on storage

| module | what it needs |
| --- | --- |
| `plan-handoff/write-back`, `plan-start` rules 2, 3 and 7 (`blockStatusAfterEnd`, `partialTime`, `secondSessionOnBlock`) | `planned_blocks` has no status and no partial-seconds field, and `focus_sessions` has no block id, so a session's outcome has nowhere to land. Reading these rules without writing them would be a claim the storage cannot keep; one migration (a block id on the session, a status and partial seconds on the block) unblocks all of them. |
| `plan-handoff/suggestion` | Needs the history read it asks for (`MIN_PAST_SESSIONS` five past sessions) and a per-user switch that turns itself off after two ignores; the focus screen has neither yet. |
| `plan-handoff/weekly-view` | Needs a weekly surface that shows planned against done. `/weekly` shows focus minutes only, and the day ledger carries no planned figure to put beside them. |

## Left in place, waiting on a surface

Spec'd work, not dead code. Building these means building the screen they belong to, which is a product decision.

| module                                                                                                                                                                                         | waiting on                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `partner/claims`, `partner/early-end`, `partner/membership`, `partner/pairing`, `partner/privacy`, `partner/shared-device`, `partner/timing`                                                   | A focus-partner surface. Spec 08 file 36 exists; nothing renders it.                                                                                          |
| `plan-handoff/ambient-read`, `plan-handoff/plan-cap`, `plan-handoff/plan-changes`, `plan-handoff/plan-start`, `plan-handoff/suggestion`, `plan-handoff/weekly-view`, `plan-handoff/write-back` | The ambient screen (spec 08 file 18). The planner page exists and has blocks, but nothing there hands a block to a session and no component references focus. |
| `breaks/room-breaks`, `start/room-start`, `resume/room-presence`                                                                                                                               | A room in the focus flow.                                                                                                                                     |
| `resume/device-move`                                                                                                                                                                           | AMB-2902, resuming on another device. Needs sync infrastructure that does not exist.                                                                          |
| `notes/note-sync`, `notes/shared-device-notes`                                                                                                                                                 | AMB-2604 and AMB-2605. `session-notes.ts` says in its own header that both are unimplemented because they need sync infrastructure and a device mode.         |
| `breaks/movement`                                                                                                                                                                              | Content: 20 prompts plus seated alternatives in both locales. Assigned separately.                                                                            |

## Left in place, duplicate of a rule that is already wired

Swapping one copy for the other moves the number without changing what runs, and deleting the wired copy before the copies agree on the rule would change `/focus` silently.

| module                  | the wired copy that already does it, and how they differ                                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notes/note-subject`    | `session-notes.ts` validates subjects as `{kind, id, label}`; this module models `{subjectId, subjectName, readOnly}`. Different shapes for the same spec rule, so this is not a rename.                              |
| `start/degraded-start`  | Needs a copy mapping for five problems and an audio-blocked signal the shell does not expose.                                                                                                                         |
| `start/planner-handoff` | The planner builds a template and exports `.ics`; there is no persisted block to hand off.                                                                                                                            |
| `weekly-review`         | AMB-904 has no surface: `/weekly` shows focus minutes, but the review prompt, its question and the skip flow are not built, and its suggestion copy is English-only. Waiting on a product decision to build the card. |

## Open product questions

- `end/interrupted-end` would add "interrupted" and "complete" wording to the wrap-up. The panel has never said either. Needs a copy decision before wiring.
- None on notes: `buildSessionNote` and `editSessionNote` now refuse over 2000 characters with the limit stated instead of cutting (the editor and routes already stopped at 2000).
