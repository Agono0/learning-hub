'use client'

/**
 * Scene task strip (AMB-040): the ambient screen's window on the task system.
 *
 * - It reads and writes the real task system through `/api/tasks`, so a task
 *   added here shows up on the Today page and the reverse (AMB-040.1). There is
 *   no second list and no local copy kept across reloads.
 * - Rows come in the task system's own order; tapping a row marks it current
 *   and it shows under the timer without moving in the list (AMB-040.2).
 * - Ticking a row off completes it through `/api/tasks/[id]/complete` and hands
 *   "current" to the next open row, so the timer never points at a done task.
 * - Each row is at least 44 px tall (AMB-040.3, SCENE_TASK_LIMITS).
 *
 * Gaps for the next pass: the current task is session state, not a stored
 * setting (it needs a registry id owned by the settings lane), and there is no
 * offline queue — a failed write leaves the row as it was and shows the error.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Loader2, Plus, Target, X } from 'lucide-react'
import {
  SCENE_TASK_LIMITS,
  buildSceneTaskStrip,
  nextCurrentTask,
  type SceneTaskLike,
} from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

/** The slice of a task row this strip reads (the API returns the whole item). */
interface TaskApiRow extends SceneTaskLike {
  isDone?: boolean
}

interface TaskListResponse {
  tasks: TaskApiRow[]
}

export function SceneTaskStrip({ className = '' }: { className?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [tasks, setTasks] = useState<TaskApiRow[] | null>(null)
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<TaskListResponse>('/api/tasks?limit=20')
      setTasks(body.tasks ?? [])
      setFailed(false)
    } catch {
      setFailed(true)
      setTasks([])
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const strip = useMemo(() => buildSceneTaskStrip(tasks ?? [], { currentId }), [tasks, currentId])

  const complete = useCallback(
    async (id: number) => {
      setBusyId(id)
      try {
        await apiSend(`/api/tasks/${id}/complete`, 'POST')
        const next = nextCurrentTask(tasks ?? [], id, currentId)
        setTasks((prev) =>
          (prev ?? []).map((task) => (task.id === id ? { ...task, isDone: true } : task)),
        )
        setCurrentId(next)
        setFailed(false)
      } catch {
        setFailed(true)
      } finally {
        setBusyId(null)
      }
    },
    [tasks, currentId],
  )

  const addTask = useCallback(async () => {
    const title = draft.trim()
    if (!title || saving) return
    setSaving(true)
    try {
      const created = await apiSend<{ task: TaskApiRow }>('/api/tasks', 'POST', { title })
      setTasks((prev) => [...(prev ?? []), created.task])
      if (currentId === null) setCurrentId(created.task.id)
      setDraft('')
      setAdding(false)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }, [draft, saving, currentId])

  return (
    <section
      aria-label={t('ambient.tasks.title')}
      className={`w-72 rounded-2xl bg-black/[0.04] dark:bg-black/45 p-3 text-strong dark:text-white backdrop-blur-sm ${className}`}
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-widest text-secondary dark:text-white/70">
          {t('ambient.tasks.title')}
        </h2>
        <span className="text-11 text-tertiary dark:text-white/50">
          {t('ambient.tasks.progress', { done: strip.done, open: strip.open })}
        </span>
      </header>

      {failed ? (
        <div className="space-y-2">
          <p className="text-xs text-secondary dark:text-white/80">{t('ambient.tasks.error')}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg bg-black/[0.06] dark:bg-white/10 px-3 py-2 text-xs text-strong dark:text-white hover:bg-black/[0.08] dark:hover:bg-white/20"
          >
            {t('ambient.tasks.retry')}
          </button>
        </div>
      ) : tasks === null ? (
        <p className="flex items-center gap-2 py-3 text-xs text-tertiary dark:text-white/60">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        </p>
      ) : strip.rows.length === 0 ? (
        <p className="py-2 text-xs text-secondary dark:text-white/70">{t('ambient.tasks.empty')}</p>
      ) : (
        <ul className="space-y-1">
          {strip.rows.map((row) => (
            <li key={row.id} className="flex items-stretch gap-1">
              <button
                type="button"
                onClick={() => void complete(row.id)}
                disabled={busyId === row.id}
                aria-label={t('ambient.tasks.complete', { title: row.title })}
                style={{
                  minHeight: SCENE_TASK_LIMITS.touchTargetPx,
                  minWidth: SCENE_TASK_LIMITS.touchTargetPx,
                }}
                className="flex shrink-0 items-center justify-center rounded-lg text-secondary dark:text-white/70 hover:bg-black/[0.06] dark:hover:bg-white/10 hover:text-strong dark:hover:text-white disabled:opacity-50"
              >
                {busyId === row.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Check className="h-4 w-4" aria-hidden />
                )}
              </button>
              <button
                type="button"
                onClick={() => setCurrentId(row.id === currentId ? null : row.id)}
                aria-pressed={row.current}
                aria-label={t('ambient.tasks.setCurrent', { title: row.title })}
                style={{ minHeight: SCENE_TASK_LIMITS.touchTargetPx }}
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-start text-sm leading-tight ${
                  row.current ? 'bg-black/[0.08] dark:bg-white/20 font-medium' : 'hover:bg-black/[0.06] dark:hover:bg-white/10'
                }`}
              >
                {row.current ? (
                  <Target className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden />
                ) : null}
                <span className="truncate">{row.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {strip.hidden > 0 ? (
        <p className="mt-2 text-11 text-tertiary dark:text-white/50">
          {t('ambient.tasks.hidden', { count: strip.hidden })}
        </p>
      ) : null}

      {adding ? (
        <form
          className="mt-2 flex items-center gap-1"
          onSubmit={(event) => {
            event.preventDefault()
            void addTask()
          }}
        >
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('ambient.tasks.addPlaceholder')}
            aria-label={t('ambient.tasks.addPlaceholder')}
            maxLength={200}
            style={{ minHeight: SCENE_TASK_LIMITS.touchTargetPx }}
            className="min-w-0 flex-1 rounded-lg bg-black/[0.06] dark:bg-white/10 px-2 text-sm text-strong dark:text-white placeholder:text-faint dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-black/20 dark:focus:ring-white/40"
          />
          <button
            type="submit"
            disabled={saving || draft.trim().length === 0}
            aria-label={t('ambient.tasks.addSubmit')}
            style={{
              minHeight: SCENE_TASK_LIMITS.touchTargetPx,
              minWidth: SCENE_TASK_LIMITS.touchTargetPx,
            }}
            className="flex items-center justify-center rounded-lg bg-black/[0.08] dark:bg-white/20 px-2 text-strong dark:text-white hover:bg-black/[0.08] dark:hover:bg-white/30 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="h-4 w-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false)
              setDraft('')
            }}
            aria-label={t('ambient.tasks.cancel')}
            style={{
              minHeight: SCENE_TASK_LIMITS.touchTargetPx,
              minWidth: SCENE_TASK_LIMITS.touchTargetPx,
            }}
            className="flex items-center justify-center rounded-lg text-secondary dark:text-white/70 hover:bg-black/[0.06] dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          style={{ minHeight: SCENE_TASK_LIMITS.touchTargetPx }}
          className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-black/15 dark:border-white/15 text-xs text-secondary dark:text-white/70 hover:bg-black/[0.06] dark:hover:bg-white/10 hover:text-strong dark:hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
          {t('ambient.tasks.add')}
        </button>
      )}
    </section>
  )
}
