'use client'

/**
 * Planned versus done, the week view (AMB-1805): seven day rows from the first day of the user's
 * week, three plain numbers each. Unplanned minutes are marked inside the focus total, a day with
 * no plan shows zeros, and nothing here is a percentage or a grade.
 *
 * Read only. Planned minutes and finished blocks come from `GET /api/planner/blocks`; focus minutes
 * come from `GET /api/sessions`, summed from stored seconds and rounded once a day as the stats do,
 * so a day's focus number is the one `/metrics` shows for that date. The block state columns are
 * filled by the session's write-back (`FocusLifecycle` sends it once per record, and a failed send
 * is retried when `/focus` or `/planner` opens): a normal end stores `status: 'done'` with
 * `actual_seconds`, an early end leaves the block in progress with `partial_seconds`, so a block
 * reads as done here exactly when the write-back said it finished.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { numberingSystemFor } from '@learning-hub/core/i18n/widget-format'
import {
  weekView,
  type WeekViewBlock,
  type WeekViewSession,
} from '@learning-hub/core/focus/plan-handoff/weekly-view'
import { addDaysToKey, weekStartFor } from '@learning-hub/core/focus/stats-rules'
import { apiGet } from '@/lib/transport'
import { Panel, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

/** 1 is Monday, as `/api/metrics/focus` defaults to. */
const FIRST_DAY_OF_WEEK = 1

function localKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function PlannedVersusDone() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const nf = useMemo(() => {
    const numerals = numberingSystemFor(locale)
    return { format: (value: number) => formatNumber(value, locale, undefined, numerals) }
  }, [locale])
  const [today, setToday] = useState<string | null>(null)
  useEffect(() => {
    setToday(localKey(new Date()))
  }, [])

  const firstDay = today === null ? null : weekStartFor(today, FIRST_DAY_OF_WEEK)
  const lastDay = firstDay === null ? null : addDaysToKey(firstDay, 6)

  const blocks = useQuery<{ blocks: WeekViewBlock[] }>({
    queryKey: ['planned-versus-done', 'blocks', firstDay],
    queryFn: () =>
      apiGet<{ blocks: WeekViewBlock[] }>('/api/planner/blocks', {
        from: firstDay ?? undefined,
        to: lastDay ?? undefined,
      }),
    enabled: firstDay !== null,
  })
  const sessions = useQuery<{ sessions: WeekViewSession[] }>({
    queryKey: ['planned-versus-done', 'sessions', firstDay],
    queryFn: () =>
      apiGet<{ sessions: WeekViewSession[] }>('/api/sessions', {
        from: firstDay ?? undefined,
        to: lastDay ?? undefined,
        limit: 500,
      }),
    enabled: firstDay !== null,
  })

  // A 200 is not a payload: both reads are rendered as lists, so a body without its list (a proxy,
  // a partial deploy, a handler answering `{}`) is a failed read and takes the failure branch,
  // instead of handing `undefined` to `weekView` and throwing inside it.
  const blocksShapeFailed = blocks.data !== undefined && !Array.isArray(blocks.data?.blocks)
  const sessionsShapeFailed = sessions.data !== undefined && !Array.isArray(sessions.data?.sessions)

  const rows = useMemo(
    () =>
      firstDay === null ||
      blocksShapeFailed ||
      sessionsShapeFailed ||
      !blocks.data ||
      !sessions.data
        ? null
        : weekView({
            firstDay,
            blocks: blocks.data.blocks,
            sessions: sessions.data.sessions,
          }),
    [firstDay, blocks.data, sessions.data, blocksShapeFailed, sessionsShapeFailed],
  )

  const failed = blocks.isError || sessions.isError || blocksShapeFailed || sessionsShapeFailed

  return (
    <Panel
      title={t('focWeek.pvd.title')}
      description={t('focWeek.pvd.subtitle')}
      className="space-y-3"
    >
      {failed ? (
        <LoadFailure
          error={blocks.error ?? sessions.error}
          what={t('focWeek.pvd.loadFailed')}
          onRetry={() => {
            void blocks.refetch()
            void sessions.refetch()
          }}
        />
      ) : rows === null ? (
        <>
          <Skeleton className="h-32 w-full" />
          <span role="status" className="sr-only">
            {t('focWeek.loading')}
          </span>
        </>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.day}
              className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
            >
              <p className="text-xs text-tertiary">{row.day}</p>
              <dl className="mt-1 grid grid-cols-3 gap-2">
                <div>
                  <dt className="text-xs text-tertiary">{t('focWeek.pvd.planned')}</dt>
                  <dd className="font-semibold text-strong">
                    {t('focWeek.pvd.minutes', { minutes: row.plannedMinutes ?? 0 })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-tertiary">{t('focWeek.pvd.focused')}</dt>
                  <dd className="font-semibold text-strong">
                    {t('focWeek.pvd.minutes', { minutes: row.focusedMinutes ?? 0 })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-tertiary">{t('focWeek.pvd.blocks')}</dt>
                  <dd className="font-semibold text-strong">{nf.format(row.completedBlocks)}</dd>
                </div>
              </dl>
              {row.unplannedMinutes > 0 ? (
                <p className="mt-1 text-xs text-secondary">
                  {t('focWeek.pvd.unplanned', { minutes: row.unplannedMinutes })}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
