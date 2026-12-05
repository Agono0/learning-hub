/**
 * Shared pieces for the three planner directions: the day, the blocks, and the one measured row.
 *
 * Every direction reads the same `/api/*` answers the shipped page reads, through the same query
 * keys, so a direction's header and the shipped cards below it cannot disagree about the day.
 * Nothing here is imported by the app; these are prototypes under the harness.
 */
'use client'

import React from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Play } from 'lucide-react'
import { Button, SelectField } from '@/ui'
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
    queryFn: () => apiGet<{ blocks: DayBlock[] }>('/api/planner/blocks', { from: today, to: today }),
  })
  const busy = useQuery<{ periods: BusyPeriod[] }>({
    queryKey: ['planner-busy', today],
    queryFn: () => apiGet<{ periods: BusyPeriod[] }>('/api/planner/busy', { from: today, to: today }),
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

/**
 * Today's blocks as a schedule row instead of a form.
 *
 * The shipped `TodayBlocksCard` stacks a sentence-long `SelectField` label over each block, so at any
 * width a block is three lines tall and the list reads as a form. One row at `sm:` — block text left,
 * the move control and the two actions right — is what the page needs at 1280; at 390 it stacks,
 * which is right there. Same data, same controls, same destinations as the shipped card.
 */
export function DaySchedule() {
  const day = useDay()
  return (
    <ul className="divide-y divide-black/5 dark:divide-white/10">
      {day.list.map((block) => (
        <li
          key={block.id}
          className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-strong">{block.label}</p>
            <p className="text-xs tabular-nums text-tertiary">
              {hhmm(block.startMinute)}–{hhmm(block.endMinute)} · {block.minutes} min
              {block.partialSeconds ? ` · ${Math.floor(block.partialSeconds / 60)} min in` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SelectField
              label="Move to"
              className="w-24"
              value={String(block.startMinute)}
              onChange={() => {}}
            >
              {[0, 1, 2, 3].map((step) => (
                <option key={step} value={String(block.startMinute + step * 15)}>
                  {hhmm(block.startMinute + step * 15)}
                </option>
              ))}
            </SelectField>
            <Link
              href={`/focus?block=${block.id}`}
              className="btn-secondary btn-md inline-flex items-center gap-1.5"
            >
              <Play className="h-3.5 w-3.5" aria-hidden />
              Start
            </Link>
            <Button variant="ghost">Finished early</Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
