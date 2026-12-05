/**
 * Shared pieces for the three planner directions: the day, the blocks, and the one measured row.
 *
 * Every direction reads the same `/api/*` answers the shipped page reads, through the same query
 * keys, so a direction's header and the shipped cards below it cannot disagree about the day.
 * Nothing here is imported by the app; these are prototypes under the harness.
 */
'use client'

import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'

export interface DayBlock {
  id: number
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  courseId: number | null
  label: string | null
  status?: string | null
  partialSeconds?: number | null
  actualSeconds?: number | null
}

export interface BusyPeriod {
  calendarId: string
  startMinute: number
  endMinute: number
  title: string | null
  allDay: boolean
  date: string
}

export function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`
}

export function nowMinute(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}

export function hhmm(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
}

/** Today's blocks and the calendar's busy time, the same queries the page runs. */
export function useDay() {
  const today = todayKey()
  const blocks = useQuery<{ blocks: DayBlock[] }>({
    queryKey: ['planner-blocks', today],
    queryFn: () =>
      apiGet<{ blocks: DayBlock[] }>('/api/planner/blocks', { from: today, to: today }),
  })
  const busy = useQuery<{ periods: BusyPeriod[] }>({
    queryKey: ['planner-busy', today],
    queryFn: () =>
      apiGet<{ periods: BusyPeriod[] }>('/api/planner/busy', { from: today, to: today }),
  })
  const list = [...(blocks.data?.blocks ?? [])].sort((a, b) => a.startMinute - b.startMinute)
  const now = nowMinute()
  const next = list.find((block) => block.endMinute > now) ?? list[0] ?? null
  const done = list.filter((block) => block.status === 'done')
  const minutesPlanned = list.reduce((total, block) => total + block.minutes, 0)
  const minutesDone = list.reduce((total, block) => {
    const seconds = block.status === 'done' ? block.actualSeconds : block.partialSeconds
    return total + Math.floor((seconds ?? 0) / 60)
  }, 0)
  return {
    today,
    now,
    list,
    next,
    done,
    minutesPlanned,
    minutesDone,
    busy: busy.data?.periods ?? [],
    loading: blocks.isLoading,
  }
}

/** One measured number with its label: the only row every direction keeps above the fold. */
export function Measure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-lg font-semibold tabular-nums text-strong">
        {value}
        {unit ? <span className="text-xs font-normal text-tertiary"> {unit}</span> : null}
      </span>
      <span className="text-xs text-tertiary">{label}</span>
    </div>
  )
}
