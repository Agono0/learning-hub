# Reads that failed and drew nothing

Written 2026-12-07 while working the read-failure census (68 render-reaching reads). Base: `origin/main` `dd54d1e5`, rebased onto `9409f033` before this list was written. This file exists because a list produced once and never written down could not be reconstructed an hour later.

Updated 2026-12-08, read against `origin/main` `1a9ad536a` and rebased onto `cb2b9f143`: the archive row in the table and the fail-open paragraph under "The class" are the two rows this branch converted. Line numbers in the issues that name these surfaces have moved since they were written; the rows below name the file, not the line.

## The class

A defect is a read that fails and the surface draws an empty state, a zero, a "nothing here yet", or a default that looks like a real answer, with nothing on screen saying the read failed. A claim built on a failed read counts too, such as a title saying "Set up free Cloud Sync" because the sync read failed.

Not a defect: a surface that draws a visible failure with a retry, or one whose absence is honest and says so.

A third shape belongs to a different batch: a read that fails open, so a control looks available and the server then refuses (a form that looks editable and the answer is 423). Same family, different fix, and the same rule underneath: a read that did not answer is not the answer "no".

`app/settings/page.tsx` `maxLockQuery` was the confirmed example - `settingsLocked` was false on a failed read, so the form and the theme picker stayed open during a Max Focus session and the save came back 423. **Converted**: the submit guard takes the lock as `open | locked | unknown` (`app/settings/settings-submit-guard.ts`), `unknown` holds Save and the theme picker, and the page draws a notice naming the failed check with a retry. Worth keeping straight for a reader: the lock is not an access control. `PUT /api/settings` enforces it on its own (423, before any field is applied); what failed open was the page's account of it, so the exposure was a form offered and then refused, not a permission.

## Verified conversions

Each has a DOM test that fails on the pre-fix file and passes on the fixed one.

| surface                                                        | area            | test                                                   | what was silent                                                                                                                                                         |
| -------------------------------------------------------------- | --------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/components/CardMinerSheet.tsx`                   | cards/mining    | `tests/dom/card-miner-deck-read-failure.test.tsx`      | the deck picker was drawn from GET /api/decks and Save needs a chosen deck, so a failed read left an empty picker and a Save that could never enable                    |
| `apps/web/src/components/cards/CardBrowser.tsx`                | cards/browser   | `tests/dom/cards-browser-deck-read-failure.test.tsx`   | the add-card sheet said "no decks" from `decks.data?.decks ?? []`, empty for a failed read and for one still in flight, so a person with decks was told they had none   |
| `apps/web/src/components/capture/inbox/CaptureAttachments.tsx` | ambient/capture | `tests/dom/capture-attachments-read-failure.test.tsx`  | an empty attachment list draws nothing, which is right for a capture that kept no photo, so a failed read drew nothing too and photos that exist were absent            |
| `apps/web/src/components/reading/ReaderBook.tsx`               | reading         | `tests/dom/reader-marks-read-failure.test.tsx`         | ReaderLostMarks reports marks whose anchor moved or did not survive a re-import; a failed read handed it an empty list, so a lost highlight was reported nowhere        |
| `apps/web/app/reading/page.tsx` exposure panel                 | reading         | `tests/dom/reading-exposure-read-failure.test.tsx`     | the ledger counted 0 words and said "no encounters recorded yet" from `exposureQuery.data?.words ?? []`, which a failed read leaves empty too                           |
| `apps/web/app/reading/page.tsx` open source                    | reading         | `tests/dom/reading-source-read-failure.test.tsx`       | the body is drawn from `source && fragment`, so a failed document read fell to the idle panel and told a reader to pick a source, the one thing they had already done   |
| `apps/web/app/settings/page.tsx` fsrs section                  | settings        | `tests/dom/settings-fsrs-comparison-failure.test.tsx`  | the heading and intro come from the settings read; a failed fsrs read left a section that looked complete and dropped the comparison it exists to show                  |
| `apps/web/app/inbox/organize/page.tsx` stale section           | ambient/capture | `tests/dom/inbox-organize-stale-read-failure.test.tsx` | the heading and days control draw unconditionally, so a failed read drew a section that looked empty and the reader concluded nothing was stale                         |
| `apps/web/app/inbox/organize/page.tsx` archive section         | ambient/capture | `tests/dom/inbox-organize-archived-read-failure.test.tsx` | `archived.length === 0` drew "Nothing archived." from a failed read, and from a read that had not answered yet, so an archive the person does have was reported as empty |
| `apps/web/app/boards/page.tsx` tasks                           | tasks           | `tests/dom/boards-tasks-read-failure.test.tsx`         | the empty state above the columns is a statement that the person has no tasks; a failed read leaves the list empty too, so it was drawn from a read that never answered |
| `apps/web/app/feynman/page.tsx` suggested gap card           | teach-back      | `tests/dom/feynman-card-save-is-honest.test.tsx`       | the save fell back to deck id 1 when the deck list had not answered, so the card was written into a deck the person never chose and the row still said "Added!" - a wrong destination, not just a missing sentence |
| `apps/web/app/mindmap/page.tsx` export dialog                 | mindmap         | `tests/dom/mindmap-export-deck-read-failure.test.tsx`  | the deck select was drawn from the read, so a failed read left only "-- Choose deck --" and a Generate Cards button disabled with no reason on screen                                                                  |
| `apps/web/app/curriculum/page.tsx` track list                 | curriculum      | `tests/dom/curriculum-tree-read-failure.test.tsx`      | the page drew two placeholder rows until the read answered, and a failed read never answers, so it sat behind them for good and read as still loading rather than as a read that did not land                       |

| `apps/web/app/focus/page.tsx` allowlist presets             | focus           | `tests/dom/focus-allowlist-preset-read-failure.test.tsx` | the Max configurator's preset picker was drawn from the read, so a failed read left a select with no options at all - a dropdown saying "you have no presets" rather than a read that did not land                                                     |
The tests are the evidence column rather than commit shas: the branch is rebuilt on main as the sweep goes on, so a sha names an object that may no longer exist while a test path stays where it is.

The last four rows were converted after this document landed, in their own pull requests: #7301 for the teach-back card, #7302 for the mindmap export dialog, #7322 for the curriculum track list and #7338 for the focus allowlist presets. Each carries the DOM test named beside it, and each test fails on the file as it was before that pull request.

## Excluded, with the reason

- `app/inbox/page.tsx` `deferredQ` - the read feeds one hint line, the next deferred item and its day, inside an empty state whose own read answered. On failure that hint is absent and the empty state is still true: nothing false is drawn, and no control opens that cannot work. Honest surface, missing hint. If an absent optional hint counted, every surface with a hint would be a defect and the class would stop being actionable.

## Already draws the failure

- `apps/web/src/components/NotificationSnooze.tsx` `list`, in `SnoozedPanel` - `ReadGate` with `what={t('failure.what.snoozes')}`, an empty state and a retry. The census row is stale: there is nothing here to convert.
- `apps/web/app/focus/page.tsx`:284 `list` - `ReadGate` at 329 with `what={t('failure.what.distractions')}`, an empty state and a retry.
- `apps/web/src/components/journal/StudyLogPanel.tsx`:71 `sessionsQ` - `ReadGate` at 202.
- `apps/web/app/journal/page.tsx`:148 `reflections` - `reflections.isError` draws `LocalizedLoadFailure` at 665.
- `apps/web/src/components/search/LibrarySearch.tsx`:132 `owners` - the empty line is gated on `owners.isSuccess && list.length === 0` at 155, so a failed read cannot reach it.
- `apps/web/src/components/exam-profiles/ExamContentPanel.tsx`:121 `templatesQ` - the empty line is gated on `templatesQ.data &&` at 410.
- `apps/web/app/games/page.tsx`:185 `game` and `:259` `data`, `apps/web/app/planner/page.tsx`:264 `engagement`, `apps/web/app/focus/page.tsx`:808 `detox`, `apps/web/app/voice-tutor/page.tsx`:56 `cardsData` - each block is gated on the answer (`data?.x &&`, `data &&`), so a failed read draws nothing rather than a claim.


## Read and confirmed in class, not yet converted

- `app/inbox/organize/page.tsx` `staleQuery` - the section header and its days field draw unconditionally, the list is drawn from the read, and the "nothing is stale" line is gated on `staleQuery.data`. A failed read therefore draws a section that looks empty, and the reader concludes nothing is stale. Same shape as the fsrs section. **Converted** - see its row in the table above.
- `app/inbox/organize/page.tsx` `archivedQuery` - `archived.length === 0` drew "Nothing archived." whether the read answered empty or failed. That is a claim, not a silence. **Converted** - see its row in the table above.

- `apps/web/src/components/cards/CardBrowser.tsx` `decks` - the add-card sheet drew `cards.browser.addCard.noDeck` when `decks.data?.decks` was empty, and a failed read is empty too, so the sheet told the person they had no decks and offered them a link to go and create one. **Converted** - the sheet separates the three states now and draws nothing before the read answers; see its row in the table above. The deck selectors in the toolbar and in the Move action still come from the same read and are still empty for the same reason: `MoveControl` draws its picker from `decks.data?.decks ?? []` and says nothing when the read fails. Left as it is here so this change stays the sheet.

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

Every row the earlier list carried was read on 2026-12-08, against `2208f70cf`. None remain.

- The seven rows that had already been converted left the list: the curriculum track list and its skill tree, the feynman and mindmap deck reads, the inbox stale section, the settings fsrs section and the boards task list.
- The reads that already separate the three states moved to "Already draws the failure" above, each with the component or the line that does it.
- The reads that draw nothing at all on a failure moved to "Not a defect on reading" below.
- One row, `apps/web/app/focus/page.tsx`:556 `allowlists`, was in class and is converted in #7338.

The two shapes the sweep found outside this class are noted rather than fixed here: `apps/web/src/components/pages/usePageTreeActions.ts`:60 trashes a page and shows no notice at all, and `apps/web/src/components/pages/TagPane.tsx`:114 says "renamed" when the rename also merged duplicates. Silence after a destructive action and an action undersold are both worth their own change; neither is a read drawn as a fact.

## Kept visible, not forced into the silence batch

| bucket     | read                                                    | names        |
| ---------- | ------------------------------------------------------- | ------------ |
| act        | `apps/web/app/settings/page.tsx`:458                    | maxLockQuery |
| act        | `apps/web/src/lib/use-max-focus-notifier.tsx`:99        | lockQuery    |
| borderline | `apps/web/app/courses/course/page.tsx`:668              | data         |
| borderline | `apps/web/app/courses/course/page.tsx`:761              | data         |
| borderline | `apps/web/app/search/page.tsx`:111                      | data         |
| borderline | `apps/web/app/focus/page.tsx`:614                        | planQuery    |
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
| `apps/web/src/components/reading/ReaderBook.tsx`:680 | marksQuery      |
| `apps/web/src/components/rooms/RoomScreen.tsx`:79    | identity        |
| `apps/web/app/palace/page.tsx`:107                    | cards           |
| `apps/web/src/components/WorkloadStudio.tsx`:67       | decksQ          |
| `apps/web/src/components/exam-prep/ExamPrepStudio.tsx`:62 | exams       |
| `apps/web/src/components/exam-profiles/ExamDatesStudio.tsx`:384 | profilesQ |
| `apps/web/src/components/readiness/ReadinessStudio.tsx`:31 | exams      |
| `apps/web/app/focus/page.tsx`:556                     | allowlists      |
| `apps/web/app/focus/page.tsx`:561                     | bridge          |
| `apps/web/src/components/dashboard/widgets.tsx`:963   | contrib         |
| `apps/web/src/components/focus/FocusPlanStrip.tsx`:194 | history        |
| `apps/web/src/components/MaxFocusAllowlistEditor.tsx`:48 | presets      |
| `apps/web/app/review/page.tsx`:389                    | settingsData    |
| `apps/web/app/curriculum/page.tsx`:162                | sourcesData     |
| `apps/web/app/boards/page.tsx`:219, :223              | tagsQuery, projectsQuery |

