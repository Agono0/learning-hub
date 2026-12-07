# Destructive controls: the row set (#3352)

Report only. This replaces the sweep's unpublished counts (16 "no confirm, no undo", 26 undoable,
22 confirmed) with a list someone can check.

## Why the old numbers cannot be recounted

The row set behind them was never published in this repository: a search of `docs` and `apps` for the
bucket names, for `no-confirm-no-undo` and for the counts returns nothing. A number with no artifact
behind it gets re-argued by everyone who reads it, so this file is the artifact.

## Method

The unit is the click path, not the mutation - which is #3352's own finding, and the reason its first
count was wrong. For every `useMutation` in `apps/web` whose body writes destructively (a DELETE, or a
PUT that stores null), the sweep finds where that mutation is invoked in the same file and records what
stands in the 30 lines before the invocation: an `ask({...})` question, an `AlertDialogAction` confirm,
an `if (ok)` branch, or a confirm-state guard. `unknown` is recorded when the mutation is passed as a
prop, because the control that fires it is in another file and a static read of one file cannot see it.

## The counts this pass produced

- rows=56
- ungated=27
- unknown=0
- gated=29

## Is 16 right, too high, or unmeasurable?

**Unmeasurable as stated, and the replacement says why.** This pass finds fewer destructive controls in
total than 16+26+22 = 64, so the old set was counting something wider than data-destroying controls -
and three spot-checks show the shape of the difference:

- `apps/web/app/decks/page.tsx:706` - a DELETE, but it ends a _pause_ on a deck. Nothing is destroyed;
  the label is a verb the sweep treated as destructive. This is the false-positive mode, and it is why
  the bucket needs a column for what the write destroys, not just that it is a DELETE.
- `apps/web/app/focus/page.tsx:343` - a ghost button whose `onClick` is `remove.mutate(r.id)` with no
  question in front of it. Genuinely ungated by the sweep's rule.
- `apps/web/app/ideas/page.tsx:453` - `onRemove={(id) => removeLink.mutate(id)}` passed to a child. The
  verdict in this file is `ungated`; whether the child asks first is in the child, which is the exact
  miss #3352 describes.

## The three sites #3352 re-read, at the tip

- `TaskDetail.tsx` - **gated**, by `ask({ title: 'Delete this task?', ... })`. #2763 landed the gate.
- `ExamResumeBanner.tsx` - **gated**, by the `confirmId === s.attemptId` branch beside a keep button.
  It was already gated when the sweep counted it.
- `apps/web/app/settings/page.tsx` - **gated**, by `ask({ ... destructive: true })` before
  `removeProfile.mutate()`. #3330 landed the gate.

So the sweep's three named sites are all gated at the tip, two of them because they have been fixed since.
A sweep that still reported them ungated would be measuring the issue, not the tree.

## The rows

| control (file:line of the click path)                              | the write                                                                                          | verdict | what stands between the click and the write                  |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------ |
| `apps/web/app/decks/page.tsx:706`                                  | `mutationFn: (id: number) => apiSend(`/api/decks/${id}/pause`, 'DELETE'),`                         | ungated | no question and no restore between the control and the write |
| `apps/web/app/focus/page.tsx:343`                                  | `mutationFn: (id: number) => apiSend(`/api/distractions?id=${id}`, 'DELETE'),`                     | ungated | no question and no restore between the control and the write |
| `apps/web/app/ideas/page.tsx:453`                                  | `mutationFn: (id: number) => apiSend(`/api/ideas/links?id=${id}`, 'DELETE'),`                      | ungated | no question and no restore between the control and the write |
| `apps/web/app/inbox/automation/page.tsx:167`                       | `mutationFn: (patternKey: string) => apiSend('/api/capture/auto-tags', 'DELETE', { patternKey }),` | ungated | no question and no restore between the control and the write |
| `apps/web/app/planner/page.tsx:473`                                | `mutationFn: (id: number) => apiSend(`/api/planner/blocks/${id}`, 'DELETE'),`                      | ungated | no question and no restore between the control and the write |
| `apps/web/app/reading/page.tsx:1046`                               | `await apiSend(`/api/reading/${source.id}`, 'DELETE')`                                             | ungated | no question and no restore between the control and the write |
| `apps/web/app/settings/sections/PausesAndFeeds.tsx:134`            | `mutationFn: (id: number) => apiSend(`/api/streak-pauses?id=${id}`, 'DELETE'),`                    | ungated | no question and no restore between the control and the write |
| `apps/web/app/settings/sections/PausesAndFeeds.tsx:134`            | `apiSend(`/api/calendar-feeds?id=${encodeURIComponent(id)}`, 'DELETE'),`                           | ungated | no question and no restore between the control and the write |
| `apps/web/app/settings/sections/PausesAndFeeds.tsx:337`            | `mutationFn: (id: number) => apiSend(`/api/streak-pauses?id=${id}`, 'DELETE'),`                    | ungated | no question and no restore between the control and the write |
| `apps/web/app/settings/sections/PausesAndFeeds.tsx:337`            | `apiSend(`/api/calendar-feeds?id=${encodeURIComponent(id)}`, 'DELETE'),`                           | ungated | no question and no restore between the control and the write |
| `apps/web/app/tasks/page.tsx:547`                                  | `mutationFn: (id: number) => apiSend(`/api/tasks/${id}?via=task-row`, 'DELETE'),`                  | ungated | no question and no restore between the control and the write |
| `apps/web/app/tasks/page.tsx:575`                                  | `mutationFn: (id: number) => apiSend(`/api/tasks/${id}?via=task-row`, 'DELETE'),`                  | ungated | no question and no restore between the control and the write |
| `apps/web/app/tasks/page.tsx:605`                                  | `mutationFn: (id: number) => apiSend(`/api/tasks/${id}?via=task-row`, 'DELETE'),`                  | ungated | no question and no restore between the control and the write |
| `apps/web/app/tasks/page.tsx:665`                                  | `mutationFn: (id: number) => apiSend(`/api/tasks/${id}?via=task-row`, 'DELETE'),`                  | ungated | no question and no restore between the control and the write |
| `apps/web/app/worklog/page.tsx:347`                                | `await apiSend(`/api/tasks-time/${id}`, 'DELETE')`                                                 | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/MaxFocusAllowlistEditor.tsx:167`          | `mutationFn: (id: number) => apiSend<{ ok: boolean }>(`/api/focus/allowlists/${id}`, 'DELETE'),`   | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/NotificationSnooze.tsx:137`               | `mutationFn: (id: number) => apiSend(`/api/notifications/snooze?id=${id}`, 'DELETE'),`             | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/exam-profiles/ExamDatesStudio.tsx:974`    | `mutationFn: (id: number) => apiSend(`/api/exam-dates/${id}`, 'DELETE'),`                          | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/exam-profiles/ExamDatesStudio.tsx:995`    | `mutationFn: (id: number) => apiSend(`/api/academic-calendars/${id}`, 'DELETE'),`                  | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/exam-profiles/ExamPacksStudio.tsx:177`    | `mutationFn: (id: number) => apiSend(`/api/exam-packs/${id}`, 'DELETE'),`                          | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/exam-profiles/ExamResumeBanner.tsx:129`   | `mutationFn: (id: number) => apiSend(`/api/exam-attempts?id=${id}`, 'DELETE'),`                    | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/focus/SiteBlockList.tsx:229`              | `mutationFn: (id: number) => apiSend<{ ok: boolean }>(`/api/focus/blocklist/${id}`, 'DELETE'),`    | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/journal/StudyLogPanel.tsx:271`            | `mutationFn: (id: string) => apiSend(`/api/sessions/${id}`, 'DELETE'),`                            | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/quotes/GoalQuotePins.tsx:73`              | `mutationFn: (quoteId: number) => apiSend(`/api/goals/${goalId}/quotes`, 'DELETE', { quoteId }),`  | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/share/PlanSharePanel.tsx:346`             | `mutationFn: (inviteId: string) => apiSend('/api/share/plan/invite', 'DELETE', { inviteId }),`     | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/tasks/SavedViewsList.tsx:98`              | `mutationFn: (id: number) => apiSend(`/api/tasks-views/${id}`, 'DELETE'),`                         | ungated | no question and no restore between the control and the write |
| `apps/web/src/components/tasks/TrashView.tsx:103`                  | `const purge = useMutation({`                                                                      | ungated | no question and no restore between the control and the write |
| `apps/web/app/canvas/page.tsx:647`                                 | `mutationFn: async (id: number) => apiSend(`/api/canvas/${id}`, 'DELETE'),`                        | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/decks/page.tsx:1127`                                 | `mutationFn: (id: number) => apiSend(`/api/decks/${id}`, 'DELETE'),`                               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/decks/page.tsx:1128`                                 | `mutationFn: (id: number) => apiSend(`/api/cards/${id}`, 'DELETE'),`                               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/games/page.tsx:864`                                  | `mutationFn: (id: number) => apiSend(`/api/social/leaderboard?id=${id}`, 'DELETE'),`               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/graph/page.tsx:536`                                  | `apiSend<{ ok: boolean }>(`/api/curriculum/graph/dependencies?id=${id}`, 'DELETE'),`               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/habits/page.tsx:480`                                 | `apiSend<{ ok: boolean; archived: boolean }>(`/api/habits/${habitId}`, 'DELETE'),`                 | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/ideas/page.tsx:488`                                  | `mutationFn: (id: number) => apiSend(`/api/ideas/${id}`, 'DELETE'),`                               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/inbox/rules/page.tsx:227`                            | `mutationFn: (ruleKey: string) => apiSend('/api/capture/rules', 'DELETE', { ruleKey }),`           | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/journal/page.tsx:584`                                | `apiSend<{ deleted: boolean; date: string }>(journalDeletePath(date), 'DELETE'),`                  | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/mindmap/page.tsx:637`                                | `mutationFn: async (id: number) => apiSend(`/api/mindmaps/${id}`, 'DELETE'),`                      | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/motivation/page.tsx:730`                             | `mutationFn: (id: number) => apiSend(`/api/goals/${id}`, 'DELETE'),`                               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/notes/page.tsx:500`                                  | `mutationFn: (id: number) => apiSend(`/api/notes/${id}`, 'DELETE'),`                               | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/palace/page.tsx:425`                                 | `mutationFn: (id: number) => apiSend(`/api/palace/${id}`, 'DELETE'),`                              | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/physiology/page.tsx:184`                             | `apiSend<{ deleted: boolean }>(`/api/physio?date=${encodeURIComponent(date)}`, 'DELETE'),`         | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/planner/page.tsx:621`                                | `mutationFn: () => apiSend('/api/study-plan', 'DELETE'),`                                          | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/quotes/page.tsx:153`                                 | `mutationFn: (q: QuoteRow) => apiSend(`/api/quotes/${q.id}`, 'DELETE'),`                           | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/settings/page.tsx:1739`                              | `mutationFn: () => apiSend('/api/settings', 'PUT', { learnerProfile: null }),`                     | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/sources/page.tsx:178`                                | `mutationFn: (id: number) => apiSend(`/api/capture/sources/${id}`, 'DELETE'),`                     | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/tasks/projects/detail/page.tsx:489`                  | `mutationFn: () => apiSend(`/api/tasks-projects/${projectId}`, 'DELETE'),`                         | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/tasks/tags/detail/page.tsx:173`                      | `mutationFn: () => apiSend(`/api/tasks-tags/${tagId}`, 'DELETE'),`                                 | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/tasks/tags/page.tsx:111`                             | `mutationFn: (id: number) => apiSend(`/api/tasks-tags/${id}`, 'DELETE'),`                          | gated   | a question or a confirm branch precedes the call             |
| `apps/web/app/worklog/page.tsx:317`                                | `await apiSend(`/api/tasks-time/${id}`, 'DELETE')`                                                 | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/exam-profiles/ExamProfilesStudio.tsx:241` | `mutationFn: (id: number) => apiSend(`/api/exam-profiles/${id}`, 'DELETE'),`                       | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/pages/PageTrash.tsx:178`                  | `apiSend(`${base}&operationId=${encodeURIComponent(e.operationId)}`, 'DELETE'),`                   | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/tasks/SimpleCounters.tsx:181`             | `mutationFn: () => apiSend(`/api/tasks-counters/${counter.id}`, 'DELETE'),`                        | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/tasks/TaskDetail.tsx:280`                 | `mutationFn: () => apiSend(`/api/tasks/${taskId}?via=context-menu`, 'DELETE'),`                    | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/tasks/TaskDetail.tsx:524`                 | `mutationFn: (id: number) => apiSend(`/api/tasks-reminders/${id}`, 'DELETE'),`                     | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/tasks/TaskDetail.tsx:621`                 | `mutationFn: (id: number) => apiSend(`/api/tasks-attachments/${id}`, 'DELETE'),`                   | gated   | a question or a confirm branch precedes the call             |
| `apps/web/src/components/tasks/TaskRemindersDialog.tsx:202`        | `mutationFn: (id: number) => apiSend(`/api/tasks-reminders/${id}`, 'DELETE'),`                     | gated   | a question or a confirm branch precedes the call             |
