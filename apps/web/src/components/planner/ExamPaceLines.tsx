'use client'
import React from 'react'
import Link from 'next/link'
import { type CalendarPrefs } from '@learning-hub/core/settings/calendar-prefs'
import type { PaceResult } from '@learning-hub/core/exam-prep/pace'
import { formatDatePref } from '@learning-hub/core/settings/calendar-prefs'
import { paceLine } from '@/lib/pace-line'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useStoredSetting } from '@/lib/settings-store'
import './planner-lane-catalogs'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export interface CoursePaceView extends PaceResult {
  courseId: number
  examTitle: string
  examDate: string
}

/**
 * The exam date as the person chose to read dates, not the raw ISO string the
 * API sends. An unparseable date falls back to the string rather than "Invalid
 * Date", so a bad row stays visible instead of turning into noise.
 */
function examDateLabel(iso: string, prefs: CalendarPrefs, locale: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return iso
  return formatDatePref(at, prefs, locale)
}

/** Coverage pace under the exam countdown, one line per course (PLN-121). */
export function ExamPaceLines({
  paces,
  prefs,
}: {
  paces: CoursePaceView[]
  /** Resolved calendar preferences; the hook supplies them in the app. */
  prefs?: CalendarPrefs
}) {
  const { t } = useAppTranslator()
  const stored = useCalendarPrefs()
  const calendar = prefs ?? stored
  const locale = useStoredSetting<string>('language.locale')
  if (paces.length === 0) return null
  return (
    <GlassPanel
      as="section"
      aria-label={t('planner.day.coveragePace')}
      radius={18}
      className="p-4 mb-4"
    >
      {/* The key is the one this section already paints as its aria-label two lines up, so the
          visible label and the name a screen reader reads are the same words in the same language
          (#8018). */}
      <div className="label mb-2">{t('planner.day.coveragePace')}</div>
      <ul className="space-y-2">
        {paces.map((p) => {
          const line = paceLine(p)
          return (
            <li key={`${p.courseId}-${p.examDate}`} className="text-sm">
              <span className="text-xs text-tertiary">
                {p.examTitle} · {examDateLabel(p.examDate, calendar, locale)}
              </span>
              <p dir="auto" className={line.tone === 'warn' ? 'text-danger-text' : undefined}>
                {line.text}{' '}
                <Link href={`/courses/course?id=${p.courseId}`} className="underline">
                  {t('a14.authoring.panel.course')}
                </Link>
              </p>
              {line.detail && <p className="text-xs text-tertiary">{line.detail}</p>}
            </li>
          )
        })}
      </ul>
    </GlassPanel>
  )
}
