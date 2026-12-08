'use client'

/**
 * Tasks — the Today/Inbox page (S3-20).
 *
 * The SP-parity quick-capture loop: add via short syntax (AddTaskBar),
 * scan the open list, complete / reorder / multi-select in place, and open
 * the detail panel for everything deeper. Sections are real list dividers
 * (migration 034's `task_items.section_id`): unsectioned tasks first, then
 * each section header with its tasks — dropping a row onto a header assigns
 * it (SP's drag-into-section).
 *
 * SSR-safe: all reads go through react-query (pending → skeleton), the
 * clock arrives in an effect (`today === ''` until hydration), and nothing
 * touches window/localStorage at render time (mirrors /boards).
 */
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListChecks } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { loadCachedRead, type CachedReadState } from '@/lib/offline-reads'
import { StaleDataNotice } from '@/components/ui/stale-data-notice'
import { Callout, EmptyState, PageHeader, Panel, Sheet, Skeleton, Bidi } from '@/ui'
import { Button, ButtonLink, TextField } from '@/ui'
import { AddTaskBar, type ProjectRow, type TagRow } from '@/components/tasks/AddTaskBar'
import { MultiSelectBar } from '@/components/tasks/MultiSelectBar'
import { TaskRow, type TaskRowTask } from '@/components/tasks/TaskRow'
import { useStoredSetting } from '@/lib/settings-store'
import { WindowedTaskList } from '@/components/tasks/WindowedTaskList'
import { TaskDetail } from '@/components/tasks/TaskDetail'
import { GroupedTaskList } from '@/components/tasks/GroupedTaskList'
import { TaskViewCustomizer } from '@/components/tasks/TaskViewCustomizer'
import { SaveViewBar } from '@/components/tasks/SaveViewBar'
import {
  SavedViewsList,
  TASK_VIEWS_KEY,
  type SavedTaskView,
} from '@/components/tasks/SavedViewsList'
import { ArchiveView } from '@/components/tasks/ArchiveView'
import { TrashView } from '@/components/tasks/TrashView'
import { groupTasks } from '@/lib/task-groups'
import {
  defaultTaskViewSettings,
  loadTaskViewSettings,
  narrowTaskViewSettings,
  saveTaskViewSettings,
  type TaskViewSettings,
} from '@/lib/task-view-settings'
import type { TrashEntry } from '@learning-hub/core/tasks'
import { dayKeyInZone } from '@learning-hub/core/time-prefs/zone'
import { putTrashEntry, removeTrashEntry } from '@/lib/task-trash'
import { peekTaskUndo, popTaskUndo, pushTaskUndo, type TaskUndoEntry } from '@/lib/task-undo'
import { taskKeyAction } from '@/lib/task-keys'
import { loadShortcutOverrides } from '@/lib/shortcut-overrides'
import { writeFailureText } from '@/lib/write-failure'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { readState } from '@/lib/read-state'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { BulkSkipReason } from '@learning-hub/core/tasks'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useConfirm } from '@/components/ui/use-confirm'

/**
 * Windowing threshold (S3-99): below it plain rendering keeps today's
 * variable-height rows; at/above it the unsectioned list virtualizes.
 */
const WINDOW_THRESHOLD = 50

interface TasksResponse {
  tasks: Array<TaskRowTask & { parentId: number | null }>
}
interface TagsResponse {
  tags: TagRow[]
}
interface ProjectsResponse {
  projects: ProjectRow[]
}
interface SectionsResponse {
  sections: Array<{ id: number; name: string; sortOrder: number }>
}
interface AssignmentsResponse {
  assignments: Array<{ taskId: number; sectionId: number }>
}
interface SubtasksResponse {
  tasks: Array<TaskRowTask & { parentId: number | null; isDone: boolean }>
}

/**
 * The key for a bulk skip's reason, and the one parameter it takes (#7903). The producer sends a
 * code, so the sentence is the reader's language rather than core's English.
 */
function bulkSkipKey(reason: BulkSkipReason): { key: string; params: Record<string, string> } {
  switch (reason.code) {
    case 'notFound':
      return { key: 'taskspanels.bulk-why-not-found', params: {} }
    case 'doneCannotWontDo':
      return { key: 'taskspanels.bulk-why-done-wontdo', params: {} }
    case 'domain':
      return { key: 'taskspanels.bulk-why-refused', params: { code: reason.domainCode } }
    case 'failed':
      return { key: 'taskspanels.bulk-why-failed', params: {} }
  }
}

export default function TasksPage() {
  const { ask, confirmDialog } = useConfirm()
  // Declared with the other hooks so the bulk callback below can compose its message (#7903).
  const { t } = useAppTranslator()
  const qc = useQueryClient()
  const [today, setToday] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [openTaskId, setOpenTaskId] = useState<number | null>(null)
  const [sectionName, setSectionName] = useState('')
  const [pageError, setPageError] = useState<string | null>(null)

  // The reader's calendar day, not the UTC date (#3143): `calendar.timezone`, else the device zone.
  const { zone } = useCalendarPrefs()
  useEffect(() => {
    setToday(dayKeyInZone(new Date(), zone))
  }, [zone])

  // The reader's language and digits, resolved once here: a due or deadline day is a
  // calendar day, not the stored ISO string (audit #3198).
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  // `shortcuts.enabled`: off means the map is off, whatever the chords are (the setting the
  // settings page writes and the designer's add-block shortcut already honours).
  const shortcutsEnabled = useStoredSetting<boolean>('shortcuts.enabled')
  // The list reads through the offline-aware cache (ODN-008): a failed call shows the last good
  // answer with its age above the list, instead of an empty screen or a silent old list.
  const [tasksRead, setTasksRead] = useState<CachedReadState<TasksResponse> | null>(null)
  const tasksQ = useQuery({
    queryKey: ['tasks', 'today'],
    queryFn: async () => {
      const read = await loadCachedRead<TasksResponse>('/api/tasks', { parentId: 'top' })
      if (read.status === 'failed') throw read.error
      if (!('data' in read)) throw new Error('loadCachedRead resolved without data')
      setTasksRead(read)
      return read.data
    },
  })
  const tagsQ = useQuery({
    queryKey: ['tasks-tags'],
    queryFn: () => apiGet<TagsResponse>('/api/tasks-tags'),
  })
  const projectsQ = useQuery({
    queryKey: ['tasks-projects'],
    queryFn: () => apiGet<ProjectsResponse>('/api/tasks-projects'),
  })
  const sectionsQ = useQuery({
    queryKey: ['tasks-sections'],
    queryFn: () => apiGet<SectionsResponse>('/api/tasks-sections'),
  })
  const assignmentsQ = useQuery({
    queryKey: ['tasks-sections', 'assignments'],
    queryFn: () => apiGet<AssignmentsResponse>('/api/tasks-sections/assignments'),
  })
  const subtasksQ = useQuery({
    queryKey: ['tasks', 'subtask-counts'],
    queryFn: () => apiGet<SubtasksResponse>('/api/tasks?parentId=any&includeDone=1'),
  })

  const [undoEntry, setUndoEntry] = useState<TaskUndoEntry | null>(null)
  const [trashOpen, setTrashOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [viewSettings, setViewSettings] = useState<TaskViewSettings>(defaultTaskViewSettings())
  const [activeViewId, setActiveViewId] = useState<number | null>(null)

  // The grouping the settings module has always offered and the list never read (S3-61).
  useEffect(() => {
    setViewSettings(loadTaskViewSettings('today'))
  }, [])

  function changeViewSettings(next: TaskViewSettings): void {
    setViewSettings(next)
    saveTaskViewSettings('today', next)
  }

  /**
   * Apply a saved view (S3-17). Its sort and group replace the current ones;
   * the column toggles stay as the person left them, so applying a view never
   * hides columns behind their back.
   */
  function applySavedView(view: SavedTaskView): void {
    changeViewSettings(
      narrowTaskViewSettings({ ...viewSettings, sortBy: view.sortBy, groupBy: view.groupBy }),
    )
    setActiveViewId(view.id)
    setViewOpen(false)
  }

  /** Pushes a reversible op and shows it; the toast and the stack read the same entry. */
  function remember(entry: {
    op: Parameters<typeof pushTaskUndo>[0]['op']
    label: string
    trash?: TrashEntry
  }): void {
    const stack = pushTaskUndo(entry, new Date().toISOString())
    setUndoEntry(stack[0] ?? null)
  }

  function titleOf(id: number): string {
    return tasksQ.data?.tasks.find((task) => task.id === id)?.title ?? 'task'
  }

  /** Applies the top of the stack. One path: the toast calls this, and so does Ctrl+Z. */
  async function undoLast(): Promise<void> {
    const entry = popTaskUndo()
    setUndoEntry(peekTaskUndo())
    if (!entry) return
    try {
      if (entry.op.op === 'delete' && entry.trash) {
        await apiSend('/api/tasks/trash/restore', 'POST', { entry: entry.trash })
        removeTrashEntry(entry.trash.taskId)
      } else if (entry.op.op === 'complete') {
        await apiSend(`/api/tasks/${entry.op.taskId}/reopen`, 'POST')
      } else if (entry.op.op === 'reopen') {
        await apiSend(`/api/tasks/${entry.op.taskId}/complete`, 'POST')
      }
      invalidate()
    } catch (e) {
      setPageError(writeFailureText(e, 'failure.what.change'))
    }
  }

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks'] })
    void qc.invalidateQueries({ queryKey: ['tasks-sections'] })
  }

  const completeM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}/complete`, 'POST'),
    onSuccess: (_res, id) => {
      invalidate()
      void qc.invalidateQueries({ queryKey: ['tasks-time'] })
      // The same entry the toast shows is the one Ctrl+Z reads (S3-13).
      remember({ op: { op: 'complete', taskId: id }, label: `Completed "${titleOf(id)}"` })
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const duplicateM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}/duplicate`, 'POST'),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const deleteM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}?via=task-row`, 'DELETE'),
    onSuccess: (res, id) => {
      invalidate()
      setSelected(new Set())
      // DELETE hands back the trash snapshot. It goes into the store the trash view reads AND into
      // the undo entry the toast uses, so there is one copy and no second path to disagree with.
      const trash = (res as { trash?: TrashEntry } | null)?.trash
      if (trash) {
        if (today !== '') putTrashEntry(trash, today)
        remember({
          op: { op: 'delete', taskId: id, trashRef: String(trash.taskId) },
          label: `Deleted "${trash.title}"`,
          trash,
        })
      }
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const bulkM = useMutation({
    mutationFn: (op: Record<string, unknown>) =>
      apiSend<{ applied: unknown[]; skipped: Array<{ id: number; reason: BulkSkipReason }> }>(
        '/api/tasks/bulk',
        'POST',
        { ids: [...selected], op },
      ),
    onSuccess: (res) => {
      invalidate()
      setSelected(new Set())
      const first = res.skipped[0]
      if (first !== undefined) {
        const why = bulkSkipKey(first.reason)
        setPageError(
          t('taskspanels.bulk-skipped', {
            count: res.skipped.length,
            reason: t(why.key, why.params),
          }),
        )
      }
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const orderM = useMutation({
    mutationFn: (body: { id: number; targetIndex: number; listIds: number[] }) =>
      apiSend('/api/tasks/order', 'POST', body),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const sectionM = useMutation({
    mutationFn: (name: string) => apiSend('/api/tasks-sections', 'POST', { name }),
    onSuccess: () => {
      setSectionName('')
      void qc.invalidateQueries({ queryKey: ['tasks-sections'] })
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const sectionAssignM = useMutation({
    mutationFn: (args: { id: number; sectionId: number | null }) =>
      apiSend(`/api/tasks/${args.id}/section`, 'PUT', { sectionId: args.sectionId }),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const archiveM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}/archive`, 'POST'),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const scheduleTodayM = useMutation({
    mutationFn: (id: number) =>
      apiSend(`/api/tasks/${id}`, 'PATCH', { due: today, dueWithTime: false }),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const tasks = tasksQ.data?.tasks ?? []
  const tagNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const t of tagsQ.data?.tags ?? []) map.set(t.id, t.name)
    return map
  }, [tagsQ.data])
  const ids = useMemo(() => tasks.map((t) => t.id), [tasks])
  const projectNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const p of projectsQ.data?.projects ?? []) map.set(p.id, p.title)
    return map
  }, [projectsQ.data])
  const groups = useMemo(
    () =>
      groupTasks({
        tasks,
        groupBy: viewSettings.groupBy,
        today,
        projectName: (id) => projectNames.get(id) ?? `Project ${id}`,
        tagName: (id) => tagNames.get(id) ?? `Tag ${id}`,
      }),
    [tasks, viewSettings.groupBy, today, projectNames, tagNames],
  )
  const openTask = openTaskId !== null ? (tasks.find((t) => t.id === openTaskId) ?? null) : null
  const sectionOf = useMemo(() => {
    const map = new Map<number, number>()
    for (const a of assignmentsQ.data?.assignments ?? []) map.set(a.taskId, a.sectionId)
    return map
  }, [assignmentsQ.data])
  const sections = useMemo(
    () => (sectionsQ.data?.sections ?? []).slice().sort((a, b) => a.sortOrder - b.sortOrder),
    [sectionsQ.data],
  )
  const unsectioned = useMemo(() => tasks.filter((t) => !sectionOf.has(t.id)), [tasks, sectionOf])
  const subtaskProgressByParent = useMemo(() => {
    const map = new Map<number, { done: number; total: number }>()
    for (const t of subtasksQ.data?.tasks ?? []) {
      if (t.parentId === null || t.parentId === undefined) continue
      const entry = map.get(t.parentId) ?? { done: 0, total: 0 }
      entry.total += 1
      if (t.isDone) entry.done += 1
      map.set(t.parentId, entry)
    }
    return map
  }, [subtasksQ.data])

  // S3-73 keyboard nav: the cursor walks the DISPLAY order (unsectioned,
  // then each section's tasks) — the same order the page renders.
  const displayTasks = useMemo(
    () => [
      ...unsectioned,
      ...sections.flatMap((sec) => tasks.filter((t) => sectionOf.get(t.id) === sec.id)),
    ],
    [unsectioned, sections, tasks, sectionOf],
  )
  const [cursorIndex, setCursorIndex] = useState(0)
  const [cheatOpen, setCheatOpen] = useState(false)
  const clampedCursor = Math.max(0, Math.min(cursorIndex, displayTasks.length - 1))
  const cursorTask = displayTasks[clampedCursor]

  function move(id: number, direction: -1 | 1): void {
    const idx = ids.indexOf(id)
    if (idx < 0) return
    orderM.mutate({ id, targetIndex: idx + direction, listIds: ids })
  }

  function dropOnto(targetId: number): void {
    if (draggingId === null || draggingId === targetId) return
    orderM.mutate({ id: draggingId, targetIndex: ids.indexOf(targetId), listIds: ids })
    setDraggingId(null)
  }

  function toggleSelect(id: number): void {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // S3-73 / spec 16/115: every key goes through the shortcut map, so a
  // per-device override, an unassigned binding and the Arabic layout (physical
  // key) all work. Skipped while typing or reading the detail sheet.
  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if (openTaskId !== null) return
      const action = taskKeyAction(event, loadShortcutOverrides(), shortcutsEnabled)
      if (action === null) return
      const task = displayTasks[Math.max(0, Math.min(cursorIndex, displayTasks.length - 1))]
      if (action === 'cursor-down') {
        event.preventDefault()
        setCursorIndex((i) => Math.min(i + 1, displayTasks.length - 1))
      } else if (action === 'cursor-up') {
        event.preventDefault()
        setCursorIndex((i) => Math.max(0, i - 1))
      } else if (action === 'select' && task !== undefined) {
        event.preventDefault()
        toggleSelect(task.id)
      } else if (action === 'open' && task !== undefined) {
        event.preventDefault()
        setOpenTaskId(task.id)
      } else if (action === 'complete' && task !== undefined) {
        event.preventDefault()
        completeM.mutate(task.id)
      } else if (action === 'cheat-sheet') {
        event.preventDefault()
        setCheatOpen((v) => !v)
      } else if (action === 'cancel') {
        setCheatOpen(false)
        setSelected(new Set())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint supersedes: displayTasks/cursorIndex are the live inputs.
    // (react-hooks/exhaustive-deps is not a registered rule in this repo.)
  }, [displayTasks, cursorIndex, openTaskId, completeM, shortcutsEnabled])

  const loading = tasksQ.isLoading || tagsQ.isLoading || projectsQ.isLoading || sectionsQ.isLoading
  const loadError = tasksQ.error ?? tagsQ.error ?? projectsQ.error ?? sectionsQ.error

  // #3352: the row menu's Delete asks first, the same way the task panel's footer does.
  const askDelete = (id: number): void => {
    void ask({
      title: t('destructive.tasks.task.title'),
      description: t('destructive.tasks.task.body'),
      confirmLabel: t('destructive.confirm.delete'),
      cancelLabel: t('destructive.confirm.cancel'),
      destructive: true,
    }).then((ok) => {
      if (ok) deleteM.mutate(id)
    })
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
      <PageHeader
        title={t('s4.page.tasks.title')}
        subtitle={t('s4.page.tasks.subtitle')}
        actions={
          <>
            <ButtonLink
              href="/tasks/finish-day"
              variant="ghost"
              aria-label={t('s4.page.tasks.finishDayAria')}
            >
              {t('s4.page.finishDay.title')}
            </ButtonLink>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-tertiary">
                <span className="sr-only">{t('s4.page.tasks.groupByLabel')}</span>
                <select
                  className="min-h-[44px] rounded-lg border border-neutral-300 bg-transparent px-2 text-sm dark:border-(--hub-border)"
                  value={viewSettings.groupBy}
                  onChange={(e) =>
                    changeViewSettings({
                      ...viewSettings,
                      groupBy: e.target.value as TaskViewSettings['groupBy'],
                    })
                  }
                >
                  <option value="none">{t('s4.page.tasks.group.none')}</option>
                  <option value="project">{t('s4.page.tasks.group.project')}</option>
                  <option value="tag">{t('s4.page.tasks.group.tag')}</option>
                  <option value="priority">{t('s4.page.tasks.group.priority')}</option>
                  <option value="due">{t('s4.page.tasks.group.due')}</option>
                </select>
              </label>
              <Button variant="ghost" onClick={() => setViewOpen(true)}>
                {t('s4.page.tasks.viewOptions')}
              </Button>
              <Button variant="ghost" onClick={() => setTrashOpen(true)}>
                {t('s4.page.tasks.recentlyDeleted')}
              </Button>
              <Button variant="ghost" onClick={() => setArchiveOpen(true)}>
                {t('s4.page.tasks.archive')}
              </Button>
            </div>
          </>
        }
      />

      {loadError !== null && (
        <div className="mb-4">
          <LocalizedLoadFailure
            error={loadError}
            what={t('s4.failure.what.tasks')}
            onRetry={() =>
              void Promise.all([
                tasksQ.refetch(),
                tagsQ.refetch(),
                projectsQ.refetch(),
                sectionsQ.refetch(),
              ])
            }
          />
        </div>
      )}

      {loadError === null && (
        <Panel className="mb-4">
          <AddTaskBar
            todayIso={today === '' ? null : today}
            tags={tagsQ.data?.tags ?? []}
            projects={projectsQ.data?.projects ?? []}
            onCreated={invalidate}
          />
        </Panel>
      )}

      <StaleDataNotice state={tasksRead ?? { status: 'loading' }} />
      {loading ? (
        <ul className="flex flex-col gap-2" aria-hidden>
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-16 w-full rounded-xl" />
            </li>
          ))}
        </ul>
      ) : readState({ isLoading: loading, error: loadError, isEmpty: tasks.length === 0 }) ===
        'empty' ? (
        <EmptyState
          icon={<ListChecks className="size-8" aria-hidden />}
          title={t('s4.page.tasks.empty.title')}
          action={
            <Link href="/tasks/import" className="text-sm font-medium text-ac-text underline">
              {t('s4.page.tasks.empty.import')}
            </Link>
          }
        >
          {t('s4.page.tasks.empty.body')}
        </EmptyState>
      ) : viewSettings.groupBy !== 'none' ? (
        <GroupedTaskList
          groups={groups}
          emptyLabel={
            viewSettings.groupBy === 'project'
              ? t('s4.page.tasks.group.ungrouped')
              : viewSettings.groupBy === 'tag'
                ? t('s4.page.tasks.group.untagged')
                : viewSettings.groupBy === 'due'
                  ? t('s4.page.tasks.group.noDue')
                  : t('s4.page.tasks.group.noPriority')
          }
          tagNames={tagNames}
          today={today}
          locale={locale}
          numerals={numerals}
          selected={selected}
          onToggleSelect={toggleSelect}
          onComplete={(id) => completeM.mutate(id)}
          onOpen={setOpenTaskId}
          onDuplicate={(id) => duplicateM.mutate(id)}
          onDelete={askDelete}
          onMove={move}
          onArchive={archiveM.isPending ? undefined : (id) => archiveM.mutate(id)}
          subtaskProgress={(id) => subtaskProgressByParent.get(id)}
        />
      ) : (
        <div className="flex flex-col gap-2">
          {unsectioned.length === 0 ? null : unsectioned.length >= WINDOW_THRESHOLD ? (
            // 1000+-item lists window (S3-99): only the visible slice hits
            // the DOM. Rows are fixed-height here — long content truncates.
            <WindowedTaskList
              items={unsectioned}
              rowHeight={76}
              height={640}
              ariaLabel="Tasks"
              renderItem={(task) => (
                <div style={{ height: '100%', overflow: 'hidden' }}>
                  <TaskRow
                    task={task}
                    tagNames={tagNames}
                    today={today}
                    locale={locale}
                    numerals={numerals}
                    selected={selected.has(task.id)}
                    onToggleSelect={toggleSelect}
                    onComplete={(id) => completeM.mutate(id)}
                    onOpen={setOpenTaskId}
                    onDuplicate={(id) => duplicateM.mutate(id)}
                    onDelete={askDelete}
                    onMove={move}
                    onDragStart={setDraggingId}
                    onDropOnto={dropOnto}
                    dragging={draggingId === task.id}
                    subtaskProgress={subtaskProgressByParent.get(task.id)}
                    onArchive={archiveM.isPending ? undefined : (id) => archiveM.mutate(id)}
                    onScheduleToday={
                      scheduleTodayM.isPending ? undefined : (id) => scheduleTodayM.mutate(id)
                    }
                    cursor={cursorTask !== undefined && cursorTask.id === task.id}
                  />
                </div>
              )}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {unsectioned.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  tagNames={tagNames}
                  today={today}
                  locale={locale}
                  numerals={numerals}
                  selected={selected.has(task.id)}
                  onToggleSelect={toggleSelect}
                  onComplete={(id) => completeM.mutate(id)}
                  onOpen={setOpenTaskId}
                  onDuplicate={(id) => duplicateM.mutate(id)}
                  onDelete={askDelete}
                  onMove={move}
                  onDragStart={setDraggingId}
                  onDropOnto={dropOnto}
                  dragging={draggingId === task.id}
                  subtaskProgress={subtaskProgressByParent.get(task.id)}
                  onArchive={archiveM.isPending ? undefined : (id) => archiveM.mutate(id)}
                  onScheduleToday={
                    scheduleTodayM.isPending ? undefined : (id) => scheduleTodayM.mutate(id)
                  }
                  cursor={cursorTask !== undefined && cursorTask.id === task.id}
                />
              ))}
            </ul>
          )}
          {sections.map((section) => {
            const sectionTasks = tasks.filter((t) => sectionOf.get(t.id) === section.id)
            return (
              <section key={section.id} className="flex flex-col gap-2">
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Section ${section.name} — drop tasks here to assign`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggingId !== null) {
                      sectionAssignM.mutate({ id: draggingId, sectionId: section.id })
                      setDraggingId(null)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') e.preventDefault()
                  }}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-dashed border-neutral-300 px-3 py-2 text-sm font-semibold text-body transition-colors dark:border-(--hub-border) hover:border-(--ac-strong)"
                >
                  {section.name}
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-tertiary dark:bg-(--hub-panel-2)">
                    {sectionTasks.length}
                  </span>
                </div>
                {sectionTasks.length === 0 && (
                  <p className="text-xs text-tertiary">
                    Empty section — drag a task onto this header to file it here.
                  </p>
                )}
                {sectionTasks.length > 0 && (
                  <ul className="flex flex-col gap-2">
                    {sectionTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        tagNames={tagNames}
                        today={today}
                        locale={locale}
                        numerals={numerals}
                        selected={selected.has(task.id)}
                        onToggleSelect={toggleSelect}
                        onComplete={(id) => completeM.mutate(id)}
                        onOpen={setOpenTaskId}
                        onDuplicate={(id) => duplicateM.mutate(id)}
                        onDelete={askDelete}
                        onMove={move}
                        onDragStart={setDraggingId}
                        onDropOnto={dropOnto}
                        dragging={draggingId === task.id}
                        onUnsection={
                          sectionAssignM.isPending
                            ? undefined
                            : (id) => sectionAssignM.mutate({ id, sectionId: null })
                        }
                        subtaskProgress={subtaskProgressByParent.get(task.id)}
                        onArchive={archiveM.isPending ? undefined : (id) => archiveM.mutate(id)}
                        onScheduleToday={
                          scheduleTodayM.isPending ? undefined : (id) => scheduleTodayM.mutate(id)
                        }
                        cursor={cursorTask !== undefined && cursorTask.id === task.id}
                      />
                    ))}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      )}

      <div className="mt-6 flex items-end gap-2">
        <TextField
          label={t('s4.page.tasks.newSection')}
          className="flex-1"
          value={sectionName}
          onChange={(e) => setSectionName(e.target.value)}
          placeholder="Morning routine"
        />
        <Button
          variant="secondary"
          className="min-h-[44px]"
          disabled={sectionName.trim().length === 0 || sectionM.isPending}
          loading={sectionM.isPending}
          onClick={() => sectionM.mutate(sectionName.trim())}
        >
          Add section
        </Button>
      </div>

      {pageError !== null && (
        <div className="mt-4">
          <Callout tone="danger" title="Something did not save">
            <Bidi>{pageError}</Bidi>
          </Callout>
        </div>
      )}

      <MultiSelectBar
        count={selected.size}
        busy={bulkM.isPending}
        onComplete={() => bulkM.mutate({ op: { op: 'complete' } })}
        onWontdo={() => bulkM.mutate({ op: { op: 'wontdo' } })}
        onClear={() => setSelected(new Set())}
      />

      <Sheet open={cheatOpen} onClose={() => setCheatOpen(false)} title="Keyboard shortcuts">
        <ul className="flex flex-col gap-2 text-sm">
          <li className="flex justify-between gap-4">
            <kbd className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs dark:bg-(--hub-panel-2)">
              J
            </kbd>
            <span className="min-w-0 flex-1 text-end text-body">Next task</span>
          </li>
          <li className="flex justify-between gap-4">
            <kbd className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs dark:bg-(--hub-panel-2)">
              K
            </kbd>
            <span className="min-w-0 flex-1 text-end text-body">Previous task</span>
          </li>
          <li className="flex justify-between gap-4">
            <kbd className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs dark:bg-(--hub-panel-2)">
              X
            </kbd>
            <span className="min-w-0 flex-1 text-end text-body">
              Select / deselect the cursor task
            </span>
          </li>
          <li className="flex justify-between gap-4">
            <kbd className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs dark:bg-(--hub-panel-2)">
              ?
            </kbd>
            <span className="min-w-0 flex-1 text-end text-body">Toggle this cheat sheet</span>
          </li>
          <li className="flex justify-between gap-4">
            <kbd className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-xs dark:bg-(--hub-panel-2)">
              Esc
            </kbd>
            <span className="min-w-0 flex-1 text-end text-body">Close panels</span>
          </li>
        </ul>
      </Sheet>

      <Sheet
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        title={t('s4.page.tasks.viewOptions')}
      >
        <div className="flex flex-col gap-4">
          <TaskViewCustomizer
            viewName="Today"
            settings={viewSettings}
            onSettingsChange={changeViewSettings}
          />
          <SaveViewBar
            filter={{}}
            sortBy={viewSettings.sortBy}
            groupBy={viewSettings.groupBy}
            onSaved={(view) => {
              setActiveViewId(view.id)
              void qc.invalidateQueries({ queryKey: TASK_VIEWS_KEY })
            }}
          />
          <SavedViewsList activeId={activeViewId} onApply={applySavedView} />
        </div>
      </Sheet>

      <Sheet open={archiveOpen} onClose={() => setArchiveOpen(false)} title="Archive">
        <ArchiveView onRestored={() => invalidate()} />
      </Sheet>

      <Sheet
        open={trashOpen}
        onClose={() => setTrashOpen(false)}
        title={t('s4.page.tasks.recentlyDeleted')}
      >
        <TrashView
          today={today === '' ? null : today}
          onRestored={() => {
            invalidate()
          }}
        />
      </Sheet>

      {undoEntry !== null ? (
        <div
          role="status"
          className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-fit items-center gap-3 rounded-2xl border border-white/15 bg-neutral-900/95 px-4 py-2 text-sm text-white shadow-lg"
        >
          <span className="max-w-[60vw] truncate">{undoEntry.label}</span>
          <Button variant="ghost" onClick={() => void undoLast()}>
            Undo
          </Button>
          <Button variant="ghost" onClick={() => setUndoEntry(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      <TaskDetail
        taskId={openTaskId ?? 0}
        open={openTask !== null}
        onClose={() => setOpenTaskId(null)}
        onChanged={invalidate}
        onDeleted={invalidate}
      />
      {confirmDialog}
    </div>
  )
}
