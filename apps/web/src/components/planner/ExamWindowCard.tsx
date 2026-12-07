'use client'

/**
 * Exam windows (spec 08.05, AMB-506 rules 1 and 5): the place a window is made, read and removed.
 *
 * A window can be typed by hand or started from an exam date in one click, which is the same row the
 * coverage pace already shows. Starting one from an exam names it after the exam and ends it on the
 * exam day, so nothing has to be remembered later. Removing one leaves the plan alone: a window only
 * changes what the badge and the plan do while it covers today.
 */
import React, { useState } from 'react'
import { type PlanWindow } from '@learning-hub/core/planner/windows'
import { useStoredSetting } from '@/lib/settings-store'
import {
  dropWindow,
  upsertWindow,
  validateWindowInput,
  windowFromInput,
  windowFromPace,
  type PaceRow,
} from '@/lib/planner-windows'
import { currentAppLocale, formatCalendarDay } from '@/lib/app-locale'
import { Button, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function ExamWindowCard({
  windows,
  onChange,
  paces,
  today,
}: {
  windows: PlanWindow[]
  onChange: (next: PlanWindow[]) => void
  paces: PaceRow[]
  today: string
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [name, setName] = useState('')
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState('')
  const [error, setError] = useState<string | null>(null)

  const add = () => {
    const problem = validateWindowInput({ name, from, to })
    if (problem) {
      setError(t(`planner.day.windowError.${problem}`))
      return
    }
    setError(null)
    onChange(upsertWindow(windows, windowFromInput({ name, from, to })))
    setName('')
    setTo('')
  }

  return (
    <GlassPanel
      as="section"
      aria-label={t('planner.day.windowEditorTitle')}
      radius={18}
      className="p-4 mb-4 space-y-2"
    >
      <div className="flex items-center justify-between">
        <div className="label">{t('planner.day.windowEditorTitle')}</div>
      </div>
      <p className="text-xs text-secondary">{t('planner.day.windowEditorBody')}</p>

      {windows.length > 0 ? (
        <ul className="space-y-1 text-xs">
          {windows.map((window) => (
            <li key={window.id} className="flex items-center justify-between gap-2">
              <span dir="auto">
                {t('planner.day.windowRow', {
                  name: window.name,
                  from: formatCalendarDay(window.from, currentAppLocale()),
                  to: formatCalendarDay(window.to, currentAppLocale()),
                })}
              </span>
              <Button variant="ghost" onClick={() => onChange(dropWindow(windows, window.id))}>
                {t('planner.day.windowRemove')}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-tertiary">{t('planner.day.windowEmpty')}</p>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('planner.day.windowName')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <TextField
          label={t('planner.day.windowFrom')}
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          label={t('planner.day.windowTo')}
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Button onClick={add}>{t('planner.day.windowAdd')}</Button>
      </div>
      {error ? (
        <p className="text-xs text-status-danger-text" role="alert">
          {error}
        </p>
      ) : null}

      {paces.length > 0 ? (
        <div className="space-y-1 border-t border-neutral-200 dark:border-(--hub-border) pt-2">
          <p className="text-xs text-secondary">{t('planner.day.windowFromExam')}</p>
          <ul className="flex flex-wrap gap-2">
            {paces.map((pace) => (
              <li key={`${pace.courseId}-${pace.examDate}`}>
                <Button
                  variant="ghost"
                  onClick={() => onChange(upsertWindow(windows, windowFromPace(pace, today)))}
                >
                  {t('planner.day.windowFromExamRow', {
                    name: pace.examTitle,
                    date: formatCalendarDay(pace.examDate, currentAppLocale()),
                  })}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </GlassPanel>
  )
}
