# Unmounted components: the wiring list by area (#5660)

Status: 2026-12-07. The owner's ruling on #5660 (comment 7485609164) keeps every component in the tree: the four rows `TASKS.md` marks `[x]` get wired, the rest get this list. Nothing here is deleted.

## How the verdicts were measured

Mounting is an import-graph question, not a grep. The graph of `apps/web` was built from its 1395 route entry files (`page/layout/template/error/not-found/loading/route.ts(x)`, plus `instrumentation.ts` and `proxy.ts`), every relative and `@/` specifier resolved, and the closure taken: 7707 modules. A component outside that closure has no route that can render it. Each verdict was then cross-checked by word-grep for the export name across `app/` and `src/`, because a name can appear in a comment, a catalog or a fixture without being a consumer. The audit also grepped `.render-preview/`, a scratch tree that is not in the repository: `knip.json` still carries an ignore entry for it, and nothing else names it.

Everything beside a verdict is a measurement taken on one tree, and no test re-derives it: the mounting question is answered by the import graph, while the paths and counts in the right-hand column were read once, by hand. Three claims had decayed by 2026-12-07 without a verdict changing. The `BlockRowMenu` row named a fixture that is not in the tree, the `/focus` page mentions "MaxFocus" 19 times rather than 24, and the inline-string counts were wrong on all five files that carried any. A number here is a measurement, not a guarantee: re-run it before relying on it.

Three of the eighteen audited files were already reachable before the audit was written (`VaultHistoryPanel`, `share/CardReportSheet`, and `pages/designer/DeletePageDialog`, wired in #6315 and landed as `64c308690`). Four are the ledger rows below, and two of those four have since been wired and landed. Eleven rows remain, twelve files, because the two UI primitives share one row.

## The four rows the ledger marks shipped

| row   | file                               | surface      | what stands between it and the surface                                                                                                                                                                        | status                                            |
| ----- | ---------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| S3-46 | `tasks/TaskSummaryTable.tsx`       | `/worklog`   | the route returns `perTask: { taskId, title, totalMs }`, with no `projectId` and no session rows, so there is nothing to group by                                                                             | a route change: #6495                             |
| S3-47 | `tasks/RepeatConfigDialog.tsx`     | `TaskDetail` | was: no edit surface. `TaskDetail` contained "repeat" zero times, so rules were created by `AddTaskBar` and never shown or edited                                                                             | landed: `417192b93`, a repeat row in `TaskDetail` |
| S3-48 | `tasks/TaskRemindersDialog.tsx`    | `TaskDetail` | `TaskDetail` already does per-task reminders inline against the same query key and the same POST/DELETE routes; replacing that block with a modal, which adds the global switch and quiet hours, is a UX call | the owner: decide the replacement                 |
| S3-51 | `tasks/TrackingReminderDialog.tsx` | `/habits`    | was: the counter surface is mounted there, but nothing opened the dialog                                                                                                                                      | landed: `5603ff8c8`, the counters affordance      |

Two of the four are wired and landed: S3-47 in `417192b93` and S3-51 in `5603ff8c8`. One waits on a route change that is filed as its own issue (#6495), and one on a decision only the owner can make: S3-48, replacing the inline reminders block with the modal. They are still marked separately, because only one of the four waits on a person.

## Wiring list by area

### Tasks (`src/components/tasks/`)

| file                       | surface it belongs to | what stands between it and the surface                                                                                                                                                                                                                         |
| -------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TrackedTaskIndicator.tsx` | `/tasks`              | no live tracker: nothing in the web app starts or stops a timer, and `app/tasks/page.tsx` has no tracking state. `useTrackedTitle` is wired through `route-titles.ts`, but there is no timer for the chip to bind to. Needs the surface first, then the mount. |
| `LazyChart.tsx`            | `/metrics`            | the page has its case (two hand-rolled SVG charts), but the component hardcodes "Show {label}" / "Hide {label}", and wiring it moves the only content of two sections behind a click. Needs a decision plus two catalog keys in en and ar.                     |

### Designer, page (`src/components/pages/designer/`)

| file                      | surface it belongs to | what stands between it and the surface                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CopyBlockPagePicker.tsx` | `PageDesigner`        | feature absent: the designer has no copy-to-another-page action, only whole-page `/api/pages/[id]/copy`. No test. Needs a decision on whether block copy exists at all.                                                                                                                                                                                                                          |
| `BlockRowMenu.tsx`        | `PageDesigner`        | design call: `PageDesigner` already draws per-block move/delete/lock as inline buttons, and nothing in `apps/web` imports the menu. This row used to say `.render-preview/chrome-fixture.tsx` was its one consumer; that path is not in the tree, and `knip.json` is the only file that still names it. Two presentations of one action, neither obviously the loser. No test. Needs a decision. |
| `BlockAppearance.tsx`     | `PageDesigner`        | feature absent: nothing stores or draws block appearance (`PageDesigner` contains "appearance" zero times). Wiring means framing every block row and adding a controls panel. No test. Needs a surface.                                                                                                                                                                                          |

### Designer, database (`src/components/designer/`)

| file                      | surface it belongs to                    | what stands between it and the surface                                                                                                 |
| ------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `EntityPicker.tsx`        | a database/view/property panel (DSG-601) | feature absent: the panel is not built, and the only mention of the component is in `src/lib/a11y-rules.ts`. No test. Needs a surface. |
| `SettingsPanelFooter.tsx` | the designer settings panel (DSG-603)    | feature absent: there is no settings panel to put a footer under. No test. Needs a surface.                                            |

### Focus and accessibility (`src/components/`)

| file                      | surface it belongs to                                                        | what stands between it and the surface                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MaxFocusDisclosures.tsx` | `/focus`, shown before the accessibility or device-admin jump (M2-12, M2-17) | nothing in `apps/web` makes that jump: `app/focus/page.tsx` says "MaxFocus" 19 times and "accessibility" or "deviceAdmin" zero times, `platform/accessibility-watcher.ts` names the component only in a comment, and `apps/native` has no React entry (only `widgets/` and `src-tauri/`). 11 inline English strings. Needs the decision that the jump exists before the disclosure it precedes. |

### Graph (`src/components/graph/`)

| file              | surface it belongs to | what stands between it and the surface                                                                                                                                                                                                                              |
| ----------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SharePreset.tsx` | `/graph`              | feature absent: `/api/graph/presets*` has no caller (`docs/route-callers-corrected.md`, T=0), `app/graph/page.tsx` contains no "preset", and nothing imports the component. It is one control of a preset surface (KNW-363) that was never built. Needs a decision. |

### Search (`src/components/search/`)

| file                      | surface it belongs to | what stands between it and the surface                                                                                                                                                                                                                                                                                            |
| ------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SharedSavedSearches.tsx` | `/search`             | scope decision: `/api/search/saved` returns exactly the rows this renders, but it is workspace-scoped (`?workspaceId=`, validated against page workspaces) while `/search` is a global page that already renders `SavedSearchesPanel`. Mounting gives two saved-search lists on one page with different scopes. Needs a decision. |

### UI primitives (`src/components/ui/`)

| file                         | surface it belongs to                              | what stands between it and the surface                                                                                                                                                                                             |
| ---------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tooltip.tsx`, `popover.tsx` | the 196 `title=`-only affordances counted in #5660 | policy, not a mount: both headers say they replace `title=`-only affordances. Only `tests/tooltip.test.tsx` imports the tooltip; the popover has no caller and no test. Adopting them is a decision about which call sites change. |

## Two notes on the count

The ruling says "the remaining fourteen". Read as eighteen minus the four ledger rows, that fourteen includes the three files that were already reachable before the audit, so the list above is the eleven rows that still need something. If the intent was fourteen rows of open work, three of them are already done.

Three of the audited files carry inline English: `MaxFocusDisclosures` 11 strings, `TaskRemindersDialog` 12, `TaskSummaryTable` 3. Two that this paragraph used to list carry none now: `RepeatConfigDialog` went 11 to 0 in `417192b93` and `TrackingReminderDialog` 3 to 0 in `5603ff8c8`, because each wiring PR converted its strings to catalog keys in the same change. That is the rule working, and it is why the numbers here are the app's own extractor rather than a hand count: `inlineCopyInSource` from `src/components/diagnostics/inline-copy.ts` returns these on the tree at `bbf61dd2f`, and `INLINE_COPY_SOURCES` should carry the same numbers, which #6496 is the change that brings it back in line. The paragraph previously said 10, 18, 13, 9 and 4, none of which the extractor returns. A wiring PR for any of these should still convert its strings in the same change, or it lands a mount that the i18n gate cannot see.
