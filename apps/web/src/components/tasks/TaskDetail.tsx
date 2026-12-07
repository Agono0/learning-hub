'use client'

/**
 * TaskDetail (S3-21) — the full task panel behind a row click.
 *
 * One Sheet, six surfaces, every write through the S3-16..S3-19 routes:
 * - FIELDS: title/notes/priority/estimate/due(+timed)/deadline/project,
 *   saved with PATCH (the one Save button — one primary action).
 * - TAGS: chip toggles rewriting the whole set via PUT /api/tasks/[id]/tags.
 * - REPEAT: the task's repeat rule (S3-47) - read from repeatCfgId, edited in
 *   RepeatConfigDialog, linked back with PATCH, removed through the config's
 *   own DELETE (which clears it on any task sharing the rule).
 * - SUBTASKS: the one-nesting-level checklist (S3-04) — complete toggles
 *   and an inline add input (POST with parentId).
 * - REMINDERS: at_time (datetime) or relative (minutes from due), Android
 *   exact-alarm flag (S3-08), delete.
 * - ATTACHMENTS: file/URL/command rows (S3-37's bookmarks land here).
 * Duplicate/Delete stay in the footer. SSR-safe: all reads are react-query
 * (pending → skeleton), no clock reads at render.
 */
import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useConfirm } from '@/components/ui/use-confirm'
import { Bell, Check, Link2, ListPlus, Repeat, Trash2 } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, IconButton, SelectField, Sheet, Skeleton, TextArea, TextField } from '@/ui'
import { writeFailureText } from '@/lib/write-failure'
import { useTasksText } from './use-tasks-text'
import { formatDayKey } from './format-day'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { RepeatConfigDialog, type RepeatCfgRow } from './RepeatConfigDialog'

export interface TaskDetailTask {
  id: number
  title: string
  notes: string | null
  priority: 'none' | 'low' | 'medium' | 'high'
  estimateMs: number | null
  due: string | null
  dueWithTime: boolean
  deadline: string | null
  projectId: number | null
  tagIds: number[]
  /** The detail route returns the row, so the repeat link is on it. */
  repeatCfgId?: number | null
}

interface DetailTaskResponse {
  task: TaskDetailTask
}
interface SubtasksResponse {
  tasks: TaskDetailTask[]
}
interface RemindersResponse {
  reminders: Array<{
    id: number
    taskId: number
    type: 'at_time' | 'relative'
    remindAt: string | null
    offsetMs: number | null
    exactAlarm: boolean
  }>
}
interface AttachmentsResponse {
  attachments: Array<{
    id: number
    taskId: number
    type: 'file' | 'url' | 'command'
    value: string
    title: string | null
  }>
}
interface TagsResponse {
  tags: Array<{ id: number; name: string }>
}
interface ProjectsResponse {
  projects: Array<{ id: number; title: string }>
}

export interface TaskDetailProps {
  taskId: number
  open: boolean
  onClose: () => void
  /** Fired after any mutation — the page invalidates its list queries. */
  onChanged?: () => void
  onDeleted?: () => void
}

/** The picker speaks words; the `value` is still the stored priority. */
const PRIORITY_OPTIONS: Array<{ value: TaskDetailTask['priority']; label: string }> = [
  { value: 'none', label: 'taskspanels.detail-prio-none' },
  { value: 'high', label: 'taskspanels.detail-prio-high' },
  { value: 'medium', label: 'taskspanels.detail-prio-medium' },
  { value: 'low', label: 'taskspanels.detail-prio-low' },
]

/** The summary line's unit keys, one per repeat cycle. */
const EVERY_KEY: Record<RepeatCfgRow['cycle'], string> = {
  d: 'taskspanels.repeat-every-d',
  w: 'taskspanels.repeat-every-w',
  m: 'taskspanels.repeat-every-m',
  y: 'taskspanels.repeat-every-y',
}

/** Editable copy of the task fields; null until loaded. */
type Draft = Omit<TaskDetailTask, 'estimateMs'> & { estimateMinutes: string }

function toDraft(task: TaskDetailTask): Draft {
  return {
    ...task,
    estimateMinutes: task.estimateMs !== null ? String(Math.round(task.estimateMs / 60_000)) : '',
  }
}

export function TaskDetail({ taskId, open, onClose, onChanged, onDeleted }: TaskDetailProps) {
  const { t, locale, numerals } = useTasksText()
  const qc = useQueryClient()
  const { ask, confirmDialog } = useConfirm()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [reminderKind, setReminderKind] = useState<'at_time' | 'relative'>('at_time')
  const [reminderAt, setReminderAt] = useState('')
  const [reminderOffset, setReminderOffset] = useState('')
  const [attachmentType, setAttachmentType] = useState<'file' | 'url' | 'command'>('url')
  const [attachmentValue, setAttachmentValue] = useState('')
  const [repeatOpen, setRepeatOpen] = useState(false)
  // The dialog anchors new rules on today; the clock is an effect read so SSR stays pure.
  const [todayKey, setTodayKey] = useState('')

  const taskQ = useQuery({
    queryKey: ['tasks', 'detail', taskId],
    queryFn: () => apiGet<DetailTaskResponse>(`/api/tasks/${taskId}`),
    enabled: open,
  })
  const subtasksQ = useQuery({
    queryKey: ['tasks', 'subtasks', taskId],
    queryFn: () => apiGet<SubtasksResponse>(`/api/tasks?parentId=${taskId}&includeDone=1`),
    enabled: open,
  })
  const remindersQ = useQuery({
    queryKey: ['tasks-reminders', taskId],
    queryFn: () => apiGet<RemindersResponse>(`/api/tasks-reminders?taskId=${taskId}`),
    enabled: open,
  })
  const attachmentsQ = useQuery({
    queryKey: ['tasks-attachments', taskId],
    queryFn: () => apiGet<AttachmentsResponse>(`/api/tasks/${taskId}/attachments`),
    enabled: open,
  })
  const tagsQ = useQuery({
    queryKey: ['tasks-tags'],
    queryFn: () => apiGet<TagsResponse>('/api/tasks-tags'),
    enabled: open,
  })
  const projectsQ = useQuery({
    queryKey: ['tasks-projects'],
    queryFn: () => apiGet<ProjectsResponse>('/api/tasks-projects'),
    enabled: open,
  })

  const repeatCfgId = taskQ.data?.task.repeatCfgId ?? null
  const repeatCfgQ = useQuery({
    queryKey: ['tasks-repeat-cfgs', repeatCfgId],
    queryFn: () => apiGet<{ repeatCfg: RepeatCfgRow }>(`/api/tasks-repeat-cfgs/${repeatCfgId}`),
    enabled: open && repeatCfgId !== null,
  })

  useEffect(() => {
    setTodayKey(new Date().toISOString().slice(0, 10))
  }, [])

  // Reload the draft when a different task opens (client data only).
  useEffect(() => {
    if (taskQ.data?.task) setDraft(toDraft(taskQ.data.task))
  }, [taskQ.data])

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks'] })
    void qc.invalidateQueries({ queryKey: ['tasks-reminders', taskId] })
    void qc.invalidateQueries({ queryKey: ['tasks-attachments', taskId] })
    onChanged?.()
  }

  const saveM = useMutation({
    mutationFn: (body: Record<string, unknown>) => apiSend(`/api/tasks/${taskId}`, 'PATCH', body),
    onSuccess: () => {
      setSaveError(null)
      invalidate()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const repeatLinkM = useMutation({
    mutationFn: (cfg: RepeatCfgRow) =>
      apiSend(`/api/tasks/${taskId}`, 'PATCH', { repeatCfgId: cfg.id }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks-repeat-cfgs'] })
      invalidate()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.taskRepeat')),
  })

  const repeatRemoveM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks-repeat-cfgs/${id}`, 'DELETE'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks-repeat-cfgs'] })
      invalidate()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.taskRepeat')),
  })

  const tagM = useMutation({
    mutationFn: (tagIds: number[]) => apiSend(`/api/tasks/${taskId}/tags`, 'PUT', { tagIds }),
    onSuccess: invalidate,
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const subtaskM = useMutation({
    mutationFn: (title: string) => apiSend('/api/tasks', 'POST', { title, parentId: taskId }),
    onSuccess: () => {
      setSubtaskTitle('')
      invalidate()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const subtaskDoneM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}/complete`, 'POST'),
    onSuccess: invalidate,
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const reminderM = useMutation({
    mutationFn: (body: Record<string, unknown>) => apiSend('/api/tasks-reminders', 'POST', body),
    onSuccess: invalidate,
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const reminderDeleteM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks-reminders/${id}`, 'DELETE'),
    onSuccess: invalidate,
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const attachmentM = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiSend(`/api/tasks/${taskId}/attachments`, 'POST', body),
    onSuccess: () => {
      setAttachmentValue('')
      invalidate()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const attachmentDeleteM = useMutation({
    mutationFn: (id: number) => apiSend(`/api/tasks-attachments/${id}`, 'DELETE'),
    onSuccess: invalidate,
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const duplicateM = useMutation({
    mutationFn: () => apiSend(`/api/tasks/${taskId}/duplicate`, 'POST'),
    onSuccess: () => {
      invalidate()
      onClose()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  const deleteM = useMutation({
    mutationFn: () => apiSend(`/api/tasks/${taskId}?via=context-menu`, 'DELETE'),
    onSuccess: () => {
      invalidate()
      onDeleted?.()
      onClose()
    },
    onError: (e) => setSaveError(writeFailureText(e, 'failure.what.change')),
  })

  function save(): void {
    if (!draft) return
    const estimateTrim = draft.estimateMinutes.trim()
    saveM.mutate({
      title: draft.title.trim(),
      notes: draft.notes,
      priority: draft.priority,
      estimateMs: estimateTrim === '' ? null : Number(estimateTrim) * 60_000,
      due: draft.due,
      dueWithTime: draft.dueWithTime,
      deadline: draft.deadline,
      projectId: draft.projectId,
    })
  }

  const loading = taskQ.isLoading
  // A read that failed is not a read still in flight, and it is not an empty task. After the
  // retries end `isLoading` is false and `draft` stays null, so the sheet used to show its skeleton
  // for ever with the delete button live (#5663). The two are separate states now.
  const failed = taskQ.isError || (!loading && draft === null)

  const repeatCfg = repeatCfgQ.data?.repeatCfg ?? null
  const repeatSummary =
    repeatCfg === null
      ? t('taskspanels.repeat-none')
      : [
          t(EVERY_KEY[repeatCfg.cycle], { count: repeatCfg.interval }),
          t('taskspanels.repeat-summary-from', {
            date: formatDayKey(repeatCfg.startDate, locale, numerals),
          }),
          repeatCfg.endDate === null
            ? null
            : t('taskspanels.repeat-summary-until', {
                date: formatDayKey(repeatCfg.endDate, locale, numerals),
              }),
        ]
          .filter((part): part is string => part !== null)
          .join(' · ')

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={draft?.title ?? t('taskspanels.detail-task')}
      footer={
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="min-h-[44px] flex-1"
            onClick={() => duplicateM.mutate()}
            disabled={loading || failed}
          >
            {t('taskspanels.row-duplicate')}
          </Button>
          <Button
            variant="danger"
            className="min-h-[44px] flex-1"
            onClick={() => {
              void ask({
                title: 'Delete this task?',
                description:
                  'It is removed for good: this path keeps no trash snapshot to restore from.',
                confirmLabel: 'Delete',
                cancelLabel: 'Cancel',
                destructive: true,
              }).then((ok) => {
                if (ok) deleteM.mutate()
              })
            }}
            disabled={loading || failed}
          >
            {t('taskspanels.row-delete')}
          </Button>
          <Button
            className="min-h-[44px] flex-1"
            onClick={save}
            loading={saveM.isPending}
            disabled={loading || failed || draft === null}
          >
            {t('taskspanels.detail-save')}
          </Button>
        </div>
      }
    >
      {failed && !loading ? (
        <LocalizedLoadFailure
          error={taskQ.error}
          what={t('taskspanels.detail-task')}
          onRetry={() => void taskQ.refetch()}
        />
      ) : loading || draft === null ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {saveError !== null && (
            <p dir="auto" role="alert" className="text-sm text-danger-text">
              {saveError}
            </p>
          )}

          {/* ── Fields ── */}
          <div className="flex flex-col gap-3">
            <TextField
              label={t('taskspanels.detail-title')}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
            <TextArea
              label={t('taskspanels.detail-notes')}
              value={draft.notes ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, notes: e.target.value === '' ? null : e.target.value })
              }
              placeholder={t('taskspanels.detail-notes-ph')}
            />
            <div className="flex gap-3">
              <TextField
                label={t('taskspanels.detail-estimate')}
                className="flex-1"
                inputMode="numeric"
                value={draft.estimateMinutes}
                onChange={(e) => setDraft({ ...draft, estimateMinutes: e.target.value })}
                placeholder="30"
              />
              <TextField
                label={t('taskspanels.detail-due')}
                className="flex-1"
                type="date"
                value={draft.due?.slice(0, 10) ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, due: e.target.value === '' ? null : e.target.value })
                }
              />
            </div>
            <div className="flex gap-3">
              <TextField
                label={t('taskspanels.detail-deadline')}
                className="flex-1"
                type="date"
                value={draft.deadline ?? ''}
                onChange={(e) =>
                  setDraft({ ...draft, deadline: e.target.value === '' ? null : e.target.value })
                }
              />
              <TextField
                label={t('taskspanels.detail-due-time')}
                className="flex-1"
                type="time"
                disabled={!draft.dueWithTime}
                value={draft.dueWithTime && draft.due?.includes('T') ? draft.due.slice(11, 16) : ''}
                onChange={(e) => {
                  const day = draft.due?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
                  const time = e.target.value === '' ? '00:00' : e.target.value
                  setDraft({ ...draft, due: `${day}T${time}:00.000Z` })
                }}
              />
            </div>
            {projectsQ.isError && (
              <LocalizedLoadFailure
                error={projectsQ.error}
                what={t('failure.what.taskProjects')}
                onRetry={() => void projectsQ.refetch()}
              />
            )}
            <div className="flex gap-3">
              <SelectField
                label={t('taskspanels.detail-priority')}
                className="flex-1"
                value={draft.priority}
                onChange={(e) =>
                  setDraft({ ...draft, priority: e.target.value as TaskDetailTask['priority'] })
                }
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.label)}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={t('taskspanels.detail-project')}
                className="flex-1"
                value={draft.projectId === null ? '' : String(draft.projectId)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    projectId: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              >
                <option value="">{t('taskspanels.detail-inbox')}</option>
                {(projectsQ.data?.projects ?? []).map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.title}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          {/* ── Tags ── */}
          <div>
            <p className="mb-1.5 text-sm font-medium">{t('taskspanels.detail-tags')}</p>
            {tagsQ.isError && (
              <LocalizedLoadFailure
                error={tagsQ.error}
                what={t('failure.what.taskTags')}
                onRetry={() => void tagsQ.refetch()}
              />
            )}
            <div className="flex flex-wrap gap-1.5">
              {(tagsQ.data?.tags ?? []).map((tg) => {
                const on = draft.tagIds.includes(tg.id)
                return (
                  <Button
                    key={tg.id}
                    variant={on ? 'secondary' : 'ghost'}
                    aria-pressed={on}
                    className="min-h-[44px] rounded-full px-3"
                    onClick={() =>
                      tagM.mutate(
                        on ? draft.tagIds.filter((id) => id !== tg.id) : [...draft.tagIds, tg.id],
                      )
                    }
                  >
                    {tg.name}
                  </Button>
                )
              })}
              {/* The line says there are no tags, so it may only show when the read answered
                  with an empty list. `data?.tags.length` threw on a 200 carrying `{}`. */}
              {Array.isArray(tagsQ.data?.tags) && tagsQ.data.tags.length === 0 && (
                <span className="text-sm text-tertiary">{t('taskspanels.detail-no-tags')}</span>
              )}
            </div>
          </div>

          {/* ── Subtasks ── */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <ListPlus className="size-4" aria-hidden />
              {t('taskspanels.detail-subtasks')}
            </p>
            {subtasksQ.isError && (
              <LocalizedLoadFailure
                error={subtasksQ.error}
                what={t('failure.what.subtasks')}
                onRetry={() => void subtasksQ.refetch()}
              />
            )}
            <ul className="mb-2 flex flex-col gap-1">
              {(subtasksQ.data?.tasks ?? []).map((sub) => (
                <li key={sub.id} className="flex items-center gap-2 text-sm">
                  <IconButton
                    label={t('taskspanels.row-done', { title: sub.title })}
                    size="sm"
                    onClick={() => subtaskDoneM.mutate(sub.id)}
                    className="text-status-success-text"
                  >
                    <Check className="size-4" aria-hidden />
                  </IconButton>
                  <span dir="auto" className="min-w-0 flex-1 truncate">
                    {sub.title}
                  </span>
                </li>
              ))}
              {Array.isArray(subtasksQ.data?.tasks) && subtasksQ.data.tasks.length === 0 && (
                <li className="text-sm text-tertiary">{t('taskspanels.detail-no-subtasks')}</li>
              )}
            </ul>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (subtaskTitle.trim().length > 0) subtaskM.mutate(subtaskTitle.trim())
              }}
            >
              <TextField
                label={t('taskspanels.detail-add-subtask')}
                className="flex-1"
                value={subtaskTitle}
                onChange={(e) => setSubtaskTitle(e.target.value)}
                placeholder={t('taskspanels.detail-subtask-ph')}
              />
              <Button
                type="submit"
                variant="secondary"
                className="min-h-[44px]"
                disabled={subtaskTitle.trim().length === 0 || subtaskM.isPending}
                loading={subtaskM.isPending}
              >
                {t('taskspanels.detail-add')}
              </Button>
            </form>
          </div>

          {/* ── Repeat ── */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Repeat className="size-4" aria-hidden />
              {t('taskspanels.detail-repeat')}
            </p>
            {repeatCfgQ.isError && (
              <LocalizedLoadFailure
                error={repeatCfgQ.error}
                what={t('failure.what.taskRepeat')}
                onRetry={() => void repeatCfgQ.refetch()}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-neutral-700 dark:text-neutral-200">
                {repeatSummary}
              </span>
              <Button
                variant="ghost"
                className="min-h-[44px] px-2 py-1 text-xs"
                disabled={repeatLinkM.isPending || repeatRemoveM.isPending}
                onClick={() => setRepeatOpen(true)}
              >
                {repeatCfg === null ? t('taskspanels.repeat-add') : t('taskspanels.repeat-edit')}
              </Button>
              {repeatCfg !== null && (
                <Button
                  variant="ghost"
                  className="min-h-[44px] px-2 py-1 text-xs"
                  disabled={repeatRemoveM.isPending}
                  onClick={() => {
                    void ask({
                      title: t('taskspanels.repeat-remove-title'),
                      description: t('taskspanels.repeat-remove-body'),
                      confirmLabel: t('taskspanels.repeat-remove'),
                      destructive: true,
                    }).then((ok) => {
                      if (ok && repeatCfg !== null) repeatRemoveM.mutate(repeatCfg.id)
                    })
                  }}
                >
                  {t('taskspanels.repeat-remove')}
                </Button>
              )}
            </div>
          </div>

          {/* ── Reminders ── */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Bell className="size-4" aria-hidden />
              {t('taskspanels.detail-reminders')}
            </p>
            {remindersQ.isError && (
              <LocalizedLoadFailure
                error={remindersQ.error}
                what={t('failure.what.taskReminders')}
                onRetry={() => void remindersQ.refetch()}
              />
            )}
            <ul className="mb-2 flex flex-col gap-1">
              {(remindersQ.data?.reminders ?? []).map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-sm">
                  <Badge tone="neutral">
                    {r.type === 'at_time'
                      ? (r.remindAt ?? '').slice(0, 16).replace('T', ' ')
                      : t(
                          r.offsetMs !== null && r.offsetMs < 0
                            ? 'taskspanels.detail-rem-before'
                            : 'taskspanels.detail-rem-after',
                          { count: Math.round(Math.abs(r.offsetMs ?? 0) / 60_000) },
                        )}
                  </Badge>
                  {r.exactAlarm && <Badge tone="accent">{t('taskspanels.detail-exact')}</Badge>}
                  <span className="min-w-0 flex-1" />
                  <IconButton
                    label={t('taskspanels.detail-reminder-remove')}
                    size="sm"
                    onClick={() => {
                      void ask({
                        title: 'Remove this reminder?',
                        confirmLabel: 'Remove',
                        cancelLabel: 'Cancel',
                        destructive: true,
                      }).then((ok) => {
                        if (ok) reminderDeleteM.mutate(r.id)
                      })
                    }}
                    className="text-danger-text"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </IconButton>
                </li>
              ))}
              {!remindersQ.isError && (remindersQ.data?.reminders.length ?? 0) === 0 && (
                <li className="text-sm text-tertiary">{t('taskspanels.detail-no-reminders')}</li>
              )}
            </ul>
            <div className="flex flex-wrap items-end gap-2">
              <Button
                variant={reminderKind === 'at_time' ? 'secondary' : 'ghost'}
                onClick={() => setReminderKind('at_time')}
                aria-pressed={reminderKind === 'at_time'}
                className="min-h-[44px]"
              >
                {t('taskspanels.detail-at-time')}
              </Button>
              <Button
                variant={reminderKind === 'relative' ? 'secondary' : 'ghost'}
                onClick={() => setReminderKind('relative')}
                aria-pressed={reminderKind === 'relative'}
                className="min-h-[44px]"
              >
                {t('taskspanels.detail-before-due')}
              </Button>
              {reminderKind === 'at_time' ? (
                <TextField
                  label={t('taskspanels.detail-fire-at')}
                  type="datetime-local"
                  className="flex-1"
                  value={reminderAt}
                  onChange={(e) => setReminderAt(e.target.value)}
                />
              ) : (
                <TextField
                  label={t('taskspanels.detail-minutes-before')}
                  className="flex-1"
                  inputMode="numeric"
                  value={reminderOffset}
                  onChange={(e) => setReminderOffset(e.target.value)}
                  placeholder="30"
                />
              )}
              <Button
                variant="secondary"
                className="min-h-[44px]"
                disabled={
                  (reminderKind === 'at_time' && reminderAt === '') ||
                  (reminderKind === 'relative' && reminderOffset.trim() === '') ||
                  reminderM.isPending
                }
                loading={reminderM.isPending}
                onClick={() =>
                  reminderM.mutate(
                    reminderKind === 'at_time'
                      ? {
                          taskId,
                          type: 'at_time',
                          remindAt: new Date(reminderAt).toISOString(),
                          exactAlarm: true,
                        }
                      : { taskId, type: 'relative', offsetMs: -Number(reminderOffset) * 60_000 },
                  )
                }
              >
                {t('taskspanels.detail-add')}
              </Button>
            </div>
          </div>

          {/* ── Attachments ── */}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Link2 className="size-4" aria-hidden />
              {t('taskspanels.detail-attachments')}
            </p>
            {attachmentsQ.isError && (
              <LocalizedLoadFailure
                error={attachmentsQ.error}
                what={t('failure.what.taskAttachments')}
                onRetry={() => void attachmentsQ.refetch()}
              />
            )}
            <ul className="mb-2 flex flex-col gap-1">
              {(attachmentsQ.data?.attachments ?? []).map((a) => (
                <li key={a.id} className="flex items-center gap-2 text-sm">
                  <Badge tone="neutral">{a.type}</Badge>
                  <span className="min-w-0 flex-1 truncate text-body">{a.title ?? a.value}</span>
                  <IconButton
                    label={t('taskspanels.detail-attachment-remove')}
                    size="sm"
                    onClick={() => {
                      void ask({
                        title: 'Remove this attachment?',
                        description: 'The stored file is deleted.',
                        confirmLabel: 'Remove',
                        cancelLabel: 'Cancel',
                        destructive: true,
                      }).then((ok) => {
                        if (ok) attachmentDeleteM.mutate(a.id)
                      })
                    }}
                    className="text-danger-text"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </IconButton>
                </li>
              ))}
              {!attachmentsQ.isError && (attachmentsQ.data?.attachments.length ?? 0) === 0 && (
                <li className="text-sm text-tertiary">{t('taskspanels.detail-no-attachments')}</li>
              )}
            </ul>
            <div className="flex flex-wrap items-end gap-2">
              <TextField
                label={t('taskspanels.detail-value')}
                className="flex-1"
                value={attachmentValue}
                onChange={(e) => setAttachmentValue(e.target.value)}
                placeholder={t('taskspanels.detail-value-ph')}
              />
              <SelectField
                label={t('taskspanels.detail-type')}
                value={attachmentType}
                onChange={(e) => setAttachmentType(e.target.value as 'file' | 'url' | 'command')}
              >
                <option value="url">{t('taskspanels.detail-type-url')}</option>
                <option value="file">{t('taskspanels.detail-type-file')}</option>
                <option value="command">{t('taskspanels.detail-type-command')}</option>
              </SelectField>
              <Button
                variant="secondary"
                className="min-h-[44px]"
                disabled={attachmentValue.trim().length === 0 || attachmentM.isPending}
                loading={attachmentM.isPending}
                onClick={() =>
                  attachmentM.mutate({ type: attachmentType, value: attachmentValue.trim() })
                }
              >
                {t('taskspanels.detail-attach')}
              </Button>
            </div>
          </div>
        </div>
      )}
      {repeatOpen && todayKey !== '' && (
        <RepeatConfigDialog
          cfg={repeatCfg}
          open={repeatOpen}
          onClose={() => setRepeatOpen(false)}
          onSaved={(row) => repeatLinkM.mutate(row)}
          today={todayKey}
        />
      )}
      {confirmDialog}
    </Sheet>
  )
}
