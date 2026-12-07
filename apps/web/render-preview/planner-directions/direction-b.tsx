/**
 * Direction B — "One clock, one day."
 *
 * Idea: today becomes a real clock. The blocks sit on a time axis beside the calendar's busy time,
 * so what is planned, what is already taken and where the next block starts are one picture; the
 * week is a seven-bar strip next to it, and every other planning surface lives behind a tab.
 *
 * What it solves: the shipped page never shows *when* the plan happens — its own day list is below
 * thirteen panels — and it has no single place for "the rest". Here the page is three surfaces at
 * 390px (clock, week, tabs) and the tab owns the other fourteen.
 *
 * Libraries, as the user's second rule requires: the tab indicator is framer-motion `layoutId`
 * (shared-element slide), the day rail's "now" line is GSAP `fromTo` under `gsap.matchMedia`, and the
 * cards themselves are the shipped components. Prototype only; not imported by the app.
 */
'use client'

import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { Play } from 'lucide-react'
import Link from 'next/link'
import { Button, PageHeader, Panel } from '@/ui'
import { TodayBlocksCard } from '@/components/planner/TodayBlocksCard'
import { StudyPlannerMatrix } from '@/components/StudyPlannerMatrix'
import { WorkloadCard } from '@/components/planner/WorkloadCard'
import { MonthCard } from '@/components/planner/MonthCard'
import { PlanHistoryCard } from '@/components/planner/PlanHistoryCard'
import { RebalanceCard } from '@/components/planner/RebalanceCard'
import { DeadlinesCard } from '@/components/planner/DeadlinesCard'
import { WeekSuggestionsCard } from '@/components/planner/WeekSuggestionsCard'
import { ExamPaceLines } from '@/components/planner/ExamPaceLines'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'
import { CalendarSubscriptions } from '@/components/CalendarSubscriptions'
import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import type { WeeklyPlanShape } from '@/components/StudyPlannerMatrix'
import { hhmm, useDay } from './shared'
import { plannerFixtureData } from '../planner-fixtures'

const TABS = ['week', 'load', 'history', 'calendars'] as const
type Tab = (typeof TABS)[number]

const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/** 08:00 → 20:00, the hours a study day is read in. */
const AXIS_START = 8 * 60
const AXIS_END = 20 * 60

export function DirectionB() {
  const day = useDay()
  const data = plannerFixtureData() as {
    plan: {
      savedPlan: WeeklyPlanShape | null
      courses: React.ComponentProps<typeof StudyPlannerMatrix>['courses']
      paces: React.ComponentProps<typeof ExamPaceLines>['paces']
      exams: React.ComponentProps<typeof StudyPlannerMatrix>['exams']
      savedWeeklyMinutes: number
      savedRestDay: number | null
    }
  }
  const [tab, setTab] = useState<Tab>('week')
  const [weeklyMinutes, setWeeklyMinutes] = useState(data.plan.savedWeeklyMinutes)
  const [restDay, setRestDay] = useState<number | ''>(data.plan.savedRestDay ?? '')
  const rail = useRef<HTMLDivElement | null>(null)
  const nowLine = useRef<HTMLDivElement | null>(null)

  // GSAP, not CSS: the line has to travel to its position once, and only when motion is allowed.
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!nowLine.current) return
        gsap.fromTo(
          nowLine.current,
          { y: -24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' },
        )
      })
      return () => mm.revert()
    },
    { scope: rail },
  )

  const span = AXIS_END - AXIS_START
  const pct = (minute: number) =>
    `${Math.max(0, Math.min(100, ((minute - AXIS_START) / span) * 100))}%`
  const nowInAxis = day.now >= AXIS_START && day.now <= AXIS_END

  const plan = data.plan.savedPlan
  const weekMinutes = plan?.blocks.map((block) => block.minutes) ?? [0, 0, 0, 0, 0, 0, 0]
  const weekTotal = weekMinutes.reduce((total, minutes) => total + minutes, 0)
  const weekMax = Math.max(1, ...weekMinutes)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study planner"
        subtitle={new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date())}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <Panel
          title="Today"
          actions={
            <Button variant="ghost" size="sm">
              Close the day
            </Button>
          }
        >
          {/* 08:00 → 20:00 on a 26rem rail: one hour is ~30px, so a 60-minute block is one line. */}
          <div ref={rail} className="relative h-[26rem]">
            {[8, 11, 14, 17, 20].map((hour) => (
              <div
                key={hour}
                className="absolute inset-x-0 flex items-center gap-2"
                style={{ top: `${(((hour * 60 - AXIS_START) / span) * 100).toFixed(2)}%` }}
              >
                <span className="w-9 text-[10px] tabular-nums text-tertiary">
                  {hhmm(hour * 60)}
                </span>
                <span className="h-px grow bg-black/10 dark:bg-white/10" />
              </div>
            ))}

            {day.busy.map((period) => (
              <div
                key={`${period.calendarId}-${period.startMinute}`}
                className="absolute start-9 end-0 rounded bg-neutral-500/10 px-1.5 text-[10px] leading-4 text-tertiary"
                style={{
                  top: pct(period.startMinute),
                  height: `${(((period.endMinute - period.startMinute) / span) * 100).toFixed(2)}%`,
                }}
              >
                <span className="truncate">{period.title ?? 'Busy'}</span>
              </div>
            ))}

            {day.list.map((block) => (
              <div
                key={block.id}
                className="absolute start-9 end-0 flex items-center gap-2 overflow-hidden rounded-md border border-indigo-500/40 bg-indigo-500/10 px-1.5"
                style={{
                  top: pct(block.startMinute),
                  height: `${(((block.endMinute - block.startMinute) / span) * 100).toFixed(2)}%`,
                }}
              >
                <span className="truncate text-xs font-medium text-strong">{block.label}</span>
                <span className="shrink-0 text-[10px] tabular-nums text-tertiary">
                  {hhmm(block.startMinute)}
                </span>
                <Link
                  href={`/focus?block=${block.id}`}
                  className="ms-auto shrink-0 rounded p-1 text-indigo-600 dark:text-indigo-300 h-6 [@media(pointer:coarse)]:min-h-11 w-6 [@media(pointer:coarse)]:min-w-11"
                  aria-label={`Start ${block.label}`}
                >
                  <Play className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}

            {nowInAxis ? (
              <div
                ref={nowLine}
                className="pointer-events-none absolute start-6 end-0 flex items-center gap-1"
                style={{ top: pct(day.now) }}
              >
                <span className="rounded-full bg-rose-600 px-1.5 text-[10px] font-semibold text-white">
                  now
                </span>
                <span className="h-px grow bg-rose-600" />
              </div>
            ) : null}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="This week" description={`${weekTotal} min planned across 7 days`}>
            <div className="flex items-end justify-between gap-1" aria-hidden>
              {weekMinutes.map((minutes, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-indigo-500/70"
                    style={{ height: `${Math.round((minutes / weekMax) * 64) + 2}px` }}
                  />
                  <span className="text-[10px] text-tertiary">{DAY_INITIALS[index]}</span>
                </div>
              ))}
            </div>
            <ul className="space-y-1 text-xs text-secondary">
              {data.plan.exams?.map((exam) => (
                <li key={exam.id} className="flex items-baseline justify-between gap-2">
                  <span className="truncate">{exam.title}</span>
                  <span className="shrink-0 tabular-nums text-tertiary">
                    {Math.max(
                      0,
                      Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86_400_000),
                    )}{' '}
                    d
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-neutral-200 dark:border-(--hub-border)">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-selected={tab === name}
            className="relative px-3 py-2 text-sm capitalize text-secondary h-6 [@media(pointer:coarse)]:min-h-11"
          >
            {tab === name ? (
              <motion.span
                layoutId="planner-tab-indicator"
                className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-indigo-600"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            ) : null}
            {name}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {tab === 'week' ? (
          <>
            <TodayBlocksCard />
            <Panel title="The template">
              <StudyPlannerMatrix
                plan={plan}
                courses={data.plan.courses}
                exams={data.plan.exams}
                weeklyMinutes={weeklyMinutes}
                restDay={restDay}
                onUpdateWeeklyMinutes={setWeeklyMinutes}
                onUpdateRestDay={setRestDay}
                onRebuildPlan={() => {}}
                onRemovePlan={() => {}}
                isRebuilding={false}
              />
            </Panel>
            <WeekSuggestionsCard />
          </>
        ) : null}
        {tab === 'load' ? (
          <>
            <WorkloadCard />
            <MonthCard />
            <RebalanceCard />
            <DeadlinesCard />
            <ExamPaceLines paces={data.plan.paces} />
            <TaskPlannerBoard />
          </>
        ) : null}
        {tab === 'history' ? (
          <>
            <PlanHistoryCard />
          </>
        ) : null}
        {tab === 'calendars' ? (
          <>
            <CalendarSubscriptions />
            <CalendarFeedPanel />
          </>
        ) : null}
      </div>
    </div>
  )
}
