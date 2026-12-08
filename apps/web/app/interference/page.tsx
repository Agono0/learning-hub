'use client'

/**
 * Interference & Lookalikes: finds cards that are easy to confuse, shows
 * whether failures follow the lookalike, and offers a short discrimination
 * drill. Observational: the page says so. Data flows through @/lib/transport.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { drillLogBody } from '@/lib/interference-drill'
import { EmptyState, PageHeader, Panel } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import type { Drill, InfAudit, InfReport, PairReport } from '@learning-hub/core/interference'
import {
  evidenceLine,
  pairKindLabel,
  serverText,
  similarityLabel,
} from '@/lib/interference-pair-copy'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../shell-lane-catalogs'

const API = '/api/interference'

interface Response {
  audit: InfAudit
  report: InfReport
  drills: Array<{
    a: number
    b: number
    days: number
    correct: number
    total: number
    accuracy: number
  }>
}

const BAND_CLASS: Record<PairReport['band'], string> = {
  high: 'text-danger-text',
  watch: 'text-status-warning-text',
  low: 'text-neutral-500',
}

export default function InterferencePage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [data, setData] = useState<Response | null>(null)
  const [drill, setDrill] = useState<Drill | null>(null)
  const [step, setStep] = useState(0)
  const [right, setRight] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The load failure keeps the error itself, not its message: a non-JSON 5xx makes the transport
  // build that message from the response body, so rendering it printed a fragment of the server's
  // error page as body text. LoadFailure classifies the error and never echoes it.
  const [loadError, setLoadError] = useState<unknown>(null)

  const load = useCallback(async () => {
    try {
      setData(await apiGet<Response>(API, { windowDays: 90 }))
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  async function act(body: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    try {
      const res = await apiSend<unknown>(API, 'POST', body)
      return res
    } catch (e) {
      // Fixed copy, never e.message: the transport builds that from the response body, which can
      // be a fragment of the server's HTML error page.
      setError(t('interference.saveFailed'))
      return null
    } finally {
      setBusy(false)
    }
  }

  async function startDrill(p: PairReport) {
    const res = await act({ action: 'drill', a: p.a, b: p.b })
    if (res) {
      setDrill((res as { drill: Drill }).drill)
      setStep(0)
      setRight(0)
      setRevealed(false)
    }
  }
  async function answer(correct: boolean) {
    if (!drill) return
    const r = right + (correct ? 1 : 0)
    if (step + 1 >= (drill.items?.length ?? 0)) {
      await act(drillLogBody(drill, r))
      setDrill(null)
      await load()
      return
    }
    setRight(r)
    setStep(step + 1)
    setRevealed(false)
  }
  async function decide(p: PairReport, action: 'confirm' | 'dismiss' | 'clear') {
    await act({ action, a: p.a, b: p.b })
    await load()
  }

  const btn = 'rounded border px-2 py-1 text-xs disabled:opacity-50'

  return (
    <div className="space-y-4" dir={dir}>
      <PageHeader title={t('interference.title')} subtitle={t('interference.subtitle')} />
      {loadError ? (
        <LoadFailure
          error={loadError}
          what={t('interference.loadWhat')}
          onRetry={() => void load()}
        />
      ) : null}
      {error ? (
        <p dir="auto" role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}

      {drill ? (
        <Panel>
          <h2 className="text-sm font-semibold">
            {t('interference.drill.heading', { step: step + 1, total: drill.items?.length ?? 0 })}
          </h2>
          <p className="mt-2 text-sm">{drill.items?.[step]?.prompt}</p>
          {revealed ? (
            <>
              <p className="mt-2 text-sm font-medium">{drill.items?.[step]?.expected}</p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  className={btn}
                  disabled={busy}
                  onClick={() => void answer(true)}
                >
                  {t('interference.drill.hadIt')}
                </button>
                <button
                  type="button"
                  className={btn}
                  disabled={busy}
                  onClick={() => void answer(false)}
                >
                  {t('interference.drill.mixedUp')}
                </button>
              </div>
            </>
          ) : (
            <button type="button" className={`${btn} mt-2`} onClick={() => setRevealed(true)}>
              {t('interference.drill.show')}
            </button>
          )}
          <p className="mt-3 text-xs text-neutral-500">{drill.contrast}</p>
        </Panel>
      ) : null}

      {data ? (
        <div aria-live="polite" className="space-y-4">
          <Panel>
            <p className="text-sm font-medium">{serverText(data.report?.headline ?? '', t)}</p>
            <p className="text-xs text-neutral-500">
              {t('interference.summary.scanned', { n: data.audit?.scanned ?? 0 })}{' '}
              {t('interference.summary.dismissed', { n: data.audit?.dismissed ?? 0 })}{' '}
              {t('interference.summary.confirmed', { n: data.audit?.confirmed ?? 0 })}
            </p>
            <ul className="mt-2 list-disc ps-5 text-sm">
              {(data.report?.advice ?? []).map((a) => (
                <li key={a}>{serverText(a, t)}</li>
              ))}
            </ul>
            <ul className="mt-2 list-disc ps-5 text-xs text-neutral-500">
              {(data.report?.caveats ?? []).map((c) => (
                <li key={c}>{serverText(c, t)}</li>
              ))}
            </ul>
          </Panel>

          {(data.audit?.pairs?.length ?? 0) === 0 ? (
            <EmptyState icon={<Copy aria-hidden />} title={t('interference.empty.title')}>
              {t('interference.empty.body')}
            </EmptyState>
          ) : (
            <ul className="space-y-3">
              {(data.audit?.pairs ?? []).map((p) => (
                <li key={`${p.a}:${p.b}`}>
                  <Panel>
                    <p className="text-sm font-medium">
                      {t('interference.pair.heading', {
                        a: p.a,
                        b: p.b,
                        kind: pairKindLabel(p.kind, t),
                      })}{' '}
                      <span className={BAND_CLASS[p.band]}>
                        {t('interference.pair.band', {
                          band: t(`interference.band.${p.band}`),
                          severity: similarityLabel(p.severity, t),
                        })}
                      </span>
                      {p.status ? (
                        <span className="ms-1 text-xs text-neutral-500">
                          [{t(`interference.status.${p.status}`)}]
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {t('interference.pair.similarity', {
                        cue: similarityLabel(p.cueSimilarity, t),
                        target: similarityLabel(p.targetSimilarity, t),
                        evidence: evidenceLine(p.evidence, t),
                      })}
                    </p>
                    <p className="mt-1 text-sm">{serverText(p.advice?.headline ?? '', t)}</p>
                    <ul className="list-disc ps-5 text-xs">
                      {(p.advice?.steps ?? []).map((s) => (
                        <li key={s}>{serverText(s, t)}</li>
                      ))}
                    </ul>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {p.kind !== 'near-duplicate' ? (
                        <button
                          type="button"
                          className={btn}
                          disabled={busy}
                          onClick={() => void startDrill(p)}
                        >
                          {t('interference.pair.drill')}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={btn}
                        disabled={busy}
                        onClick={() => void decide(p, 'confirm')}
                      >
                        {t('interference.pair.confirm')}
                      </button>
                      <button
                        type="button"
                        className={btn}
                        disabled={busy}
                        onClick={() => void decide(p, 'dismiss')}
                      >
                        {t('interference.pair.dismiss')}
                      </button>
                      {p.status ? (
                        <button
                          type="button"
                          className={btn}
                          disabled={busy}
                          onClick={() => void decide(p, 'clear')}
                        >
                          {t('interference.pair.clear')}
                        </button>
                      ) : null}
                    </div>
                  </Panel>
                </li>
              ))}
            </ul>
          )}

          {(data.drills?.length ?? 0) > 0 ? (
            <Panel>
              <h2 className="text-sm font-semibold">
                {t('interference.drills.heading', { days: 30 })}
              </h2>
              <ul className="mt-1 text-xs text-neutral-600">
                {(data.drills ?? []).map((d) => (
                  <li key={`${d.a}:${d.b}`}>
                    {t('interference.drills.row', {
                      a: d.a,
                      b: d.b,
                      correct: d.correct,
                      total: d.total ?? 0,
                      accuracy: similarityLabel(d.accuracy, t),
                      days: d.days,
                    })}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-neutral-500">{t('interference.loading')}</p>
      )}
    </div>
  )
}
