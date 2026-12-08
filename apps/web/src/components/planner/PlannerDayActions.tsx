'use client'

/**
 * PlannerDayActions - the day's blocks and the actions on them, in one place (direction B).
 *
 * This is the content of the planner's "Start times and actions" line: the same blocks the clock
 * draws, as rows with their times, their minutes, the mark the calendar put on them, and the three
 * actions a learner actually takes on a block - finish it early, move it (drag the glass on the
 * ring, or arrow keys), remove it. Starting a block is not one of them: that is the panel's one
 * primary action, so there is no Start beside every row competing with it.
 *
 * The moves and the early finish go through `POST /api/planner/reschedule`, which shifts the blocks
 * they land on and hands back an undo; the result says what moved and offers that undo. The ring is
 * a slider, so it takes arrow keys, Home and End as well as a pointer.
 *
 * A session time that did not land is retried when the planner opens (F15 rule 7), and the block
 * says so until it does.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  blockWriteBackSender,
  readPending,
  retryPending,
} from '@learning-hub/core/focus/plan-handoff/write-back'
import type { CalendarEvent } from '@learning-hub/core/planner/conflicts'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { useStudyDays } from './use-study-days'
import { OneClockDial, type DayBlock as DialBlock } from './OneClockDial'
import { DayBlockList } from './DayBlockList'
import { CLOCK_WINDOW } from './planner-day-clock'
import './planner-lane-catalogs'

export interface PlannerDayBlockRow {
  /** The stored block's id, which the focus screen opens it by (F14). */
  id: number
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  courseId: number | null
  label: string
  /** How the block went: null reads as planned (F15 sets 'in-progress' and 'done'). */
  status?: string | null
  partialSeconds?: number | null
  actualSeconds?: number | null
}

interface MoveResult {
  applied: boolean
  skippedReason: string | null
  moved: unknown[]
  unscheduled: unknown[]
  undo: unknown
}

const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

const minutesOf = (seconds: number) => (seconds > 0 ? Math.max(1, Math.floor(seconds / 60)) : 0)

export function PlannerDayActions({
  onDelete,
}: {
  onDelete?: (block: PlannerDayBlockRow) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const qc = useQueryClient()
  const [last, setLast] = useState<{ message: string; undo: unknown } | null>(null)
  const [failed, setFailed] = useState(false)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [draftStart, setDraftStart] = useState<number | null>(null)

  const blocks = useQuery<{
    blocks: PlannerDayBlockRow[]
    unassigned?: { date: string; seconds: number }[]
  }>({
    queryKey: ['planner-blocks', today],
    enabled: Boolean(today),
    queryFn: () =>
      apiGet<{ blocks: PlannerDayBlockRow[]; unassigned?: { date: string; seconds: number }[] }>(
        '/api/planner/blocks',
        { from: today, to: today },
      ),
  })
  // The calendar's busy time, so a row can say "moved" where the day really moved it (AMB-505).
  const busy = useQuery<{
    periods: (CalendarEvent & { date: string })[]
  }>({
    queryKey: ['planner-busy', today],
    enabled: Boolean(today),
    queryFn: () =>
      apiGet<{ periods: (CalendarEvent & { date: string })[] }>('/api/planner/busy', {
        from: today,
        to: today,
      }),
  })

  const [pendingBlocks, setPendingBlocks] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    const read = () =>
      setPendingBlocks(new Set(readPending(window.localStorage).map((e) => e.blockId)))
    read()
    void retryPending(window.localStorage, blockWriteBackSender(apiSend)).then((landed) => {
      read()
      if (landed > 0) void qc.invalidateQueries({ queryKey: ['planner-blocks'] })
    })
  }, [qc])

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['planner-blocks'] })
    void qc.invalidateQueries({ queryKey: ['planner-workload'] })
  }

  const run = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiSend<MoveResult>('/api/planner/reschedule', 'POST', body),
    onSuccess: (r, vars) => {
      setFailed(false)
      if (vars.action === 'undo') {
        setLast({ message: t('pln.blocks.undone'), undo: null })
      } else {
        const parts = [
          r.moved.length > 0
            ? t('pln.blocks.moved', { n: r.moved.length })
            : t('pln.blocks.nothingMoved'),
        ]
        if (r.unscheduled.length > 0)
          parts.push(t('pln.blocks.unscheduled', { n: r.unscheduled.length }))
        setLast({ message: parts.join(' '), undo: r.applied ? r.undo : null })
      }
      refresh()
    },
    onError: () => {
      setFailed(true)
      setLast(null)
      refresh()
    },
  })

  const list = blocks.data?.blocks ?? []
  const unassignedMinutes = minutesOf(
    (blocks.data?.unassigned ?? []).reduce((sum, u) => sum + u.seconds, 0),
  )

  const dialBlocks: DialBlock[] = useMemo(
    () =>
      list.map((b) => ({
        id: String(b.id),
        title: b.label,
        startMin: b.startMinute,
        endMin: b.endMinute,
      })),
    [list],
  )
  const selectedBlock = list.find((b) => String(b.id) === selectedBlockId) ?? null
  const nowMinute = useMemo(() => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  }, [])
  const dialValue = draftStart ?? selectedBlock?.startMinute ?? nowMinute

  const move = (b: PlannerDayBlockRow, start: number) => {
    if (!today || start === b.startMinute) return
    const length = b.endMinute - b.startMinute
    if (start + length > CLOCK_WINDOW.endMinute) return
    run.mutate({
      action: 'conflict',
      date: today,
      changed: {
        startMinute: start,
        endMinute: start + length,
        from: { startMinute: b.startMinute, endMinute: b.endMinute },
      },
      window: CLOCK_WINDOW,
    })
  }

  const early = (b: PlannerDayBlockRow) => {
    if (!today) return
    run.mutate({
      action: 'early-finish',
      date: today,
      finished: { startMinute: b.startMinute, endMinute: b.endMinute },
      freedFrom: b.startMinute,
      window: CLOCK_WINDOW,
    })
  }

  return (
    <div className="space-y-3">
      {blocks.isLoading && (
        <p role="status" className="text-xs text-secondary">
          {t('pln.blocks.loading')}
        </p>
      )}
      {blocks.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.blocks.error')}</span>
          <Button variant="secondary" size="sm" onClick={() => void blocks.refetch()}>
            {t('pln.blocks.retry')}
          </Button>
        </div>
      )}

      {list.length > 0 && (
        <div className="flex flex-col items-center gap-2" data-plan-clock="">
          <OneClockDial
            blocks={dialBlocks}
            valueMin={dialValue}
            selectedId={selectedBlockId}
            onSelectBlock={setSelectedBlockId}
            onChangeMin={setDraftStart}
            onCommitMin={(min) => {
              setDraftStart(null)
              if (selectedBlock) move(selectedBlock, min)
            }}
            size={220}
            label={t('pln.clock.label')}
          />
          <p className="text-center text-xs text-tertiary" data-testid="plan-clock-hint">
            {selectedBlock ? t('pln.clock.hint') : t('pln.clock.idle')}
          </p>
          {selectedBlock ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-xs tabular-nums text-secondary" dir="ltr">
                {hhmm(selectedBlock.startMinute)}–{hhmm(selectedBlock.endMinute)}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={run.isPending}
                onClick={() => early(selectedBlock)}
              >
                {t('pln.blocks.finishedEarly')}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <DayBlockList
        blocks={list.map((b) => ({
          id: String(b.id),
          startMinute: b.startMinute,
          endMinute: b.endMinute,
          label: b.label,
          status: b.status ?? null,
          actualSeconds: b.actualSeconds ?? null,
          partialSeconds: b.partialSeconds ?? null,
        }))}
        events={busy.data?.periods ?? []}
        visibleCalendars={[...new Set((busy.data?.periods ?? []).map((p) => p.calendarId))]}
        today={today ?? ''}
        calendarFailed={busy.isError}
        loading={blocks.isLoading}
        pendingIds={pendingBlocks}
        onDelete={
          onDelete
            ? (block) => {
                const row = list.find((b) => String(b.id) === block.id)
                if (row) onDelete(row)
              }
            : undefined
        }
      />

      {unassignedMinutes > 0 && (
        <p className="text-xs text-tertiary" data-testid="plan-unassigned">
          {t('focWriteBack.unassigned', { n: unassignedMinutes })}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-secondary">
          {t('pln.blocks.moveFailed')}
        </p>
      )}
      {last && (
        <p role="status" className="flex flex-wrap items-center gap-3 text-sm text-secondary">
          <span>{last.message}</span>
          {last.undo ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={run.isPending}
              onClick={() => run.mutate({ action: 'undo', date: today, undo: last.undo })}
            >
              {t('pln.blocks.undo')}
            </Button>
          ) : null}
        </p>
      )}
      <p className="text-xs text-tertiary">{t('pln.blocks.note')}</p>
    </div>
  )
}
