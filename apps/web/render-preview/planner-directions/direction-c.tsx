/**
 * Direction C — "One bar for the plan, three surfaces for the day."
 *
 * Idea: every control that shapes the plan (weekly minutes, rest day, rebuild, start the next block)
 * lives in one bar that stays put while the page scrolls, and the page body is exactly three
 * surfaces: today, this week, this month's load. Everything else — deadlines, history, exams,
 * calendars, the task board — moves into one "More" sheet instead of extending the page.
 *
 * What it solves: on the shipped page the plan's four controls are buried under thirteen read-only
 * panels, and the page grows by a panel per feature. Here the controls are always one thumb away and
 * the page length stops depending on how many planning features exist.
 *
 * Libraries: the sheet is framer-motion `AnimatePresence` + `motion.div` with a spring, gated by
 * `useReducedMotion`; controls and cards are the shipped kit and the shipped planner components.
 * Prototype only; not imported by the app.
 */
'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Minus, Play, Plus, SlidersHorizontal, X } from 'lucide-react'
import { Button, PageHeader, Panel, SelectField } from '@/ui'
import { TodayBlocksCard } from '@/components/planner/TodayBlocksCard'
import { StudyPlannerMatrix } from '@/components/StudyPlannerMatrix'
import { MonthCard } from '@/components/planner/MonthCard'
import { WorkloadCard } from '@/components/planner/WorkloadCard'
import { DeadlinesCard } from '@/components/planner/DeadlinesCard'
import { WeekSuggestionsCard } from '@/components/planner/WeekSuggestionsCard'
import { RebalanceCard } from '@/components/planner/RebalanceCard'
import { PlanHistoryCard } from '@/components/planner/PlanHistoryCard'
import { ExamPaceLines } from '@/components/planner/ExamPaceLines'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'
import { CalendarSubscriptions } from '@/components/CalendarSubscriptions'
import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import type { WeeklyPlanShape } from '@/components/StudyPlannerMatrix'
import { hhmm, useDay } from './shared'
import { plannerFixtureData } from '../planner-fixtures'

export function DirectionC() {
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
  const [weeklyMinutes, setWeeklyMinutes] = useState(data.plan.savedWeeklyMinutes)
  const [restDay, setRestDay] = useState<number | ''>(data.plan.savedRestDay ?? '')
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).has('sheet'))
  const still = useReducedMotion()

  return (
    <div className="space-y-4">
      <PageHeader title="Study planner" subtitle={`${day.list.length} blocks today`} />

      {/* The bar: the only controls on the page, reachable at any scroll position. */}
      <div className="sticky top-0 z-10 -mx-4 border-y border-neutral-200 bg-white/85 px-4 py-2 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/85">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              aria-label="15 fewer minutes a week"
              onClick={() => setWeeklyMinutes((m) => Math.max(60, m - 15))}
              icon={<Minus className="h-4 w-4" />}
            />
            <span className="min-w-24 text-center text-sm font-semibold tabular-nums text-strong">
              {weeklyMinutes} min / week
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="15 more minutes a week"
              onClick={() => setWeeklyMinutes((m) => m + 15)}
              icon={<Plus className="h-4 w-4" />}
            />
          </div>
          <SelectField
            label="Rest day"
            className="w-24"
            value={String(restDay)}
            onChange={(event) =>
              setRestDay(event.target.value === '' ? '' : Number(event.target.value))
            }
          >
            <option value="">No rest day</option>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </SelectField>
          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:ms-auto sm:w-auto">
            <Button
              variant="secondary"
              onClick={() => setOpen(true)}
              icon={<SlidersHorizontal className="h-4 w-4" />}
            >
              More
            </Button>
            <Button icon={<Play className="h-4 w-4" />} disabled={!day.next}>
              {day.next ? `Start ${hhmm(day.next.startMinute)}` : 'Start'}
            </Button>
          </div>
        </div>
      </div>

      <TodayBlocksCard />

      <Panel title="This week">
        <StudyPlannerMatrix
          plan={data.plan.savedPlan}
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

      <div className="grid gap-4 [&>*]:min-w-0 md:grid-cols-2">
        <WorkloadCard />
        <MonthCard />
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-20 flex items-end justify-center bg-black/30"
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-label="More planning surfaces"
              className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl dark:bg-(--hub-panel)"
              initial={still ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={still ? { opacity: 0 } : { y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-strong">More planning surfaces</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  icon={<X className="h-4 w-4" />}
                />
              </div>
              <div className="space-y-4">
                <WeekSuggestionsCard />
                <DeadlinesCard />
                <RebalanceCard />
                <PlanHistoryCard />
                <ExamPaceLines paces={data.plan.paces} />
                <TaskPlannerBoard />
                <CalendarSubscriptions />
                <CalendarFeedPanel />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
