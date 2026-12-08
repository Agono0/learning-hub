'use client'

/**
 * Plan-for-tomorrow panel (S3-49) — the evening capture surface: add tasks
 * via the short syntax (same grammar as the Today bar, S3-09) that land due
 * TOMORROW, see tomorrow's planned list, and pull any of them back to
 * today. The Today/Planner exclusivity is the core's due-day rule (S3-65):
 * tomorrow-due tasks are structurally absent from Today, and after the day
 * rolls over they simply become today's — no sync step.
 *
 * The component owns only the create/move calls; the parent owns the task
 * list (it already fetches /api/tasks) and refetches on change.
 */
import './tasks-lane-catalogs'
import React, { useMemo, useState } from 'react'
import { CalendarPlus, ChevronLeft } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { parseShortSyntax } from '@learning-hub/core/tasks/short-syntax'
import { type TaskItem } from '@learning-hub/core/tasks/shared'
import { tomorrowsTasks } from '@learning-hub/core/tasks/today'
import { formatTrackedDuration } from '@learning-hub/core/i18n/format-dates'
import { apiSend } from '@/lib/transport'
import { Button, TextField } from '@/ui'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './tasks-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

const PRIORITY_KEYS = {
  low: 'tomorrowplan.priority-low',
  medium: 'tomorrowplan.priority-medium',
  high: 'tomorrowplan.priority-high',
} as const

export interface PlanTomorrowProps {
  /** Client `today` day-key (null until mounted — SSR-safe). */
  today: string | null
  /** The full fetched task list (the component filters tomorrow's subset). */
  tasks: TaskItem[]
  /** Tag id → name for the planned rows. */
  tagNames: Map<number, string>
  onAdded: () => void
}

/** The short-syntax create body the Today bar posts (shared grammar). */
interface CreateTaskBody {
  title: string
  tagIds: number[]
  projectId: number | null
  estimateMs: number | null
  due: string | null
  deadline: string | null
  priority: 'none' | 'low' | 'medium' | 'high'
  repeatCfgId: number | null
}

export function PlanTomorrow({ today, tasks, tagNames, onAdded }: PlanTomorrowProps) {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useAppTranslator(locale)
  const [input, setInput] = useState('')
  const tomorrow =
    today !== null
      ? new Date(Date.parse(`${today}T00:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10)
      : null

  const parsed = useMemo(
    () =>
      today !== null && input.trim().length > 0
        ? parseShortSyntax(input, `${today}T12:00:00.000Z`)
        : null,
    [input, today],
  )

  const planned = today !== null ? tomorrowsTasks(tasks, today) : []

  const add = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.planTomorrow'),
    mutationFn: async () => {
      if (!parsed || !tomorrow) return
      // #tag +project names are created on submit (SP behavior, S3-20).
      const tagIds: number[] = []
      for (const name of parsed.tags) {
        const created = await apiSend<{ tag: { id: number } }>('/api/tasks-tags', 'POST', { name })
        tagIds.push(created.tag.id)
      }
      let projectId: number | null = null
      if (parsed.project) {
        const created = await apiSend<{ project: { id: number } }>('/api/tasks-projects', 'POST', {
          title: parsed.project,
        })
        projectId = created.project.id
      }
      // The panel's whole point: due = tomorrow, regardless of any @due typed.
      const body: CreateTaskBody = {
        title: parsed.title.trim(),
        tagIds,
        projectId,
        estimateMs: parsed.estimateMs,
        due: tomorrow,
        deadline: parsed.deadline?.day ?? null,
        priority: parsed.priority ?? 'none',
        repeatCfgId: null,
      }
      return apiSend('/api/tasks', 'POST', body)
    },
    onSuccess: () => {
      setInput('')
      onAdded()
    },
  })

  const moveToToday = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.planTomorrow'),
    mutationFn: (id: number) => apiSend(`/api/tasks/${id}`, 'PATCH', { due: today }),
    onSuccess: onAdded,
  })

  return (
    <GlassPanel radius={18} className="space-y-3 p-4">
      <p className="label flex items-center gap-2">
        <CalendarPlus className="h-4 w-4 text-indigo-400" /> {t('tomorrowplan.heading')}
        {tomorrow !== null && <span className="text-tertiary">· {tomorrow}</span>}
      </p>

      <div className="flex items-end gap-2">
        <TextField
          label={t('tomorrowplan.field')}
          className="flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('tomorrowplan.placeholder')}
          hint={t('tomorrowplan.hint')}
          disabled={tomorrow === null || add.isPending}
        />
        <Button
          className="min-h-[44px]"
          disabled={
            tomorrow === null ||
            add.isPending ||
            parsed === null ||
            parsed.title.trim().length === 0
          }
          onClick={() => add.mutate()}
        >
          {t('tomorrowplan.submit')}
        </Button>
      </div>
      {parsed !== null && parsed.title.trim().length > 0 && (
        <p className="text-xs text-tertiary" aria-live="polite">
          {parsed.title.trim()}
          {parsed.estimateMs !== null
            ? ` · ${formatTrackedDuration(parsed.estimateMs, locale ?? 'en', numerals)}`
            : ''}
          {parsed.priority !== null && parsed.priority !== 'none'
            ? ` · ${t(PRIORITY_KEYS[parsed.priority])}`
            : ''}
        </p>
      )}
      {add.isError && (
        <p className="text-xs text-danger-text" role="alert">
          {writeFailureText(add.error, 'failure.what.change')}
        </p>
      )}

      {planned.length === 0 ? (
        <p className="text-xs text-tertiary">{t('tomorrowplan.empty')}</p>
      ) : (
        <ul className="divide-y divide-neutral-200 text-sm dark:divide-(--hub-border)">
          {planned.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className="min-w-0 truncate text-neutral-700 dark:text-neutral-200">
                {item.title}
                {item.tagIds.length > 0 && (
                  <span className="ms-2 text-xs text-tertiary">
                    {item.tagIds.map((id) => `#${tagNames.get(id) ?? id}`).join(' ')}
                  </span>
                )}
              </span>
              <Button
                variant="ghost"
                className="px-2 py-1 text-xs"
                disabled={moveToToday.isPending}
                onClick={() => moveToToday.mutate(item.id)}
                aria-label={t('tomorrowplan.moveToday', { title: item.title })}
              >
                <ChevronLeft className="size-3.5 rtl:-scale-x-100" aria-hidden />{' '}
                {t('tomorrowplan.today')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  )
}

export default PlanTomorrow
