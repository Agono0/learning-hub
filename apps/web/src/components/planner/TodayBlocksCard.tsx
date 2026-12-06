'use client'

/**
 * TodayBlocksCard: today's planned study blocks with the two reschedule actions of spec 19.2 PLN-112.
 * "Start at" moves a block to the time the learner picks; the blocks it lands on shift to the next free time.
 * "Finished early" pulls the blocks after it forward. Both call POST /api/planner/reschedule, and the result
 * shows what moved and a one-click Undo that restores the shifted blocks. The time picker is a labelled select
 * so it works by keyboard and screen reader; there is no drag handle. The study window is 06:00 to 23:00;
 * meetings are not read here, so the screen does not know about them. "Start this block" opens the focus
 * screen on the block (F14), which prefills its title and length; nothing starts until the learner presses Start.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { ListChecks, Play } from 'lucide-react'
import {
  blockWriteBackSender,
  readPending,
  retryPending,
} from '@learning-hub/core/focus/plan-handoff/write-back'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, SelectField } from '@/ui'
import { GlassPanel } from '@/components/ui/glass-panel'
import { useStudyDays } from './use-study-days'
import { OneClockDial, type DayBlock } from './OneClockDial'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Block {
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

/** Whole minutes of a seconds value; a started second counts as one so a short session still shows. */
const minutesOf = (seconds: number) => (seconds > 0 ? Math.max(1, Math.floor(seconds / 60)) : 0)

interface MoveResult {
  applied: boolean
  skippedReason: string | null
  moved: unknown[]
  unscheduled: unknown[]
  undo: unknown
}

const WINDOW = { startMinute: 360, endMinute: 1380 }
const STEP = 15

const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function TodayBlocksCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const qc = useQueryClient()
  const [last, setLast] = useState<{ message: string; undo: unknown } | null>(null)
  const [failed, setFailed] = useState(false)
  // The dial's own state: which block is being moved, and the value while a finger is on it. The
  // value is optimistic so the arcs and the label follow the pointer; the write happens on release.
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)
  const [draftStart, setDraftStart] = useState<number | null>(null)

  const blocks = useQuery<{ blocks: Block[]; unassigned?: { date: string; seconds: number }[] }>({
    queryKey: ['planner-today-blocks', today],
    enabled: Boolean(today),
    queryFn: () =>
      apiGet<{ blocks: Block[]; unassigned?: { date: string; seconds: number }[] }>(
        '/api/planner/blocks',
        { from: today, to: today },
      ),
  })

  // F15 rule 7: a session time that did not land is retried when the planner opens.
  const [pendingBlocks, setPendingBlocks] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    const read = () =>
      setPendingBlocks(new Set(readPending(window.localStorage).map((e) => e.blockId)))
    read()
    void retryPending(window.localStorage, blockWriteBackSender(apiSend)).then((landed) => {
      read()
      if (landed > 0) void qc.invalidateQueries({ queryKey: ['planner-today-blocks'] })
    })
  }, [qc])

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['planner-today-blocks'] })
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
  const starts = useMemo(() => {
    const out: number[] = []
    for (let m = WINDOW.startMinute; m + STEP <= WINDOW.endMinute; m += STEP) out.push(m)
    return out
  }, [])

  const dialBlocks: DayBlock[] = useMemo(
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
  // With nothing selected the dial reads the day: the lens sits at the clock's own now.
  const nowMinute = useMemo(() => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  }, [])
  const dialValue = draftStart ?? selectedBlock?.startMinute ?? nowMinute

  const move = (b: Block, start: number) => {
    if (!today || start === b.startMinute) return
    const length = b.endMinute - b.startMinute
    if (start + length > WINDOW.endMinute) return
    run.mutate({
      action: 'conflict',
      date: today,
      changed: {
        startMinute: start,
        endMinute: start + length,
        from: { startMinute: b.startMinute, endMinute: b.endMinute },
      },
      window: WINDOW,
    })
  }

  const early = (b: Block) => {
    if (!today) return
    run.mutate({
      action: 'early-finish',
      date: today,
      finished: { startMinute: b.startMinute, endMinute: b.endMinute },
      freedFrom: b.startMinute,
      window: WINDOW,
    })
  }

  return (
    <GlassPanel
      as="section"
      dir={dir}
      aria-label={t('pln.blocks.title')}
      radius={16}
      className="mb-4 p-4"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <ListChecks className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.blocks.title')}
      </h2>
      {blocks.isLoading && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.blocks.loading')}
        </p>
      )}
      {blocks.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.blocks.error')}</span>
          <Button variant="secondary" onClick={() => void blocks.refetch()}>
            {t('pln.blocks.retry')}
          </Button>
        </div>
      )}
      {blocks.data && list.length === 0 && (
        <p className="text-sm text-secondary">{t('pln.blocks.empty')}</p>
      )}
      {list.length > 0 && (
        <div className="mb-3 flex flex-col items-center gap-2" data-plan-clock="">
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
            size={240}
            label={t('pln.clock.label')}
          />
          <p className="text-center text-xs text-tertiary" data-testid="plan-clock-hint">
            {selectedBlock ? t('pln.clock.hint') : t('pln.clock.idle')}
          </p>
        </div>
      )}

      {list.length > 0 && (
        <ul className="mb-2 space-y-3">
          {list.map((b) => (
            <li key={b.id} className="flex flex-wrap items-end gap-3">
              <span className="min-w-40 text-sm text-strong">
                <bdi>{b.label}</bdi>{' '}
                <span className="text-xs text-tertiary">
                  {hhmm(b.startMinute)}–{hhmm(b.endMinute)}
                </span>
                <span className="block text-xs text-tertiary" data-testid="plan-block-actual">
                  {t('focWriteBack.planned', { n: b.minutes })}
                  {b.status === 'done' && (b.actualSeconds ?? 0) > 0
                    ? ` · ${t('focWriteBack.done', { n: minutesOf(b.actualSeconds ?? 0) })}`
                    : ''}
                  {b.status !== 'done' && (b.partialSeconds ?? 0) > 0
                    ? ` · ${t('focWriteBack.partial', { n: minutesOf(b.partialSeconds ?? 0) })}`
                    : ''}
                </span>
                {pendingBlocks.has(String(b.id)) && (
                  <span className="block text-xs text-tertiary" data-testid="plan-block-pending">
                    {t('focWriteBack.pending')}
                  </span>
                )}
              </span>
              <SelectField
                label={t('pln.blocks.startAt')}
                aria-label={t('pln.blocks.moveTo', { label: b.label })}
                className="w-32"
                value={String(b.startMinute)}
                disabled={run.isPending}
                onChange={(e) => move(b, Number(e.target.value))}
              >
                {starts.map((m) => (
                  <option key={m} value={String(m)}>
                    {hhmm(m)}
                  </option>
                ))}
              </SelectField>
              <Link
                href={`/focus?block=${b.id}`}
                className="btn-secondary btn-md inline-flex items-center gap-1.5"
                aria-label={t('focBlockStart.startFor', { label: b.label })}
                data-testid="plan-block-start"
              >
                <Play className="h-3.5 w-3.5" aria-hidden />
                {t('focBlockStart.start')}
              </Link>
              <Button
                variant="secondary"
                disabled={run.isPending}
                aria-label={t('pln.blocks.finishedEarlyFor', { label: b.label })}
                onClick={() => early(b)}
              >
                {t('pln.blocks.finishedEarly')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {unassignedMinutes > 0 && (
        <p className="mb-2 text-xs text-tertiary" data-testid="plan-unassigned">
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
              disabled={run.isPending}
              onClick={() => run.mutate({ action: 'undo', date: today, undo: last.undo })}
            >
              {t('pln.blocks.undo')}
            </Button>
          ) : null}
        </p>
      )}
      <p className="mt-2 text-xs text-tertiary">{t('pln.blocks.note')}</p>
    </GlassPanel>
  )
}
