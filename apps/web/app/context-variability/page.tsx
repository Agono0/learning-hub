'use client'

/**
 * Context Variability: log where you study, see whether recall holds when the
 * place or time of day changes, and prepare for the place you must perform in.
 * Observational: the page says so. Data flows through @/lib/transport only.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { EmptyState, PageHeader, Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { formatAppPercent } from '@/lib/format'
import type {
  CtxAudit,
  CtxGoal,
  CtxReport,
  CtxSession,
  GroupRate,
} from '@learning-hub/core/context-variability'

const API = '/api/context-variability'

interface Response {
  audit: CtxAudit
  report: CtxReport
  open: CtxSession | null
  sessions: CtxSession[]
  goals: CtxGoal[]
}

type T = ReturnType<typeof useAppTranslator>['t']

const pct = (n: number | null, na: string) => (n === null ? na : formatAppPercent(n))

function RateTable({ t, title, rows }: { t: T; title: string; rows: GroupRate[] }) {
  const na = t('contextVariability.na')
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase text-neutral-500">{title}</h3>
      <table className="mt-1 w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="pe-2">{r.key}</td>
              <td className="pe-2 text-neutral-500">
                {t('contextVariability.rate.reviews', { n: r.n })}
              </td>
              <td>
                {r.rate === null
                  ? t('contextVariability.rate.tooFew')
                  : t('contextVariability.rate.range', {
                      rate: pct(r.rate, na),
                      low: pct(r.low, na),
                      high: pct(r.high, na),
                    })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ContextVariabilityPage() {
  const { t } = useAppTranslator()
  const na = t('contextVariability.na')
  const shown = (n: number | null) => pct(n, na)
  const [data, setData] = useState<Response | null>(null)
  const [place, setPlace] = useState('')
  const [goal, setGoal] = useState({ label: '', place: '', startHour: 9, endHour: 12 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The load failure keeps the error itself, not its message: a non-JSON 5xx makes the transport
  // build that message from the response body, so rendering it printed a fragment of the server's
  // error page as body text. LoadFailure classifies the error and never echoes it.
  const [loadError, setLoadError] = useState<unknown>(null)
  const tz = typeof window === 'undefined' ? 0 : -new Date().getTimezoneOffset()

  const load = useCallback(async () => {
    try {
      setData(await apiGet<Response>(API, { windowDays: 60, tz }))
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    }
  }, [tz])
  useEffect(() => {
    void load()
  }, [load])

  async function act(body: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    try {
      await apiSend(API, 'POST', body)
      await load()
    } catch (e) {
      setError(t('contextVariability.actionFailed'))
    } finally {
      setBusy(false)
    }
  }

  const btn = 'rounded border px-2 py-1 text-xs disabled:opacity-50'
  const input = 'rounded border p-1 text-sm'

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('contextVariability.title')}
        subtitle={t('contextVariability.subtitle')}
      />
      {loadError ? (
        <LoadFailure
          error={loadError}
          what="failure.what.contextAudit"
          onRetry={() => void load()}
        />
      ) : null}
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}

      <Panel>
        <h2 className="text-sm font-semibold">{t('contextVariability.studying.heading')}</h2>
        {data?.open ? (
          <p className="mt-1 text-sm">
            {t('contextVariability.studying.at')} <strong>{data.open.place}</strong>{' '}
            {t('contextVariability.studying.since', {
              time: (data.open.startedAt ?? '').slice(11, 16),
            })}{' '}
            <button
              type="button"
              className={btn}
              disabled={busy}
              onClick={() => void act({ action: 'end' })}
            >
              {t('contextVariability.endSession')}
            </button>
          </p>
        ) : null}
        <form
          className="mt-2 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (place.trim().length >= 2)
              void act({ action: 'start', place }).then(() => setPlace(''))
          }}
        >
          <label className="text-sm">
            <span className="block text-xs text-neutral-500">{t('contextVariability.place')}</span>
            <input
              className={input}
              value={place}
              maxLength={60}
              placeholder={t('contextVariability.place.placeholder')}
              onChange={(e) => setPlace(e.target.value)}
            />
          </label>
          <button type="submit" className={btn} disabled={busy || place.trim().length < 2}>
            {t('contextVariability.startSession')}
          </button>
        </form>
      </Panel>

      {data ? (
        <div aria-live="polite" className="space-y-4">
          <Panel>
            <p className="text-sm font-medium">{data.report?.headline}</p>
            <p className="text-xs text-neutral-500">
              {t('contextVariability.audit.summary', {
                reviews: data.audit?.reviews ?? 0,
                days: data.audit?.windowDays ?? 0,
                inside: Math.round((data.audit?.attributedShare ?? 0) * 100),
                spread: Math.round((data.audit?.diversity ?? 0) * 100),
              })}
            </p>
            <ul className="mt-2 list-disc ps-5 text-sm">
              {(data.report?.advice ?? []).map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <ul className="mt-2 list-disc ps-5 text-xs text-neutral-500">
              {(data.report?.caveats ?? []).map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold">{t('contextVariability.transfer.heading')}</h2>
            {data.audit?.transfer?.verdict === 'insufficient' ? (
              <p className="mt-1 text-sm text-neutral-500">
                {t('contextVariability.transfer.insufficient')}
              </p>
            ) : (
              <p className="mt-1 text-sm">
                {t('contextVariability.transfer.result', {
                  home: shown(data.audit?.transfer?.homeRate ?? null),
                  away: shown(data.audit?.transfer?.awayRate ?? null),
                  gap: shown(data.audit?.transfer?.gap ?? null),
                  low: shown(data.audit?.transfer?.gapLow ?? null),
                  high: shown(data.audit?.transfer?.gapHigh ?? null),
                  cards: data.audit?.transfer?.cardsCompared ?? 0,
                })}{' '}
                {data.audit?.transfer?.verdict === 'inconclusive'
                  ? t('contextVariability.transfer.inconclusive')
                  : null}
              </p>
            )}
            <p className="mt-1 text-xs text-neutral-500">{t('contextVariability.transfer.note')}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <RateTable
                t={t}
                title={t('contextVariability.byPlace')}
                rows={data.audit?.byPlace ?? []}
              />
              <RateTable
                t={t}
                title={t('contextVariability.byTime')}
                rows={data.audit?.byBucket ?? []}
              />
              <RateTable
                t={t}
                title={t('contextVariability.byDayType')}
                rows={data.audit?.byDayType ?? []}
              />
              <RateTable
                t={t}
                title={t('contextVariability.byNoise')}
                rows={data.audit?.byNoise ?? []}
              />
            </div>
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold">{t('contextVariability.bound.heading')}</h2>
            {(data.audit?.boundCards?.length ?? 0) === 0 ? (
              <EmptyState
                icon={<MapPin aria-hidden />}
                title={t('contextVariability.bound.emptyTitle')}
              >
                {t('contextVariability.bound.emptyBody')}
              </EmptyState>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {(data.audit?.boundCards ?? []).map((c) => (
                  <li key={c.cardId}>
                    {t('contextVariability.bound.line', {
                      id: c.cardId,
                      share: Math.round(c.topShare * 100),
                      reviews: c.reviews,
                      home: c.home.replace('|', ' / '),
                      why: c.suggestion.why,
                    })}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold">{t('contextVariability.goals.heading')}</h2>
            {data.goals.length === 0 ? (
              <p className="mt-1 text-sm text-neutral-500">{t('contextVariability.goals.empty')}</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {(data.audit?.goals ?? []).map((g) => (
                  <li key={g.goalId} className="text-sm">
                    <p className="font-medium">
                      {t('contextVariability.goals.line', {
                        label: g.label,
                        place: g.place,
                        window: g.window,
                        status: g.status,
                        match: Math.round(g.matchShare * 100),
                      })}
                      <button
                        type="button"
                        className={`${btn} ms-2`}
                        disabled={busy}
                        onClick={() => void act({ action: 'goal-archive', id: g.goalId })}
                      >
                        {t('contextVariability.goals.archive')}
                      </button>
                    </p>
                    {g.reviewsToFamiliar > 0 ? (
                      <p className="text-xs text-neutral-500">
                        {t('contextVariability.goals.more', { n: g.reviewsToFamiliar })}
                      </p>
                    ) : null}
                    <ol className="list-decimal ps-5 text-xs">
                      {g.reinstatement.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ol>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="mt-3 flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void act({ action: 'goal-add', ...goal })
              }}
            >
              <label className="text-sm">
                <span className="block text-xs text-neutral-500">
                  {t('contextVariability.goals.label')}
                </span>
                <input
                  className={input}
                  value={goal.label}
                  maxLength={60}
                  onChange={(e) => setGoal({ ...goal, label: e.target.value })}
                />
              </label>
              <label className="text-sm">
                <span className="block text-xs text-neutral-500">
                  {t('contextVariability.place')}
                </span>
                <input
                  className={input}
                  value={goal.place}
                  maxLength={60}
                  onChange={(e) => setGoal({ ...goal, place: e.target.value })}
                />
              </label>
              <label className="text-sm">
                <span className="block text-xs text-neutral-500">
                  {t('contextVariability.goals.fromHour')}
                </span>
                <input
                  className={`${input} w-16`}
                  type="number"
                  min={0}
                  max={23}
                  value={goal.startHour}
                  onChange={(e) => setGoal({ ...goal, startHour: Number(e.target.value) })}
                />
              </label>
              <label className="text-sm">
                <span className="block text-xs text-neutral-500">
                  {t('contextVariability.goals.toHour')}
                </span>
                <input
                  className={`${input} w-16`}
                  type="number"
                  min={0}
                  max={24}
                  value={goal.endHour}
                  onChange={(e) => setGoal({ ...goal, endHour: Number(e.target.value) })}
                />
              </label>
              <button
                type="submit"
                className={btn}
                disabled={busy || goal.label.trim().length < 2 || goal.place.trim().length < 2}
              >
                {t('contextVariability.goals.add')}
              </button>
            </form>
          </Panel>

          {data.sessions.length > 0 ? (
            <Panel>
              <h2 className="text-sm font-semibold">{t('contextVariability.sessions.heading')}</h2>
              <ul className="mt-1 text-xs text-neutral-600">
                {data.sessions.map((s) => (
                  <li key={s.id}>
                    {t('contextVariability.sessions.line', {
                      time: s.startedAt.slice(0, 16).replace('T', ' '),
                      place: s.place,
                    })}
                    {s.endedAt ? '' : t('contextVariability.sessions.open')}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-neutral-500">{t('contextVariability.loading')}</p>
      )}
    </div>
  )
}
