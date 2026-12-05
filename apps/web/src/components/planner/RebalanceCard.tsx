'use client'

/**
 * RebalanceCard: a rebalance of the remaining study blocks the learner inspects before accepting (spec 19.9
 * PLN-182). The learner picks the last study day and the most blocks a day; "Show the new spread" calls
 * POST /api/planner/rebalance with action preview and nothing changes. The card then shows the per-day diff, how
 * many blocks would move and any shortfall (with the catch-up and soft-deadline offers named in the sentence).
 * Accept applies it; "Keep my plan" does nothing. A stale preview is refused by the server and the card says so.
 */
import React, { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Scale } from 'lucide-react'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, SelectField, TextField } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Preview {
  diff: { date: string; before: number; after: number }[]
  moves: unknown[]
  shortfallItems: number
  dayLimit: number
  unchanged: boolean
}
interface PreviewResponse {
  preview: Preview
  fingerprint: string
}
interface AcceptResponse {
  changed: boolean
  applied: number
  noRoom: number
}

export function RebalanceCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { ledger } = useStudyDays()
  const today = ledger.data?.today
  const qc = useQueryClient()
  const [lastDay, setLastDay] = useState('')
  const [ceiling, setCeiling] = useState('3')
  const [shown, setShown] = useState<PreviewResponse | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [failed, setFailed] = useState<'error' | 'stale' | null>(null)

  const base = () => ({ today, lastDay, ceilingItems: Number(ceiling) })
  const fmt = (key: string) =>
    new Intl.DateTimeFormat(resolved, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(`${key}T00:00:00Z`),
    )

  const preview = useMutation({
    mutationFn: () =>
      apiSend<PreviewResponse>('/api/planner/rebalance', 'POST', { action: 'preview', ...base() }),
    onSuccess: (r) => {
      setShown(r)
      setMessage(null)
      setFailed(null)
    },
    onError: () => setFailed('error'),
  })
  const accept = useMutation({
    mutationFn: () =>
      apiSend<AcceptResponse>('/api/planner/rebalance', 'POST', {
        action: 'accept',
        ...base(),
        fingerprint: shown?.fingerprint,
      }),
    onSuccess: (r) => {
      const parts = [t('pln.rebalance.done', { n: r.applied })]
      if (r.noRoom > 0) parts.push(t('pln.rebalance.noRoom', { n: r.noRoom }))
      setMessage(parts.join(' '))
      setShown(null)
      setFailed(null)
      void qc.invalidateQueries({ queryKey: ['planner-today-blocks'] })
      void qc.invalidateQueries({ queryKey: ['planner-workload'] })
      void qc.invalidateQueries({ queryKey: ['planner-month'] })
      void qc.invalidateQueries({ queryKey: ['planner-history'] })
    },
    onError: (e) => {
      setShown(null)
      setFailed(
        e instanceof Error && /changed after the preview/i.test(e.message) ? 'stale' : 'error',
      )
    },
  })
  const refuse = () => {
    setShown(null)
    setFailed(null)
    setMessage(t('pln.rebalance.kept'))
  }

  const busy = preview.isPending || accept.isPending
  const p = shown?.preview
  return (
    <section
      dir={dir}
      aria-label={t('pln.rebalance.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <Scale className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.rebalance.title')}
      </h2>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <TextField
          label={t('pln.rebalance.lastDay')}
          type="date"
          min={today}
          value={lastDay}
          onChange={(e) => setLastDay(e.target.value)}
        />
        <SelectField
          label={t('pln.rebalance.ceiling')}
          value={ceiling}
          onChange={(e) => setCeiling(e.target.value)}
        >
          {[1, 2, 3, 4, 5, 6, 8].map((n) => (
            <option key={n} value={String(n)}>
              {n}
            </option>
          ))}
        </SelectField>
        <Button
          variant="secondary"
          disabled={busy || !today || !/^\d{4}-\d{2}-\d{2}$/.test(lastDay)}
          onClick={() => preview.mutate()}
        >
          {t('pln.rebalance.preview')}
        </Button>
      </div>
      {busy && (
        <p role="status" className="text-sm text-tertiary">
          {t('pln.rebalance.loading')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-secondary">
          {failed === 'stale' ? t('pln.rebalance.stale') : t('pln.rebalance.error')}
        </p>
      )}
      {p && (
        <div className="mb-2">
          <p className="mb-2 text-sm text-secondary">
            {p.unchanged
              ? t('pln.rebalance.balanced')
              : t('pln.rebalance.moves', { n: p.moves.length, limit: p.dayLimit })}
          </p>
          {!p.unchanged && (
            <ul className="mb-2 grid grid-cols-1 gap-1 text-xs text-secondary sm:grid-cols-2">
              {p.diff.map((d) => (
                <li key={d.date}>
                  {t('pln.rebalance.day', { date: fmt(d.date), before: d.before, after: d.after })}
                </li>
              ))}
            </ul>
          )}
          {p.shortfallItems > 0 && (
            <p className="mb-2 text-sm text-secondary">
              {t('pln.rebalance.shortfall', { n: p.shortfallItems })}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {!p.unchanged && (
              <Button variant="primary" disabled={busy} onClick={() => accept.mutate()}>
                {t('pln.rebalance.accept')}
              </Button>
            )}
            <Button variant="ghost" disabled={busy} onClick={refuse}>
              {t('pln.rebalance.refuse')}
            </Button>
          </div>
        </div>
      )}
      {message && (
        <p role="status" className="text-sm text-secondary">
          {message}
        </p>
      )}
      <p className="mt-2 text-xs text-tertiary">{t('pln.rebalance.note')}</p>
    </section>
  )
}
