/**
 * Direction A — "Answer the day, then put the plan away."
 *
 * Idea: the page opens on the one thing a learner came for (the next block, with the minutes it
 * needs and one Start), and the thirteen planning surfaces that are not today's answer sit behind
 * one labelled disclosure instead of competing with it.
 *
 * What it solves: the shipped page stacks ~20 panels at one weight in a fixed order, so nothing on
 * it is the primary action; here one panel is, three measured numbers sit under it, and the rest of
 * the page is one line tall until asked for.
 *
 * Prototype: composed from the shipped cards (`TodayBlocksCard`, `DayBlockList`, `StudyPlannerMatrix`
 * and the rest) with the harness fixtures. It is not imported by the app.
 */
'use client'

import React, { useState } from 'react'
import { Play, ChevronDown } from 'lucide-react'
import { Button, PageHeader, Panel } from '@/ui'
import { MotionSurface } from '@/motion'
import { DayBlockList } from '@/components/planner/DayBlockList'
import { StudyPlannerMatrix } from '@/components/StudyPlannerMatrix'
import { WorkloadCard } from '@/components/planner/WorkloadCard'
import { DeadlinesCard } from '@/components/planner/DeadlinesCard'
import { WeekSuggestionsCard } from '@/components/planner/WeekSuggestionsCard'
import { MonthCard } from '@/components/planner/MonthCard'
import { RebalanceCard } from '@/components/planner/RebalanceCard'
import { PlanHistoryCard } from '@/components/planner/PlanHistoryCard'
import { DailyTargetCard } from '@/components/planner/DailyTargetCard'
import { EnergyCurveCard } from '@/components/planner/EnergyCurveCard'
import { ReminderReconcileCard } from '@/components/planner/ReminderReconcileCard'
import { CloseDaySheet } from '@/components/planner/CloseDaySheet'
import { ExamWindowCard } from '@/components/planner/ExamWindowCard'
import { ExamPaceLines } from '@/components/planner/ExamPaceLines'
import { TaskPlannerBoard } from '@/components/tasks/TaskPlannerBoard'
import { CalendarSubscriptions } from '@/components/CalendarSubscriptions'
import { CalendarFeedPanel } from '@/components/calendar-feed/CalendarFeedPanel'
import type { WeeklyPlanShape } from '@/components/StudyPlannerMatrix'
import type { DailyTarget } from '@learning-hub/core'
import { DaySchedule, Measure, hhmm, useDay } from './shared'
import { plannerFixtureData } from '../planner-fixtures'

export function DirectionA() {
  const day = useDay()
  const data = plannerFixtureData() as {
    plan: {
      savedPlan: WeeklyPlanShape | null
      courses: React.ComponentProps<typeof StudyPlannerMatrix>['courses']
      paces: React.ComponentProps<typeof ExamPaceLines>['paces']
      todayTarget?: DailyTarget
      savedWeeklyMinutes: number
      savedRestDay: number | null
      exams: React.ComponentProps<typeof StudyPlannerMatrix>['exams']
    }
  }
  const [weeklyMinutes, setWeeklyMinutes] = useState(data.plan.savedWeeklyMinutes)
  const [restDay, setRestDay] = useState<number | ''>(data.plan.savedRestDay ?? '')

  const next = day.next
  const exam = data.plan.exams?.[0]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Study planner"
        subtitle={
          exam
            ? `${exam.title} in ${Math.max(
                0,
                Math.ceil((new Date(exam.date).getTime() - Date.now()) / 86_400_000),
              )} days · ${day.list.length} blocks today`
            : `${day.list.length} blocks today`
        }
      />

      <MotionSurface id="planner.page" as="section" className="panel">
        <p className="text-xs text-tertiary">
          {next
            ? `Next up · ${hhmm(next.startMinute)}–${hhmm(next.endMinute)}${
                next.partialSeconds ? ` · ${Math.floor(next.partialSeconds / 60)} min in` : ''
              }`
            : 'Nothing planned for today'}
        </p>
        <h2 className="text-lg font-semibold text-strong">{next?.label ?? 'Your day is clear'}</h2>
        <div className="flex flex-wrap items-end gap-6">
          <Measure label="planned today" value={String(day.minutesPlanned)} unit="min" />
          <Measure label="done" value={String(day.minutesDone)} unit="min" />
          <Measure
            label="blocks left"
            value={String(day.list.filter((b) => b.status !== 'done').length)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<Play className="h-4 w-4" />} disabled={!next}>
            Start this block
          </Button>
          <Button variant="ghost">Close the day</Button>
        </div>
      </MotionSurface>

      <Panel
        title="Today"
        actions={
          <span className="text-xs font-normal text-tertiary">
            {day.list.length} blocks · {day.minutesPlanned} min planned
          </span>
        }
      >
        <DaySchedule />
      </Panel>

      <DayBlockList
        blocks={day.list.map((block) => ({
          id: String(block.id),
          startMinute: block.startMinute,
          endMinute: block.endMinute,
          label: block.label,
        }))}
        events={day.busy.map((period, index) => ({
          id: `${period.calendarId}-${index}`,
          calendarId: period.calendarId,
          startMinute: period.startMinute,
          endMinute: period.endMinute,
          date: period.date,
          title: period.title,
          allDay: period.allDay,
        }))}
        visibleCalendars={[...new Set(day.busy.map((period) => period.calendarId))]}
        today={day.today}
        loading={day.loading}
      />

      <Panel title="This week" description="The template the plan builds from.">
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

      <details className="panel group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-strong">
          <span>Everything else about your plan</span>
          <span className="flex items-center gap-1 text-xs font-normal text-tertiary">
            load, deadlines, month, history, exams, calendars
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </span>
        </summary>
        <div className="mt-4 space-y-4">
          <WorkloadCard />
          <DailyTargetCard target={data.plan.todayTarget} />
          <WeekSuggestionsCard />
          <DeadlinesCard />
          <MonthCard />
          <RebalanceCard />
          <PlanHistoryCard />
          <EnergyCurveCard />
          <ReminderReconcileCard />
          <CloseDaySheet items={[]} />
          <ExamPaceLines paces={data.plan.paces} />
          <ExamWindowCard windows={[]} onChange={() => {}} paces={data.plan.paces} today={day.today} />
          <TaskPlannerBoard />
          <CalendarSubscriptions />
          <CalendarFeedPanel />
        </div>
      </details>
    </div>
  )
}
