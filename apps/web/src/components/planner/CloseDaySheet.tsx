'use client'

/**
 * CloseDaySheet (spec 08.05, AMB-503): what the day planned, what it got, and one action for the rest.
 *
 * The sheet is a working surface over the core rules, not a second plan: it marks items done or
 * partial, carries the open ones forward with their original date and carry count, and replans what
 * is left into the minutes the evening still has. A day nobody planned shows no adherence figure
 * instead of a confident zero (rule 6), and carrying never duplicates a task (rule 3).
 *
 * Honest gap, stated in the PR: the marks and the replan are held in this component for the session.
 * Writing them back needs the day-plan row, which needs a migration number from the integration lead.
 */
import React, { useState } from 'react'
import { MoonStar, Undo2 } from 'lucide-react'
import { adherence, carryOver, replan, unfinishedItems } from '@learning-hub/core/planner/adherence'
import type { PlanItem } from '@learning-hub/core/planner/adherence'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, EmptyState, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type T = (key: string, params?: Record<string, string | number>) => string

function stateLabel(state: PlanItem['state'], t: T): string {
  if (state === 'done') return t('planner.day.closeDone')
  if (state === 'partial') return t('planner.day.closePartial')
  return t('planner.day.closePending')
}

export function CloseDaySheet({ items: initial }: { items: PlanItem[] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [items, setItems] = useState<PlanItem[]>(initial)
  const [minutesLeft, setMinutesLeft] = useState<string>('60')
  const [plan, setPlan] = useState<{
    order: string[]
    deferred: string[]
    previous: string[]
  } | null>(null)

  const stats = adherence(items)
  const open = unfinishedItems(items)
  const carried = items.filter((item) => item.state === 'carried')
  const flagged = carried.filter((item) => (item.carryCount ?? 0) >= 3)
  const mostCarried = flagged.reduce((most, item) => Math.max(most, item.carryCount ?? 0), 0)

  const mark = (id: string, state: PlanItem['state']) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              state,
              minutesDone:
                state === 'done'
                  ? item.minutes
                  : state === 'partial'
                    ? Math.round(item.minutes / 2)
                    : undefined,
            }
          : item,
      ),
    )
    setPlan(null)
  }

  const carry = () => {
    const result = carryOver(items)
    setItems(result.items)
    setPlan(null)
  }

  const replanRest = () => {
    const minutes = Number(minutesLeft)
    const result = replan(unfinishedItems(items), {
      remainingMinutes: Number.isFinite(minutes) ? minutes : 0,
    })
    setPlan(result)
  }

  const undo = () => setPlan(null)

  return (
    <GlassPanel
      as="section"
      aria-labelledby="close-day-title"
      radius={18}
      className="p-4 space-y-3"
    >
      <header className="space-y-1">
        <h2 id="close-day-title" className="flex items-center gap-2 text-sm font-medium">
          <MoonStar aria-hidden className="h-4 w-4" />
          {t('planner.day.closeTitle')}
        </h2>
        <p className="text-xs text-secondary">
          {stats.percent === null
            ? t('planner.day.closeNoPlan')
            : t('planner.day.closeAdherence', {
                planned: String(stats.plannedMinutes),
                done: String(stats.completedMinutes),
              })}
        </p>
        {stats.percent !== null ? (
          <Badge tone="neutral" data-testid="close-day-percent">
            {`${stats.percent}%`}
          </Badge>
        ) : null}
      </header>

      {items.length === 0 ? (
        <EmptyState title={t('planner.day.closeEmpty')} />
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 dark:border-(--hub-border) px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm">{item.kind ?? item.taskId ?? item.id}</p>
                <p className="text-xs text-secondary">
                  {`${item.minutes} min · ${stateLabel(item.state, t)}`}
                </p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" onClick={() => mark(item.id, 'done')}>
                  {t('planner.day.closeDone')}
                </Button>
                <Button variant="ghost" onClick={() => mark(item.id, 'partial')}>
                  {t('planner.day.closePartial')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <Button variant="secondary" onClick={carry} disabled={open.length === 0}>
          {t('planner.day.closeCarry')}
        </Button>
        <TextField
          label={t('planner.day.closeReplan')}
          type="number"
          min={0}
          max={1440}
          value={minutesLeft}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            setMinutesLeft(event.target.value)
          }
          className="w-28"
        />
        <Button variant="primary" onClick={replanRest} disabled={open.length === 0}>
          {t('planner.day.closeReplan')}
        </Button>
        {plan ? (
          <Button variant="ghost" onClick={undo}>
            <Undo2 aria-hidden className="me-1 h-4 w-4" />
            {t('planner.day.closeUndo')}
          </Button>
        ) : null}
      </div>

      {flagged.length > 0 ? (
        <p className="text-xs text-status-warning-text">
          {/* The copy is about one item's carry count, so it reads the count, not how many items are
              flagged: one item carried three times said "Carried 1 times" before this. */}
          {t(mostCarried === 1 ? 'planner.day.closeFlaggedOne' : 'planner.day.closeFlagged', {
            count: mostCarried,
          })}
        </p>
      ) : null}

      {items.length > 0 && open.length === 0 ? (
        <p className="text-xs text-secondary">{t('planner.day.closeEmpty')}</p>
      ) : null}

      {plan ? (
        <div className="space-y-1 text-xs text-secondary">
          <p>{t('planner.day.closeReplanDone', { count: plan.order.length })}</p>
          {plan.deferred.length > 0 ? (
            <p>{t('planner.day.closeDeferred', { count: plan.deferred.length })}</p>
          ) : null}
        </div>
      ) : null}
    </GlassPanel>
  )
}
