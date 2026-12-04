'use client'

/**
 * WorkloadCard: planned, done and available study minutes of today (spec 19.2 PLN-113). The learner types how
 * many minutes they have today (kept on this device); the card reads GET /api/planner/workload and says
 * whether the plan fits. The warning never blocks anything. It has loading, error, empty and fits states, and
 * every string comes from the planning lane catalog in English and Arabic.
 */
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Gauge } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, TextField } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface WorkloadResponse {
  day: {
    date: string
    plannedMinutes: number
    actualMinutes: number
    availableMinutes: number
    overByMinutes: number
    overcommitted: boolean
    unestimatedTasks: number
    blockCount: number
  }
}

const KEY = 'lh.planner.availableToday.v1'

function readMinutes(): string {
  try {
    const v = window.localStorage.getItem(KEY)
    return v && /^\d{1,4}$/.test(v) ? v : '180'
  } catch {
    return '180'
  }
}

export function WorkloadCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const [available, setAvailable] = useState<string>('180')
  React.useEffect(() => setAvailable(readMinutes()), [])

  const minutes = Math.min(1440, Math.max(0, Number.parseInt(available, 10) || 0))
  const q = useQuery<WorkloadResponse>({
    queryKey: ['planner-workload', today, minutes],
    enabled: Boolean(today),
    queryFn: () =>
      apiGet<WorkloadResponse>('/api/planner/workload', { day: today, availableMinutes: minutes }),
  })

  const onChange = (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 4)
    setAvailable(clean)
    try {
      window.localStorage.setItem(KEY, clean)
    } catch {
      // The number is only a convenience on this device.
    }
  }

  const d = q.data?.day
  return (
    <section
      dir={dir}
      aria-label={t('pln.workload.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <Gauge className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.workload.title')}
      </h2>
      <TextField
        label={t('pln.workload.available')}
        className="mb-3 w-56"
        inputMode="numeric"
        value={available}
        onChange={(e) => onChange(e.target.value)}
      />
      {q.isLoading && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.workload.loading')}
        </p>
      )}
      {q.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.workload.error')}</span>
          <Button variant="secondary" onClick={() => void q.refetch()}>
            {t('pln.workload.retry')}
          </Button>
        </div>
      )}
      {d && d.blockCount === 0 && d.actualMinutes === 0 && (
        <p className="text-sm text-secondary">{t('pln.workload.empty')}</p>
      )}
      {d && !(d.blockCount === 0 && d.actualMinutes === 0) && (
        <>
          <dl className="mb-2 grid grid-cols-3 gap-2 text-sm">
            {(
              [
                ['pln.workload.planned', d.plannedMinutes],
                ['pln.workload.actual', d.actualMinutes],
                ['pln.workload.availableLabel', d.availableMinutes],
              ] as const
            ).map(([k, n]) => (
              <div key={k}>
                <dt className="text-xs text-tertiary">{t(k)}</dt>
                <dd className="font-medium text-strong">{t('pln.workload.minutes', { min: n })}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-secondary">
            {d.overcommitted
              ? t('pln.workload.over', { min: d.overByMinutes })
              : t('pln.workload.fits')}
          </p>
          {d.unestimatedTasks > 0 && (
            <p className="mt-1 text-xs text-tertiary">
              {t('pln.workload.floor', { n: d.unestimatedTasks })}
            </p>
          )}
        </>
      )}
    </section>
  )
}
