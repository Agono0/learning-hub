'use client'

import { useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, Panel, SelectField, TextField } from '@/ui'
import { ApplyPanel } from './ApplyPanel'
import { AssumptionsBlock } from './AssumptionsBlock'
import { RetentionCurve } from './RetentionCurve'
import { formatMinutes, pct, type PlannerResponse } from './types'
import { retentionPlannerTranslator } from './strings'
import { reportWriteFailure } from '@/lib/write-failure'

const HORIZONS = [30, 60, 90, 180]

export function RetentionPlannerStudio() {
  // Every word on this page is the reader's own (#3147): the page had no translator at all, so an
  // Arabic reader got English beside an Arabic shell.
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useMemo(() => retentionPlannerTranslator(locale, numerals), [locale, numerals])
  const [budget, setBudget] = useState('30')
  const [horizon, setHorizon] = useState('90')
  const budgetNum = Number(budget)
  const budgetOk = Number.isFinite(budgetNum) && budgetNum >= 1 && budgetNum <= 600
  const run = useMutation<PlannerResponse, Error, void>({
    onError: (err) => reportWriteFailure(err, 'failure.what.retentionPlan'),
    mutationFn: () =>
      apiSend<PlannerResponse>('/api/retention-planner', 'POST', {
        budgetMinutes: budgetNum,
        horizonDays: Number(horizon),
      }),
  })
  const data = run.data
  const r = data?.result
  const candidate = useMemo(() => r?.recommendation?.retention ?? null, [r])

  return (
    <div className="space-y-6">
      <Panel className="space-y-4">
        <h2 className="text-base font-semibold">{t('rp.title')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label={t('rp.budget')}
            type="number"
            inputMode="numeric"
            min={1}
            max={600}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            error={budgetOk ? undefined : t('rp.budgetInvalid')}
          />
          <SelectField
            label={t('rp.horizon')}
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
          >
            {HORIZONS.map((h) => (
              <option key={h} value={h}>
                {t('rp.horizonDays', { h })}
              </option>
            ))}
          </SelectField>
        </div>
        <Button onClick={() => run.mutate()} disabled={!budgetOk || run.isPending}>
          {run.isPending ? t('rp.running') : t('rp.run')}
        </Button>
        <p className="text-xs text-tertiary">{t('rp.readOnly')}</p>
      </Panel>

      {r ? (
        <>
          <Panel className="space-y-4" data-testid="rp-result">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{t('rp.resultTitle')}</h2>
              <Badge tone={r.status === 'ok' ? 'success' : 'warning'}>{r.status}</Badge>
            </div>
            <p className="text-sm">{r.message}</p>
            {r.status === 'no-eligible-cards' ? (
              <EmptyState title={t('rp.emptyTitle')}>{t('rp.emptyBody')}</EmptyState>
            ) : null}
            {r.grid.length > 0 ? <RetentionCurve points={r.grid} budget={r.budgetMinutes} /> : null}
            {r.grid.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-start text-sm [&_th]:text-start">
                  <caption className="sr-only">{t('rp.tableCaption')}</caption>
                  <thead>
                    <tr className="text-tertiary">
                      <th scope="col" className="py-1 pe-3">
                        {t('rp.colRetention')}
                      </th>
                      <th scope="col" className="py-1 pe-3">
                        {t('rp.colMean')}
                      </th>
                      <th scope="col" className="py-1 pe-3">
                        {t('rp.colPeak')}
                      </th>
                      <th scope="col" className="py-1 pe-3">
                        {t('rp.colReviews')}
                      </th>
                      <th scope="col" className="py-1">
                        {t('rp.colFits')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.grid.map((p) => (
                      <tr key={p.retention}>
                        <th scope="row" className="py-1 pe-3 font-medium">
                          {pct(p.retention)}
                        </th>
                        <td className="py-1 pe-3">{formatMinutes(p.meanDailyMinutes)}</td>
                        <td className="py-1 pe-3">{formatMinutes(p.peakDailyMinutes)}</td>
                        <td className="py-1 pe-3">{p.meanDailyReviews.toFixed(1)}</td>
                        <td className="py-1">{p.fitsBudget ? t('rp.yes') : t('rp.no')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="pt-1 text-xs text-tertiary">{t('rp.tableNote')}</p>
              </div>
            ) : null}
            {r.status === 'ok' ? (
              r.recommendation ? (
                <Callout tone="accent">
                  <strong>{pct(r.recommendation.retention)}</strong>{' '}
                  {t('rp.bestRest', { budget: r.budgetMinutes, basis: r.recommendation.basis })}
                </Callout>
              ) : (
                <Callout tone="warning">
                  {t('rp.none', {
                    budget: r.budgetMinutes,
                    min: formatMinutes(Math.min(...r.grid.map((p) => p.meanDailyMinutes))),
                  })}
                </Callout>
              )
            ) : null}
            {r.status === 'incomplete' || r.status === 'rejected' ? (
              <Callout tone="warning">{t('rp.unfinished')}</Callout>
            ) : null}
          </Panel>
          <Panel>
            <AssumptionsBlock r={r} truncated={data?.cardsTruncated ?? false} />
          </Panel>
          <Panel>
            <ApplyPanel
              candidate={
                r.status === 'ok' && r.scope === 'all-decks' && !data?.cardsTruncated
                  ? candidate
                  : null
              }
              asOf={r.asOf}
              truncated={data?.cardsTruncated ?? false}
              coverage={r.coverage}
              baseline={r.currentRetention}
              fingerprint={r.fingerprint}
            />
          </Panel>
        </>
      ) : (
        <Panel>
          <p className="text-sm text-tertiary">{t('rp.intro')}</p>
        </Panel>
      )}
    </div>
  )
}
