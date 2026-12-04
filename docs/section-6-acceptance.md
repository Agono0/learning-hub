# Section 6 acceptance audit (board #2065, "Product areas nobody else is covering")

Audited on branch tip `2d221a151` (`origin/feat/section-6-product-areas`), 2026-12-04, slice S6-AI.
DEF-1 is excluded by the brief.

How this was checked: the task text on the board comment was compared with the tree by file
existence, by `scripts/module-callers-baseline.json` (a module listed there has no non-test reader),
by `git grep` for the module's exported names in `apps/` and `packages/` outside tests, and by
looking for a test that names the component or rule. Nothing was run or rendered: no typecheck,
no vitest, no browser. A "done" here means present and wired in the source, not that it passes.
Where a status entry below says "stale", the line in `docs/IMPLEMENTATION-STATUS.md` no longer
matches the tree.

Status values: done, partial, missing, spec stale, held.

| Task | Requirement | Evidence | Status |
| --- | --- | --- | --- |
| SET-1 | `core/discover/*` read by screens, not in callers baseline | explain, follow, home, profiles, quick, summary read by `components/settings/SettingRowMeta.tsx`, `ProfilesPanel.tsx`, `QuickAccessPanel.tsx`, `SettingsStateShell.tsx`, `app/settings/accessibility/page.tsx` | done |
| SET-1 | `checks.ts` runs as a test over `SETTINGS_REGISTRY` | `packages/core/tests/settings-registry-checks.test.ts`; `discover/checks.ts` is test-only, so it still sits in the callers baseline | done (baseline row is expected) |
| SET-1 | Every row shows effect line and follow/override wording | `SettingRowMeta.tsx` reads `discover/explain`, `discover/follow`, `settings/appearance` | done |
| SET-1 | `ProfilesPanel` covered by a DOM test | no test file names `ProfilesPanel` | partial (test gap) |
| SET-2 | apply, announce, depend, restore, revert, sync, wording each have a reader in the settings shell | `UnsavedChanges.tsx` (apply), `SettingsStateShell.tsx` (announce, restore, revert, sync), `SettingRowMeta.tsx` (depend, sync, wording), `lib/settings-remote.ts` | done |
| SET-2 | DOM test drives two-device and restore cases | `apps/web/tests/dom/settings-state-shell.test.tsx` exists; not opened for the two cases | not verified |
| SET-2 | Settings sync has an API | status doc says "No settings sync API yet"; `lib/settings-remote.ts` is the client side | partial (known gap) |
| SET-3 | Simple mode hides advanced settings, search still finds them | `cognitive/simple.ts` read by `components/cognitive/SimpleModeGate.tsx`, `lib/simple-mode.ts` | done |
| SET-3 | placement and steps share one component | `cognitive/placement.ts`, `steps.ts` read by `components/cognitive/FlowFrame.tsx` | done |
| SET-3 | budget, distraction, defaults, forgiving, help read by screens | defaults and forgiving: `TagPane.tsx`, `lib/recent-values.ts`; help: `SimpleModeSection.tsx`; budget and distraction: only `cognitive/preferences-S6-U.ts` (budget also coincidentally named in `settings/performance`) | partial (distraction has no UI reader beyond the preference file; confirm) |
| SET-3 | Help links resolve | status doc: help links point to `/help` pages that do not exist | partial (known gap) |
| SET-3 | Forms copy and Arabic | `catalogs/lanes/cognitive-prefs-S6-U` en and ar have 12 and 12 keys | done |
| SET-4 | Entries 1327, 1328, 1331, 1332, 1339, 1042, 1383 wired or marked not building | 1327 to 1339 and 1042 say built via `tips/prefs.ts` and `OnboardingTipsSection.tsx`; 1383 says not building with a reason | done for 1327 to 1339 and 1383 |
| SET-4 | 1042 skip-link wording has a surface | spec 1042 cites the same tips file as 1327, but the skip link itself is `ui/SkipLink.tsx` and the tips section is about onboarding tips | spec stale or partial (verify that skip-link wording is actually a tips setting) |
| SRCH-1 | library, highlights, ink, privacy, query, state, fold read | `core/search/*` present; `search/state.ts` and `library-run.ts` read; `HandwritingSearch.tsx`, `LibrarySearch.tsx`, `api/search/ink/route.ts` | done |
| SRCH-1 | Three states (empty, slow, index not built) asserted in a DOM test | `core/tests/search-state.test.ts` covers the rules; `apps/web/tests/dom/library-search.test.tsx` only asserts the empty-query case (no "slow" or "not built" string found) | partial (DOM test gap) |
| SRCH-1 | Attached-file text (L37) | `core/search/attachment-text.ts`, `pdf-text.ts` present | done (not traced to a screen) |
| PAGE-1 | clipboard, paste, autoformat, editor-prefs read by the editor | `block-clipboard.ts` (clipboard, paste), `BlockEditor.tsx` (autoformat, prefs), `PageLayoutControls.tsx` | done |
| PAGE-1 | One bidi implementation | `blocks/bidi.ts` reads `editor/direction.ts`; `message-direction` read by `ThreadPanel.tsx`; `pages/direction.ts` read by `PagePrintSheet.tsx` | done |
| PAGE-1 | numerals, remote-cursor, selection-bidi, shaping | status doc says S6-V built the mixed-direction modules; `editor/surface.ts` is the only reader of remote-cursor, selection-bidi and shaping found | partial (reached through `editor/surface.ts`; confirm the app imports surface) |
| PAGE-2 | tree-selection, bulk-plan read | `components/pages/useTreeSelection.ts`, `PageTreeBulkBar.tsx`, `server/handlers/pages/bulk/route.ts` | done |
| PAGE-2 | change-count, change-summary, banner | `PageChangeBanner.tsx`, `pages/change-digest.ts`; `pages-change-banner-api.test.ts` | done |
| PAGE-2 | `home-layout.ts` (landing, pinned cards, guest home) | in callers baseline, no reader | missing wiring |
| PAGE-2 | `human-id.ts` (ZK-0042 or timestamp id) | in callers baseline, no reader | missing wiring |
| PAGE-2 | history: `conflict.ts` | read by `NearbyPanel.tsx` | done |
| PAGE-2 | history: `limits.ts`, `undo.ts`, `version-export.ts` | all three in callers baseline, no reader | missing wiring |
| PAGE-2 | knowledge: merge, passage, split behind note-search handler and page menu | read by `handlers/pages/[id]/surgery/route.ts`; `PageSurgeryPanel.tsx` exists; status doc says extract and passage have no panel | partial (known gap) |
| PAGE-2 | knowledge `anchors.ts` | in callers baseline, no reader | missing wiring |
| PAGE-2 | links `dead-ends.ts`, `external-check.ts` | both in callers baseline (dead-ends read only by `links/health-scan.ts`, which is itself unread) | missing wiring |
| PAGE-2 | six `footnotes/*` | `footnotes/export`, `index`, `popover`, `refs`, `search`, `xref` are in callers baseline; `app/reading/tools/page.tsx` reads only the barrel parts | partial (reading area, off limits for this slice) |
| WS-1 | member-activity, progress-boundary, public-face | read only by `workspace/rules.ts`, which is read by `server/workspace-rules.ts` and the admin rules route; `WorkspaceRulesPanel` mounted in `AdminConsolePanel.tsx` | done (through rules.ts) |
| WS-1 | suspension, terms-acceptance | `server/workspace-rules.ts`, `db/repos/workspace-rules.ts`, `handlers/invites/accept/route.ts`; `workspace-rules-api.test.ts`, `dom/workspace-rules-panel.test.tsx` | done |
| WS-1 | `workspace/tokens.ts` (who may mint a personal access token) | file does not exist; `core/permissions/tokens.ts` is the existing token module; spec 95 baseline still `[ ]` | missing |
| WS-2 | invite-mail, limit-warnings on the admin screen | `InviteMailPanel`, `LimitWarningsPanel` mounted in `AdminConsolePanel.tsx`; tests `invite-mail-api.test.ts`, `admin-invite-mail.test.ts`, `limit-warnings-panel.test.tsx`; no DOM test for `InviteMailPanel` | done (test gap) |
| WS-2 | backups, duplicate-workspace, offboarding, runbooks, signin-history, retention/settings behind OPS-1 | all six in callers baseline (retention/settings is imported by billing routes only by name collision); not wired to the console | partial (board says behind OPS-1, but the console does not read them) |
| WS-2 | Runbook check against job registry | status doc: not wired | missing |
| OPS-1 | Console built from `support-actions.ts`, secret value unreadable | `settings/operator/page.tsx`, `operator/console.ts`, `handlers/operator/{actions,audit}`; `core/tests/platform-operator-console.test.ts` asserts `consoleReadsASecretValue()` is false | done |
| OPS-1 | `secrets/audit`, `secrets/rotate`, `secrets/index`, `support/session`, `privacy/incidents`, `operator/grants` read | all six in callers baseline | partial (the hard rules have no reader; no break-glass panel) |
| OPS-1 | Console rendered | status doc: screen never rendered; `s6r-render-sweep.test.tsx` covers it in DOM only | partial |
| SUB-1 | One subscription row; billing modules read it | cancellation, cancellation-reason, pause, pause-subscription, trial-reminders, renewal-reminder, billing-period are not in callers baseline; `handlers/billing/subscription/route.ts`, `billing/subscription-row.ts`; tests `billing-subscription-api.test.ts`, `subscription-section.test.tsx` | done |
| SUB-1 | Pick one `decidePause`/`decideResume` | `decidePause` is still defined in both `billing/pause.ts` and `billing/pause-subscription.ts` | partial |
| PLAT-1 | App imports core host guard, app copy deleted | `apps/web/proxy.ts` imports `@learning-hub/core/platform-host-guard`; `apps/web/src/lib/host-guard.ts` is gone; `host-guard.test.ts` | done |
| PLAT-2 | No twin left unresolved; contracts marked | about 85 `platform-*` entries remain in callers baseline (contracts); status doc says 25 of 34 twins import core and 54 are marked | done (per status doc, not re-counted) |
| LEARN-1 | changelog, feedback, item-report, release-note read | `course-authoring` handler and repo, `app/course-authoring/changelog/page.tsx`, none in callers baseline | done |
| LEARN-1 | terms cards, course, csv, highlight, lookup read | `handlers/terms/route.ts`, `db/repos/terms.ts`; none in callers baseline | done |
| LEARN-1 | databases checklist, convert, result-display, structure-lock; exam-profiles; planner reminders | none in callers baseline; planner route reads `study-plan-rules/reminders` | done |
| LEARN-1 | Planner reminders overlap resolved to one implementation | route reads `study-plan-rules/reminders`; `core/planner` has no reminders file | done |
| LEARN-1 | Checklist block add, toggle, move overlap with blocks rules | status doc says overlap remains | partial (known gap) |
| LEARN-2 | Author sees changelog and feedback in one place; learner can report a wrong answer from the item | `app/course-authoring/changelog/page.tsx`, `app/course-authoring/report/page.tsx`; `ReportWrongAnswer.tsx` is mounted there | done; status doc line "no mount point" is stale; no mount from the review item itself |
| INK-1 | pressure, hover, shapes, search | `InkPenSettings.tsx`, `lib/ink-pen-prefs.ts`, `VectorInkPad.tsx`, `lib/ink-search-source.ts`; `penhints/index.ts` is in callers baseline (barrel) | done |
| INK-2 | local-sync into NearbyPanel and session route, presence into PresenceStack | `NearbyPanel.tsx`, `app/nearby/page.tsx`, `collab/*` | done |
| INK-2 | knowledge-graph | `knowledge-graph/link-inverse.ts` and `relation-sync.ts` in callers baseline; status doc: typed-relation half not built | partial |
| INK-2 | deep-links into the notification link builder | `notifications/DeepLinkReader.tsx` | done |
| INK-2 | Conflict and nearby device each have a screen | `NearbyPanel.tsx`, `handlers/nearby/conflicts/route.ts`, `server/nearby/conflict-records.ts` | done |
| SNAP-1 | `source_snapshot`, `snapshot_expires_at`, 30-day delete job | migration `676-capture-snapshot.ts`, `db/repos/capture-snapshot.ts`; tests `capture-snapshot-api.test.ts`, `dom/snapshot-retention-panel.test.tsx` | done (delete job not traced) |
| LIB-1 | Plan share, open, withdraw; `collab_sessions` decided | `PlanSharePanel.tsx`, `core/share/plan-share.ts`, `app/share/plan/*`; tests `plan-share-api.test.ts`, `plan-share-view-render.test.tsx`, `plan-share.test.ts`; status doc: `collab_sessions` stays unwritten | done; confirm the "unused with a reason" note exists |
| LIB-1 | Copy into account, group shares | status doc: no copy-into-account, group shares refused | partial (known gap) |
| LIB-2 | New member's first screen names workspace and role | status doc: welcome screen for an invited member | done (not traced) |
| PRINT-1 | Deck sheet and page sheet print from `/print` | `app/print/page.tsx`, `components/print/PrintDeckSheet.tsx`, `decks/DeckSheet.tsx`, `pages/PrintSheets.tsx`; tests `dom/deck-print-route.test.tsx`, `ui/print-shots.spec.ts` | done (spec written, not run) |
| ONB-1 | Wizard reads tip rules; replay, reset, silence | `OnboardingWizard.tsx`, `api/onboarding/tips/route.ts`, `OnboardingTipsSection.tsx`; `onboarding-tips-api.test.ts` | done |
| ONB-1 | Learner placement | no code references LMS-080 to 082; spec `20-courses-lms/07` baselines say `[ ]`; status doc says not built | missing (and not marked "not building" in the spec) |
| DEF-2 | `/print` without the app shell | status doc: drawn without the shell, with a way back | done |
| DEF-3 | Route-bytes strict failures | held with S6-N until sections 4 and 5 merge | held |
| AUDIO-1 | Layering on MixerPanel | `catalogs/lanes/l6-mix-layering-S6-N` strings and `render-preview/layering-*` exist; `core/audio/layering/*` (5 files) still in callers baseline | partial or held (S6-N) |
| CONV-1 | Conversion report on the inbox row | `dom/conversion-report.test.tsx`; status doc says done | done |
| MOTION-1 | Legacy motion exports removed | `lib/motion.tsx` header says `ClayIn`, `Reveal`, `Stagger`, `StaggerItem` and the pop variants are gone; `app/review/page.tsx` imports `MotionSurface` and `MotionItem`. Many page comments still mention `ClayIn` | done (held list in status doc is stale) |

## Larger gaps to hand to Main

1. PAGE-2: `home-layout`, `human-id`, `history/limits`, `history/undo`, `history/version-export`, `knowledge/anchors`, `links/dead-ends`, `links/external-check` have no reader. They belong to the page shell slice area (S6-D) and need screens, not one-line fixes.
2. WS-1: `workspace/tokens.ts` does not exist. Spec 95 needs "verify the API auth middleware's location and the fixed scope list" first.
3. WS-2: `backups`, `duplicate-workspace`, `offboarding`, `runbooks`, `signin-history`, `retention/settings` are unread. The board put them behind OPS-1, but the console reads only `support-actions.ts`.
4. OPS-1: `secrets/*`, `support/session`, `privacy/incidents`, `operator/grants` unread, no break-glass panel. Security-sensitive, merges alone.
5. ONB-1: learner placement is missing and the spec is not marked "not building".
6. SUB-1: duplicate `decidePause` in two files.
7. SRCH-1: the DOM test does not assert the slow and index-not-built states.
8. INK-2: typed-relation half of the knowledge graph.

## Stale entries in `docs/IMPLEMENTATION-STATUS.md` (shared file, reported not edited)

- "The ReportWrongAnswer component has no mount point": it is mounted at `app/course-authoring/report/page.tsx`.
- "Held: ... MOTION-1": the legacy exports are already gone from `lib/motion.tsx`.
- "Migration 675 is unused": not re-checked.
- PAGE-2 line says the page shell was built, but eight page-shell modules still have no reader (see above).

## Fixes made by slice S6-AL

- SUB-1: one `decidePause` and one `decideResume`, in `billing/pause.ts`. The provider maximum, the free-limits downgrade, the retention line, the reminder day and the early-resume proration flag moved there as optional input and extra output fields; `pause-subscription.ts` keeps the offer, the reminder text and the failed-resume effect. The pause route returns the new fields and the subscription panel states the retention line and the reminder day while paused (lane `s6al-pause-notes`, en and ar, with plurals).
- SRCH-1: at the tip the DOM test already asserted the timeout and the missing-index states; it now also asserts the slow case with results kept, the partial case, and the rebuilding index.
- SET-1: `settings-profiles-panel.test.tsx` covers `ProfilesPanel`.
- SET-4: the 1042 skip-link is the Skip or Later button on an onboarding tip card, not `ui/SkipLink.tsx`; the code is right and the spec and `tips/prefs.ts` wording now say so.
- ONB-1: spec 20.7 LMS-080 to 082 baselines say "not building" with a reason.
- Status doc: the ReportWrongAnswer, MOTION-1, PAGE-2 and placement lines are corrected. The migration 675 line stands: no 675 file exists.
