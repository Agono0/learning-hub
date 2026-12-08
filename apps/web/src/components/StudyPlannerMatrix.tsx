'use client'

import { currentAppLocale, formatCalendarDay } from '@/lib/app-locale'

/**
 * Study Planner Matrix — Interactive 7-day study block scheduler,
 * exam pressure radar, and spaced countdown pacing engine.
 *
 * Implements cognitive pacing principles:
 * - Distributed practice (Cepeda et al. 2006/2008): optimal review gaps
 * - Pre-exam expressive writing & mock checkpoint (Ramirez & Beilock 2011)
 * - Workload balancing based on real course progress and exam proximity
 */
import React, { useState } from 'react'
import {
  AlertTriangle,
  CalendarCheck,
  Clock,
  Download,
  GraduationCap,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import { Badge, Button, IconButton, Panel } from '@/ui'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface PlannerCourse {
  courseId: number
  title: string
  estHours: number
  progressFraction: number
  examDate: string | null
}

export interface PlannerBlock {
  day: number
  minutes: number
  courseId: number | null
  label: string
}

export interface WeeklyPlanShape {
  weeks: number
  weeklyMinutes: number
  restDay: number | null
  blocks: PlannerBlock[]
}

export interface UpcomingExam {
  id: number
  title: string
  date: string
}

export interface StudyPlannerMatrixProps {
  plan: WeeklyPlanShape | null
  courses: PlannerCourse[]
  exams: UpcomingExam[]
  weeklyMinutes: number
  restDay: number | ''
  onUpdateWeeklyMinutes: (minutes: number) => void
  onUpdateRestDay: (day: number | '') => void
  onRebuildPlan: () => void
  onRemovePlan: () => void
  isRebuilding: boolean
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** The same seven days as catalog keys: `DAYS` stays the stable index, this is what a reader sees. */
const DAY_KEYS = [
  'pln.day.sun',
  'pln.day.mon',
  'pln.day.tue',
  'pln.day.wed',
  'pln.day.thu',
  'pln.day.fri',
  'pln.day.sat',
]

/** Calculate days between today and an ISO target date */
function calculateDaysUntil(dateString: string): number {
  const target = new Date(dateString)
  const today = new Date()
  const diffTime = target.getTime() - today.getTime()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
}

/** Optimal spacing gap calculation based on Cepeda et al. (2006/2008) */
/** The spacing advice as a catalog key: the card is read in the learner's language, not in English. */
function optimalReviewGapKey(daysUntilExam: number): string {
  if (daysUntilExam <= 1) return 'pln.mx.gap.immediate'
  if (daysUntilExam <= 7) return 'pln.mx.gap.d1'
  if (daysUntilExam <= 30) return 'pln.mx.gap.d7'
  if (daysUntilExam <= 90) return 'pln.mx.gap.d30'
  return 'pln.mx.gap.d90'
}

export function StudyPlannerMatrix({
  plan,
  courses,
  exams,
  weeklyMinutes,
  restDay,
  onUpdateWeeklyMinutes,
  onUpdateRestDay,
  onRebuildPlan,
  onRemovePlan,
  isRebuilding,
}: StudyPlannerMatrixProps) {
  const { t } = useAppTranslator()
  const [activeDayAdjustment, setActiveDayAdjustment] = useState<Record<number, number>>({})

  const adjustDayMinutes = (day: number, delta: number) => {
    setActiveDayAdjustment((prev) => {
      const current = prev[day] ?? 0
      const next = Math.max(-60, Math.min(120, current + delta))
      return { ...prev, [day]: next }
    })
  }

  return (
    <MotionSurface id="studio.study-planner-matrix" className="space-y-6">
      {/* Configuration & Quick Actions Panel */}
      <Panel>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="planner-weekly-minutes"
                className="block text-xs font-semibold text-neutral-600 dark:text-faint mb-1"
              >
                {t('pln.mx.target')}
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="planner-weekly-minutes"
                  type="number"
                  min={30}
                  max={3000}
                  step={15}
                  value={weeklyMinutes}
                  onChange={(e) => onUpdateWeeklyMinutes(Number(e.target.value))}
                  className="w-32 [@media(pointer:coarse)]:min-h-11 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-sm font-mono text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
                />
                <span className="inline-block text-xs text-tertiary">
                  {t('pln.mx.hours', { hours: Math.round((weeklyMinutes / 60) * 10) / 10 })}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="planner-rest-day"
                className="block text-xs font-semibold text-neutral-600 dark:text-faint mb-1"
              >
                {t('pln.mx.restDay')}
              </label>
              <select
                id="planner-rest-day"
                value={restDay}
                onChange={(e) =>
                  onUpdateRestDay(e.target.value === '' ? '' : Number(e.target.value))
                }
                className="[@media(pointer:coarse)]:min-h-11 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-sm text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/40"
              >
                <option value="">{t('pln.mx.restNone')}</option>
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {t('pln.mx.restOption', { day: t(DAY_KEYS[i]) })}
                  </option>
                ))}
              </select>
            </div>

            <Button
              icon={<Sparkles className="h-4 w-4" />}
              loading={isRebuilding}
              onClick={onRebuildPlan}
            >
              {plan ? t('pln.mx.recompute') : t('pln.mx.build')}
            </Button>
          </div>

          {plan ? (
            <div className="flex items-center gap-2">
              <a
                href="/api/study-plan?format=ics"
                download="learning-hub-study-schedule.ics"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-xs font-medium text-ac-text dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition [@media(pointer:coarse)]:min-h-11"
              >
                <Download className="h-3.5 w-3.5" />
                {t('pln.mx.export')}
              </a>
              <IconButton
                label={t('pln.mx.remove')}
                onClick={onRemovePlan}
                className="rounded-lg hover:bg-rose-50 hover:text-danger-text dark:hover:bg-rose-950/30 dark:hover:text-danger-text"
              >
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
          ) : null}
        </div>
      </Panel>

      {/* Interactive 7-Day Visual Matrix */}
      {plan ? (
        <Panel
          title={
            <div className="flex w-full flex-col items-start gap-1.5 text-start">
              <span>{t('pln.mx.matrix')}</span>
              <div className="flex flex-col items-start gap-1">
                <Badge tone="accent">{t('pln.mx.matrixWeeks', { weeks: plan.weeks })}</Badge>
                <span className="text-xs text-tertiary font-normal">{t('pln.mx.matrixHint')}</span>
              </div>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {DAYS.map((dayName, dayIndex) => {
              const blocks = plan.blocks.filter((b) => b.day === dayIndex)
              const isRest = plan.restDay === dayIndex
              const adjustment = activeDayAdjustment[dayIndex] ?? 0
              const totalBaseMinutes = blocks.reduce((acc, b) => acc + b.minutes, 0)
              const effectiveMinutes = Math.max(0, totalBaseMinutes + adjustment)

              return (
                <div
                  key={dayName}
                  className={`flex flex-col justify-between rounded-xl border p-3 transition min-h-[170px] ${
                    isRest
                      ? 'border-dashed border-neutral-300 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 opacity-75'
                      : 'border-neutral-200 dark:border-neutral-800 bg-(--glass-bg) dark:bg-neutral-900 shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-1.5 border-b border-neutral-100 dark:border-neutral-800/80">
                      <span
                        className={`text-xs font-bold ${isRest ? 'text-faint' : 'text-neutral-900 dark:text-neutral-100'}`}
                      >
                        {t(DAY_KEYS[dayIndex])}
                      </span>
                      {isRest ? (
                        <Badge tone="neutral">{t('pln.mx.rest')}</Badge>
                      ) : (
                        <span className="text-10 font-semibold text-ac-text dark:text-indigo-400">
                          {t('pln.mx.minutes', { n: effectiveMinutes })}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {isRest ? (
                        <div className="text-center py-6 text-11 text-faint italic">
                          {t('pln.mx.restNote')}
                        </div>
                      ) : blocks.length > 0 ? (
                        blocks.map((block, bIdx) => (
                          <div
                            key={bIdx}
                            className="rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 p-2 text-xs"
                          >
                            <div className="font-semibold text-indigo-950 dark:text-indigo-200 break-words">
                              {block.label}
                            </div>
                            <div className="mt-1 flex items-center gap-1 text-10 text-ac-text dark:text-indigo-400">
                              <Clock className="h-3 w-3 shrink-0" aria-hidden />
                              <span>
                                {t('pln.mx.blockMeta', { minutes: block.minutes, n: bIdx + 1 })}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-11 text-faint">
                          {t('pln.mx.free')}
                        </div>
                      )}
                    </div>
                  </div>

                  {!isRest ? (
                    <div className="pt-2 mt-2 border-t border-neutral-100 dark:border-neutral-800/80 text-10 text-tertiary">
                      <span className="block mb-1.5">{t('pln.mx.tune')}</span>
                      <div className="flex items-stretch gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustDayMinutes(dayIndex, -15)}
                          aria-label={t('pln.mx.minus')}
                          className="min-h-11 flex-1 whitespace-nowrap rounded-lg border border-neutral-200 dark:border-neutral-700 px-1 text-11 font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <span dir="ltr">{t('pln.mx.minusShort')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustDayMinutes(dayIndex, 15)}
                          aria-label={t('pln.mx.plus')}
                          className="min-h-11 flex-1 whitespace-nowrap rounded-lg border border-neutral-200 dark:border-neutral-700 px-1 text-11 font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <span dir="ltr">{t('pln.mx.plusShort')}</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </Panel>
      ) : null}

      {/* Exam Pressure & Spaced Countdown Radar */}
      {exams.length > 0 ? (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-danger-text" />
              <span>{t('pln.mx.exams')}</span>
              <Badge tone="danger">{t('pln.mx.upcoming', { n: exams.length })}</Badge>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {exams.map((exam) => {
              const daysLeft = calculateDaysUntil(exam.date)
              const isUrgent = daysLeft >= 0 && daysLeft <= 7
              const isModerate = daysLeft > 7 && daysLeft <= 30
              const optimalGap = t(optimalReviewGapKey(daysLeft))

              return (
                <div
                  key={exam.id}
                  className={`rounded-xl border p-4 space-y-3 transition ${
                    isUrgent
                      ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20'
                      : isModerate
                        ? 'border-amber-300 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20'
                        : 'border-neutral-200 dark:border-neutral-800 bg-(--glass-bg) dark:bg-neutral-900'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                        <GraduationCap className="h-4 w-4 text-ac-text" />
                        {exam.title}
                      </h4>
                      <p className="text-xs text-tertiary font-mono mt-0.5">
                        {t('pln.mx.scheduled', {
                          date: formatCalendarDay(exam.date, currentAppLocale()),
                        })}
                      </p>
                    </div>

                    <Badge tone={isUrgent ? 'danger' : isModerate ? 'warning' : 'success'}>
                      {daysLeft < 0
                        ? t('pln.mx.completed')
                        : daysLeft === 0
                          ? t('pln.mx.today')
                          : daysLeft === 1
                            ? t('pln.mx.tomorrow')
                            : t('pln.mx.daysLeft', { n: daysLeft })}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-neutral-600 dark:text-secondary border-t border-neutral-100 dark:border-neutral-800/80 pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-tertiary">{t('pln.mx.spacing')}</span>
                      <span className="font-semibold text-ac-text dark:text-indigo-400">
                        {optimalGap}
                      </span>
                    </div>

                    {isUrgent ? (
                      <div className="mt-2 rounded-lg bg-rose-100/60 dark:bg-rose-900/30 p-2.5 text-11 text-rose-800 dark:text-rose-200 space-y-1">
                        <div className="flex items-center gap-1 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5" /> {t('pln.mx.stakes')}
                        </div>
                        <p>{t('pln.mx.stakesBody')}</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>
      ) : null}

      {/* Active Enrolled Courses Overview */}
      {courses.length > 0 ? (
        <Panel
          title={
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-status-success-text" />
              <span>{t('pln.mx.courses')}</span>
              <Badge tone="neutral">{t('pln.mx.active', { n: courses.length })}</Badge>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {courses.map((c) => (
              <div key={c.courseId} className="panel-inset p-3 space-y-2 text-xs">
                <div className="font-bold text-neutral-900 dark:text-neutral-100 truncate">
                  {c.title}
                </div>
                <div className="flex items-center justify-between text-tertiary font-mono text-11">
                  <span>{t('pln.mx.workload', { h: c.estHours })}</span>
                  <span>{t('pln.mx.done', { pct: Math.round(c.progressFraction * 100) })}</span>
                </div>
                <div className="w-full bg-neutral-200 dark:bg-neutral-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-1.5 rounded-full transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
                    style={{ width: `${Math.round(c.progressFraction * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}
    </MotionSurface>
  )
}
