# Reads that failed and drew nothing

Written 2026-12-07 while working the read-failure census (68 render-reaching reads). Base: `origin/main` `dd54d1e5`, rebased onto `9409f033` before this list was written. This file exists because a list produced once and never written down could not be reconstructed an hour later.

## The class

A defect is a read that fails and the surface draws an empty state, a zero, a "nothing here yet", or a default that looks like a real answer, with nothing on screen saying the read failed. A claim built on a failed read counts too, such as a title saying "Set up free Cloud Sync" because the sync read failed.

Not a defect: a surface that draws a visible failure with a retry, or one whose absence is honest and says so.

A third shape belongs to a different batch: a read that fails open, so a control looks available and the server then refuses (a form that looks editable and the answer is 423). Same family, different fix. Confirmed example: `app/settings/page.tsx` `maxLockQuery`, where `settingsLocked` is false on a failed read and the save comes back 423.

## Verified conversions

Each has a DOM test that fails on the pre-fix file and passes on the fixed one.

| surface                                                        | area            | test                                                   | what was silent                                                                                                                                                         |
| -------------------------------------------------------------- | --------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/components/CardMinerSheet.tsx`                   | cards/mining    | `tests/dom/card-miner-deck-read-failure.test.tsx`      | the deck picker was drawn from GET /api/decks and Save needs a chosen deck, so a failed read left an empty picker and a Save that could never enable                    |
| `apps/web/src/components/capture/inbox/CaptureAttachments.tsx` | ambient/capture | `tests/dom/capture-attachments-read-failure.test.tsx`  | an empty attachment list draws nothing, which is right for a capture that kept no photo, so a failed read drew nothing too and photos that exist were absent            |
| `apps/web/src/components/reading/ReaderBook.tsx`               | reading         | `tests/dom/reader-marks-read-failure.test.tsx`         | ReaderLostMarks reports marks whose anchor moved or did not survive a re-import; a failed read handed it an empty list, so a lost highlight was reported nowhere        |
| `apps/web/app/settings/page.tsx` fsrs section                  | settings        | `tests/dom/settings-fsrs-comparison-failure.test.tsx`  | the heading and intro come from the settings read; a failed fsrs read left a section that looked complete and dropped the comparison it exists to show                  |
| `apps/web/app/inbox/organize/page.tsx` stale section           | ambient/capture | `tests/dom/inbox-organize-stale-read-failure.test.tsx` | the heading and days control draw unconditionally, so a failed read drew a section that looked empty and the reader concluded nothing was stale                         |
| `apps/web/app/boards/page.tsx` tasks                           | tasks           | `tests/dom/boards-tasks-read-failure.test.tsx`         | the empty state above the columns is a statement that the person has no tasks; a failed read leaves the list empty too, so it was drawn from a read that never answered |

The tests are the evidence column rather than commit shas: the branch is rebuilt on main as the sweep goes on, so a sha names an object that may no longer exist while a test path stays where it is.

## Excluded, with the reason

- `app/inbox/page.tsx` `deferredQ` - the read feeds one hint line, the next deferred item and its day, inside an empty state whose own read answered. On failure that hint is absent and the empty state is still true: nothing false is drawn, and no control opens that cannot work. Honest surface, missing hint. If an absent optional hint counted, every surface with a hint would be a defect and the class would stop being actionable.

## Already draws the failure

- `apps/web/src/components/NotificationSnooze.tsx` `list`, in `SnoozedPanel` - `ReadGate` with `what={t('failure.what.snoozes')}`, an empty state and a retry. The census row is stale: there is nothing here to convert.

## Read and confirmed in class, not yet converted

- `app/inbox/organize/page.tsx` `staleQuery` - the section header and its days field draw unconditionally, the list is drawn from the read, and the "nothing is stale" line is gated on `staleQuery.data`. A failed read therefore draws a section that looks empty, and the reader concludes nothing is stale. Same shape as the fsrs section. **Converted** - see its row in the table above.
- `app/inbox/organize/page.tsx` `archivedQuery` - `archived.length === 0` draws "nothing archived yet" whether the read answered empty or failed. That is a claim, not a silence, and belongs with the claims work.

- `apps/web/src/components/cards/CardBrowser.tsx` `decks` - the add-card sheet draws `cards.browser.addCard.noDeck` when `decks.data?.decks` is empty, and a failed read is empty too, so the sheet tells the person they have no decks and offers them a link to go and create one. The deck selectors in the toolbar and in the sheet come from the same read and are empty for the same reason.

## Pages with no workspace chosen (a separate unit)

Three routes were reported from reading code rather than from a test, which is itself the finding: no test in the suite could have seen any of them, because each needs a browser with no stored workspace.

| page             | what it actually did                                                                                                                                              | what it does now                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `pages/designer` | already returned a pick state at `PageDesigner.tsx:537` - three lines telling the person to pick a workspace and no control to pick with. A dead end, not a hang. | draws `PagesWorkspaceGate`, which lists the workspaces and opens the one chosen |
| `pages/canvas`   | no render guard at all: a full canvas over data it never read, identical to a workspace with no pages                                                             | draws the gate                                                                  |
| `pages/print`    | the error was already `print:hidden`, so nothing was ever printed on paper; the real defect was `a3.pages.printNothing` drawn when no workspace was chosen        | draws the gate                                                                  |

`PagesWorkspaceGate` keeps the three states apart: the list still loading, no workspace chosen (picker, or a plain line when there are none), and a list read that failed (shared failure notice with a retry).

## Closed before this pass

Not this pass's work, listed so a reader can see the pool was real rather than padded.

### #6562

| read                                  | names         |
| ------------------------------------- | ------------- |
| `apps/web/app/settings/page.tsx`:1853 | identityQuery |

### #6569

| read                              | names   |
| --------------------------------- | ------- |
| `apps/web/app/focus/page.tsx`:550 | maxLock |

### #6632

| read                                              | names  |
| ------------------------------------------------- | ------ |
| `apps/web/app/tasks/projects/detail/page.tsx`:137 | tasksQ |
| `apps/web/app/tasks/tags/detail/page.tsx`:102     | tasksQ |

### #6649

| read                                                   | names                      |
| ------------------------------------------------------ | -------------------------- |
| `apps/web/app/settings/page.tsx`:2222                  | settingsQuery              |
| `apps/web/app/review/page.tsx`:383                     | decksData                  |
| `apps/web/app/decks/page.tsx`:285                      | cards                      |
| `apps/web/app/planner/page.tsx`:121                    | todayBlocks, blocksLoading |
| `apps/web/app/debate/page.tsx`:148                     | detail                     |
| `apps/web/app/tutor/page.tsx`:204                      | sessionsData               |
| `apps/web/app/online/page.tsx`:1294                    | guildDetailQuery           |
| `apps/web/src/components/AppShell.tsx`:121             | data                       |
| `apps/web/src/components/online/LibraryPanels.tsx`:199 | ratingQuery                |

## Remaining candidates

Labelled from the two source lines the census artifact carries, not from reading each file. Each needs reading before it is counted; a row that turns out not to be a defect leaves the list.

### apps/web

| read                                       | names         |
| ------------------------------------------ | ------------- |
| `apps/web/app/boards/page.tsx`:219         | tagsQuery     |
| `apps/web/app/boards/page.tsx`:223         | projectsQuery |
| `apps/web/app/curriculum/page.tsx`:136     | tree          |
| `apps/web/app/curriculum/page.tsx`:140     | skillData     |
| `apps/web/app/curriculum/page.tsx`:162     | sourcesData   |
| `apps/web/app/focus/page.tsx`:556          | allowlists    |
| `apps/web/app/focus/page.tsx`:561          | bridge        |
| `apps/web/app/focus/page.tsx`:614          | planQuery     |
| `apps/web/app/focus/page.tsx`:808          | detox         |
| `apps/web/app/games/page.tsx`:185          | game          |
| `apps/web/app/games/page.tsx`:259          | data          |
| `apps/web/app/mindmap/page.tsx`:86         | decksData     |
| `apps/web/app/palace/page.tsx`:107         | cards         |
| `apps/web/app/planner/page.tsx`:264        | engagement    |
| `apps/web/app/reading/page.tsx`:307        | detail        |
| `apps/web/app/reading/page.tsx`:404        | exposureQuery |
| `apps/web/app/voice-tutor/page.tsx`:56     | cardsData     |

### apps/web/src/components/WorkloadStudio.tsx

| read                                            | names  |
| ----------------------------------------------- | ------ |
| `apps/web/src/components/WorkloadStudio.tsx`:67 | decksQ |

### apps/web/src/components/dashboard

| read                                                | names   |
| --------------------------------------------------- | ------- |
| `apps/web/src/components/dashboard/widgets.tsx`:963 | contrib |

### apps/web/src/components/exam-prep

| read                                                      | names |
| --------------------------------------------------------- | ----- |
| `apps/web/src/components/exam-prep/ExamPrepStudio.tsx`:62 | exams |

### apps/web/src/components/exam-profiles

| read                                                             | names      |
| ---------------------------------------------------------------- | ---------- |
| `apps/web/src/components/exam-profiles/ExamContentPanel.tsx`:121 | templatesQ |
| `apps/web/src/components/exam-profiles/ExamDatesStudio.tsx`:384  | profilesQ  |

### apps/web/src/components/focus

| read                                                   | names   |
| ------------------------------------------------------ | ------- |
| `apps/web/src/components/focus/FocusPlanStrip.tsx`:194 | history |

### apps/web/src/components/readiness

| read                                                       | names |
| ---------------------------------------------------------- | ----- |
| `apps/web/src/components/readiness/ReadinessStudio.tsx`:31 | exams |

### Struck: already converted on main

Nine rows on this list were read and found already fixed, so they are struck rather than worked. Five came out of the table above and four out of tables of their own, which are gone with them. The list is shorter by these, not padded by them:

- `apps/web/app/boards/page.tsx`:207 `tasksQuery` - the `isError` branch at `:441` draws the shared failure notice.
- `apps/web/app/focus/page.tsx`:284 `list` - inside a `ReadGate`.
- `apps/web/app/journal/page.tsx`:148 `reflections` - the `isError` branch at `:665` splits failed, not answered and list.
- `apps/web/app/settings/page.tsx`:451 `fsrsQuery` - its own failure notice, named in the conversions table.
- `apps/web/app/inbox/organize/page.tsx`:328 `staleQuery` - its own failure notice, named in the conversions table.
- `apps/web/src/components/MaxFocusAllowlistEditor.tsx`:48 `presets` - inside a `ReadGate`.
- `apps/web/src/components/NotificationSnooze.tsx`:100 `list` - `ReadGate` with `failure.what.snoozes`, an empty state and a retry, as the section above records.
- `apps/web/src/components/journal/StudyLogPanel.tsx`:71 `sessionsQ` - inside a `ReadGate`.
- `apps/web/src/components/search/LibrarySearch.tsx`:132 `owners` - the picker is drawn only on `isSuccess`.

### Fixed as a wrong write, not a claim

- `apps/web/app/feynman/page.tsx`:107 `decksData` - `handleSaveCard` resolved its deck as `decksData?.decks?.[0]?.id ?? 1`, so a failed decks read wrote the saved card into deck 1, a deck the person never chose. Not a sentence on a page: a write. The save now refuses when no read names a deck, says the decks could not be loaded and offers a retry, and no fallback id is invented. Draft PR #7299.

### Lower severity: a control loses its options

Eleven rows are a picker whose options come from the read that failed. The picker draws with only its placeholder, so the person cannot choose and nothing on screen says why. Nothing false is claimed: an empty dropdown reads as empty, not as "you have no decks". These wait for a decision about the picker shape rather than taking the three-state fix, and they are recorded here so the list stays honest instead of being struck.

- `apps/web/app/boards/page.tsx`:219 `tagsQuery`, `:223` `projectsQuery` - suggestion lists in the capture form.
- `apps/web/app/curriculum/page.tsx`:162 `sourcesData` - source select in the track generator.
- `apps/web/app/focus/page.tsx`:556 `allowlists` - preset select.
- `apps/web/app/mindmap/page.tsx`:86 `decksData` - export target select.
- `apps/web/app/palace/page.tsx`:107 `cards` - card picker; when the by-id fetch fails too, labels read "(card no longer available)".
- `apps/web/app/voice-tutor/page.tsx`:56 `cardsData` - optional "ground from your due cards" select.
- `apps/web/src/components/WorkloadStudio.tsx`:67 `decksQ` - forecast deck filter.
- `apps/web/src/components/exam-prep/ExamPrepStudio.tsx`:62 `exams` - saved-exam select.
- `apps/web/src/components/exam-profiles/ExamDatesStudio.tsx`:384 `profilesQ` - profile select inside the date sheet.
- `apps/web/src/components/readiness/ReadinessStudio.tsx`:31 `exams` - saved-exam select; "or any date" still works.

### Lower severity: a panel or a line is absent

Ten rows lose a section, a line or a panel when the read fails, and say nothing about it. Nothing false is drawn either, so the three-state fix above does not fit: the defect here is the silence itself, which is real and is a different fix. Recorded, not worked, not struck.

- `apps/web/app/curriculum/page.tsx`:140 `skillData` - recommendations and the radar panel are absent.
- `apps/web/app/focus/page.tsx`:561 `bridge` - no native pairing token, so the desktop lock is neither applied nor released; nothing on screen.
- `apps/web/app/focus/page.tsx`:614 `planQuery` - `firstVisit` turns true and the session-history panel is hidden.
- `apps/web/app/focus/page.tsx`:808 `detox` - the one-time wizard is hidden.
- `apps/web/app/games/page.tsx`:185 `game` - the board area is blank; its "no playable cards" claim is gated on the data.
- `apps/web/app/games/page.tsx`:259 `data` - the generation-ladder panel is hidden.
- `apps/web/app/planner/page.tsx`:264 `engagement` - the reminder-stats line is absent.
- `apps/web/src/components/dashboard/widgets.tsx`:963 `contrib` - plugin widgets are absent from the dashboard.
- `apps/web/src/components/exam-profiles/ExamContentPanel.tsx`:121 `templatesQ` - the section looks empty; its empty claim is gated on the data.
- `apps/web/src/components/focus/FocusPlanStrip.tsx`:194 `history` - the suggestion falls back to a default; nothing claimed.

## Kept visible, not forced into the silence batch

| bucket     | read                                                    | names        |
| ---------- | ------------------------------------------------------- | ------------ |
| act        | `apps/web/app/settings/page.tsx`:458                    | maxLockQuery |
| act        | `apps/web/src/lib/use-max-focus-notifier.tsx`:99        | lockQuery    |
| borderline | `apps/web/app/courses/course/page.tsx`:668              | data         |
| borderline | `apps/web/app/courses/course/page.tsx`:761              | data         |
| borderline | `apps/web/app/search/page.tsx`:111                      | data         |
| borderline | `apps/web/src/components/quotes/GoalQuotePins.tsx`:35   | library      |
| claim      | `apps/web/src/components/UniversalIngestStudio.tsx`:147 | decks        |

## Not a defect on reading

| read                                                 | names           |
| ---------------------------------------------------- | --------------- |
| `apps/web/app/inbox/page.tsx`:338                    | deferredQ       |
| `apps/web/app/settings/page.tsx`:1557                | data            |
| `apps/web/app/settings/storage/page.tsx`:139         | scenes          |
| `apps/web/src/components/DualCodingAnalyzer.tsx`:34  | quick           |
| `apps/web/src/components/NotificationDigest.tsx`:106 | ws              |
| `apps/web/src/components/dashboard/widgets.tsx`:643  | data, isLoading |
| `apps/web/src/components/dashboard/widgets.tsx`:909  | data            |
| `apps/web/app/review/page.tsx`:389                   | settingsData    |
| `apps/web/src/components/reading/ReaderBook.tsx`:680 | marksQuery      |
| `apps/web/src/components/rooms/RoomScreen.tsx`:79    | identity        |

`apps/web/app/review/page.tsx`:389 `settingsData` was read and is not a defect: it only supplies the saved session size, guarded by `if (raw === undefined) return`, so a failed read leaves the synchronous default of 20 in the field. A preference that was not applied is not a statement about the person's data.
