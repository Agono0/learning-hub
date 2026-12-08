'use client'

/**
 * Retrieval Forgetting Guard: practising some cards can make similar cards
 * (same cue, different answer) harder to recall. This page shows which cards
 * look suppressed, why, and how to rescue them. Data flows through
 * @/lib/transport only; nothing here changes a card or a schedule.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { ZodType } from 'zod'
import { ShieldAlert } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { EmptyState, PageHeader, Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import type { RescueItem, RifAudit, RifReport } from '@learning-hub/core/retrieval-forgetting'
import { useAppTranslator } from '@/lib/use-app-translator'
import './retrieval-forgetting-lane-catalogs'
import { formatAppPercent } from '@/lib/format'

const API = '/api/retrieval-forgetting'

interface AuditResponse {
  audit: RifAudit
  report: RifReport
  rescue: RescueItem[]
  dismissed: number[]
  history: { id: number; atRisk: number; watch: number; meanRisk: number; createdAt: string }[]
}

/**
 * The audit body, checked at the boundary (rule 5: zod at every boundary). `apiGet<T>` is a type
 * assertion, so a 200 was stored as an AuditResponse and the first render read `report.headline`,
 * `audit.scanned` and `report.advice`: a body without `report` or `audit` threw inside the page and
 * took the whole guard down instead of showing the load failure this page already has.
 *
 * Only the fields the page dereferences unconditionally are modelled. The cluster and rescue rows
 * are not: the defect is the top-level dereference, and a row contract that drifts is a different
 * failure with a different fix.
 */
let schemaPromise: Promise<ZodType<Record<string, unknown>>> | null = null
/** Built on first use: `zod` is heavy and this page renders before a body comes back. */
function auditResponseSchema(): Promise<ZodType<Record<string, unknown>>> {
  schemaPromise ??= import('zod').then(({ z }) =>
    z.object({
      audit: z.object({
        scanned: z.number(),
        clustered: z.number(),
        meanRisk: z.number(),
        truncatedScope: z.boolean(),
        clusters: z.array(z.unknown()),
      }),
      report: z.object({
        headline: z.string(),
        advice: z.array(z.unknown()),
        caveats: z.array(z.unknown()),
      }),
      rescue: z.array(z.unknown()),
      dismissed: z.array(z.unknown()),
      history: z.array(z.unknown()),
    }),
  )
  return schemaPromise
}

const BAND_STYLE: Record<string, string> = {
  high: 'bg-rose-100 text-danger-text',
  watch: 'bg-amber-100 text-status-warning-text',
  low: 'bg-neutral-100 text-neutral-700',
}

export default function RetrievalForgettingPage() {
  const [data, setData] = useState<AuditResponse | null>(null)
  const [windowDays, setWindowDays] = useState(21)
  const [decks, setDecks] = useState<{ id: number; name: string }[]>([])
  // RFG-101 rule 4: a failed deck list is shown, not swallowed, and can be retried.
  const [decksFailed, setDecksFailed] = useState(false)
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [deckId, setDeckId] = useState<number | ''>('')
  const [probe, setProbe] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  // A flag, not a sentence: the copy is the catalog's, so the line speaks the reader's language.
  const [error, setError] = useState(false)
  // What the last rescue moved, or null before one has run (#2245).
  const [rescued, setRescued] = useState<{ moved: number; kept: number } | null>(null)
  // The load failure keeps the error itself, not its message: a non-JSON 5xx makes the transport
  // build that message from the response body, so rendering it printed a fragment of the server's
  // error page as body text. LoadFailure classifies the error and never echoes it.
  const [loadError, setLoadError] = useState<unknown>(null)

  // Each load takes a generation; a response that is no longer the newest is dropped, so two quick
  // filter changes cannot leave the report describing a different window than the control shows.
  const generation = useRef(0)

  const load = useCallback(async () => {
    const gen = ++generation.current
    setBusy(true)
    try {
      const next = await apiGet<AuditResponse>(API, {
        windowDays,
        deckId: deckId === '' ? undefined : deckId,
      })
      if (gen !== generation.current) return
      const schema = await auditResponseSchema()
      if (!schema.safeParse(next).success) {
        // A body the page cannot read is a failed load, not an empty audit: the reader sees the
        // retry this page already offers instead of a blank guard.
        setData(null)
        setLoadError(new Error('The audit body was not the shape this page reads.'))
        return
      }
      setData(next)
      setLoadError(null)
    } catch (e) {
      if (gen !== generation.current) return
      setLoadError(e)
    } finally {
      if (gen === generation.current) setBusy(false)
    }
  }, [windowDays, deckId])

  useEffect(() => {
    void load()
  }, [load])
  // A saved note belongs to the window and deck it was written for, so a change to either clears
  // it. Both are read here so the list says what the reset is for: the body only clears a flag.
  useEffect(() => {
    void windowDays
    void deckId
    setSaved(false)
  }, [windowDays, deckId])
  const loadDecks = useCallback(() => {
    setDecksFailed(false)
    apiGet<{ decks: { id: number; name: string }[] }>('/api/decks')
      .then((r) => setDecks(r.decks))
      .catch(() => setDecksFailed(true))
  }, [])

  useEffect(() => {
    loadDecks()
  }, [loadDecks])

  async function act(body: Record<string, unknown>) {
    setBusy(true)
    setError(false)
    try {
      const result = await apiSend<{
        moved?: { cardId: number; due: string }[]
        unchanged?: number
      }>(API, 'POST', body)
      // Every write reloads, so the saved-audits panel shows the row that was just written. A
      // dismiss or restore changes the report, so the "saved" note stops describing it.
      if (body['action'] === 'save') setSaved(true)
      else setSaved(false)
      // A rescue answers with the spread it wrote, so the panel says what moved instead of asking
      // the reader to trust it (#2245).
      if (body['action'] === 'rescue')
        setRescued({ moved: result.moved?.length ?? 0, kept: result.unchanged ?? 0 })
      else setRescued(null)
      await load()
    } catch (e) {
      // Fixed copy, never e.message: the transport builds that from the response body, which can
      // be a fragment of the server's HTML error page.
      setError(true)
      return
    } finally {
      setBusy(false)
    }
  }

  const btn = 'rounded border px-2 py-1 text-xs disabled:opacity-50'
  // Literal t() calls, not a key built from the band name: the surface scan has to see them.
  const bandLabels: Record<string, string> = {
    high: t('rfg.band.high'),
    watch: t('rfg.band.watch'),
    low: t('rfg.band.low'),
  }
  const cardText = new Map<number, { cue: string; target: string }>()
  for (const cl of data?.audit.clusters ?? [])
    for (const m of cl.members) cardText.set(m.cardId, { cue: m.cue, target: m.target })

  return (
    <div className="space-y-4">
      <PageHeader title={t('rfg.title')} subtitle={t('rfg.subtitle')} />
      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="block text-xs text-neutral-500">{t('rfg.deck.label')}</span>
            <select
              className="rounded border p-1 text-sm"
              value={deckId}
              onChange={(e) => setDeckId(e.target.value === '' ? '' : Number(e.target.value))}
            >
              <option value="">{t('rfg.deck.all')}</option>
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          {decksFailed ? (
            <p role="alert" className="flex items-center gap-2 text-xs text-danger-text">
              {t('rfg.decks.error')}
              <button type="button" className={btn} onClick={loadDecks}>
                {t('rfg.decks.retry')}
              </button>
            </p>
          ) : null}
          <label className="text-sm">
            <span className="block text-xs text-neutral-500">{t('rfg.window.label')}</span>
            <select
              className="rounded border p-1 text-sm"
              value={windowDays}
              onChange={(e) => setWindowDays(Number(e.target.value))}
            >
              {[7, 14, 21, 45, 90].map((d) => (
                <option key={d} value={d}>
                  {t('rfg.window.days', { count: d })}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={btn}
            disabled={busy || !data || saved}
            onClick={() =>
              void act({ action: 'save', windowDays, ...(deckId === '' ? {} : { deckId }) })
            }
          >
            {t('rfg.save')}
          </button>
          {saved ? <span className="text-xs text-neutral-500">{t('rfg.saved')}</span> : null}
        </div>
      </Panel>

      {loadError ? (
        <LoadFailure
          error={loadError}
          what="failure.what.forgettingAudit"
          onRetry={() => void load()}
        />
      ) : null}
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {t('rfg.actionError')}
        </p>
      ) : null}

      {data ? (
        <div aria-live="polite" className="space-y-4">
          <Panel>
            <p className="text-sm font-medium">{data.report.headline}</p>
            <p className="text-xs text-neutral-500">
              {t('rfg.summary', {
                scanned: data.audit.scanned,
                clustered: data.audit.clustered,
                risk: formatAppPercent(data.audit.meanRisk),
              })}
            </p>
            {data.audit.truncatedScope ? (
              <p role="status" className="mt-2 text-sm text-status-warning-text">
                {t('rfg.truncated', { count: data.audit.scanned })}
              </p>
            ) : null}
            <ul className="mt-2 list-disc ps-5 text-sm">
              {data.report.advice.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <ul className="mt-2 list-disc ps-5 text-xs text-neutral-500">
              {data.report.caveats.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{t('rfg.rescue.title')}</h2>
              {data.rescue.length > 0 ? (
                <button
                  type="button"
                  className={btn}
                  disabled={busy}
                  onClick={() =>
                    void act({ action: 'rescue', cardIds: data.rescue.map((r) => r.cardId) })
                  }
                >
                  {t('rfg.rescue.schedule')}
                </button>
              ) : null}
            </div>
            {rescued ? (
              <p className="mt-2 text-xs text-neutral-500">
                {t('rfg.rescue.moved', { count: rescued.moved, kept: rescued.kept })}
              </p>
            ) : null}
            {data.rescue.length === 0 ? (
              <EmptyState icon={<ShieldAlert aria-hidden />} title={t('rfg.rescue.empty.title')}>
                {t('rfg.rescue.empty.body')}
              </EmptyState>
            ) : (
              <ul className="mt-2 space-y-2">
                {data.rescue.map((r) => (
                  <li key={r.cardId} className="rounded border p-2 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`me-2 rounded px-1.5 py-0.5 text-xs ${BAND_STYLE[r.band] ?? ''}`}
                        >
                          {bandLabels[r.band] ?? r.band} {formatAppPercent(r.risk)}
                        </span>
                        {cardText.get(r.cardId)?.cue ?? t('rfg.card', { id: r.cardId })}
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className={btn}
                          onClick={() => setProbe(probe === r.cardId ? null : r.cardId)}
                        >
                          {probe === r.cardId ? t('rfg.probe.hide') : t('rfg.probe.show')}
                        </button>
                        <button
                          type="button"
                          className={btn}
                          disabled={busy}
                          onClick={() => void act({ action: 'dismiss', cardId: r.cardId })}
                        >
                          {t('rfg.dismiss')}
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">{r.reason}</p>
                    {probe === r.cardId ? <p className="mt-1 text-sm">{r.reverseProbe}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel>
            <h2 className="text-sm font-semibold">{t('rfg.clusters.title')}</h2>
            {data.audit.clusters.length === 0 ? (
              <p className="mt-1 text-sm text-neutral-500">{t('rfg.clusters.empty')}</p>
            ) : (
              <ul className="mt-2 space-y-3">
                {data.audit.clusters.map((cl) => (
                  <li key={cl.id}>
                    <p className="text-sm font-medium">
                      {cl.sharedCue.join(' ') || t('rfg.clusters.sharedCue')}{' '}
                      <span className="text-xs font-normal text-neutral-500">
                        {t('rfg.clusters.balance', { percent: formatAppPercent(cl.balance) })}
                      </span>
                    </p>
                    <ul className="mt-1 space-y-1">
                      {cl.members.map((m) => (
                        <li key={m.cardId} className="flex items-center gap-2 text-xs">
                          <span className={`rounded px-1.5 py-0.5 ${BAND_STYLE[m.band] ?? ''}`}>
                            {formatAppPercent(m.risk)}
                          </span>
                          <span className="flex-1">{m.cue}</span>
                          <span className="text-neutral-500">
                            {t('rfg.member.recent', { count: m.successes })}
                          </span>
                          {m.dismissed ? (
                            <button
                              type="button"
                              className={btn}
                              disabled={busy}
                              onClick={() => void act({ action: 'restore', cardId: m.cardId })}
                            >
                              {t('rfg.restore')}
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {data.history.length > 0 ? (
            <Panel>
              <h2 className="text-sm font-semibold">{t('rfg.history.title')}</h2>
              <ul className="mt-1 text-xs text-neutral-600">
                {data.history.map((h) => (
                  <li key={h.id}>
                    {t('rfg.history.row', {
                      date: h.createdAt.slice(0, 10),
                      atRisk: h.atRisk,
                      watch: h.watch,
                      mean: formatAppPercent(h.meanRisk),
                    })}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-neutral-500">{busy ? t('rfg.loading') : ''}</p>
      )}
    </div>
  )
}
