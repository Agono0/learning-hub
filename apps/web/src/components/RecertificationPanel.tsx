'use client'

/**
 * Bulk re-certification (spec LMS-137), course staff only. A preview sheet counts what a run would
 * re-issue, what it would fail on and what is already current, and changes nothing. A run goes
 * through certificates in batches of at most 500, shows how far it got, and can be stopped between
 * batches. Running it again is safe. The panel stays out of the page for anyone who is not staff.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import {
  RECERT_BATCH,
  percentDone,
  type RecertCounts,
  type RecertPreview,
} from '@learning-hub/core/courses'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

export interface RunRow {
  id: number
  state: 'running' | 'stopped' | 'done'
  counts: RecertCounts
}
interface Loaded {
  preview: RecertPreview
  run: RunRow | null
}

export function PreviewSheet({ p, t }: { p: RecertPreview; t: Translator }) {
  const failures = Object.entries(p.failures)
  return (
    <div className="space-y-2" data-testid="recert-preview">
      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
        {(
          [
            ['reissue', p.wouldReissue],
            ['fail', p.wouldFail],
            ['current', p.alreadyCurrent],
          ] as const
        ).map(([k, n]) => (
          <div key={k} className="rounded-2xl border border-white/10 p-3">
            <dt className="text-xs text-faint">{t.t(`l9.recert.count.${k}`)}</dt>
            <dd className="text-lg font-semibold" data-testid={`recert-${k}`}>
              {n}
            </dd>
          </div>
        ))}
      </dl>
      {p.skipped > 0 ? (
        <p className="text-xs text-faint">{t.t('l9.recert.skipped', { n: p.skipped })}</p>
      ) : null}
      {failures.length > 0 ? (
        <ul className="list-disc space-y-1 ps-5 text-xs text-faint">
          {failures.map(([code, n]) => (
            <li key={code}>
              {t.t(`l9.recert.why.${code}`)}: {n}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-faint">
        {t.t('l9.recert.batches', { total: p.total, batches: p.batches })}
      </p>
    </div>
  )
}

export function RunStatus({ run, t }: { run: RunRow; t: Translator }) {
  const c = run.counts
  return (
    <div className="space-y-1 text-sm" role="status" data-testid="recert-run">
      <p>
        {t.t(`l9.recert.state.${run.state}`)} {percentDone(c)}%
      </p>
      <progress
        className="w-full"
        max={100}
        value={percentDone(c)}
        aria-label={t.t('l9.recert.progress')}
      />
      <p className="text-xs text-faint">
        {t.t('l9.recert.tally', {
          reissued: c.reissued,
          current: c.current,
          failed: c.failed,
          processed: c.processed,
          total: c.total,
        })}
      </p>
    </div>
  )
}

export function RecertificationPanel({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  const [data, setData] = useState<Loaded | null>(null)
  const [load, setLoad] = useState<'loading' | 'hidden' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<Loaded & { ok: boolean }>('/api/curriculum/recertification')
      setData({ preview: res.preview, run: res.run })
      setLoad('ok')
    } catch {
      // Not staff, or not available: the panel is not for this person.
      setLoad('hidden')
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])

  const act = async (body: Record<string, unknown>) => {
    setBusy(true)
    setFailed(false)
    try {
      await apiSend('/api/curriculum/recertification', 'POST', body)
    } catch {
      setFailed(true)
    } finally {
      await refresh()
      setBusy(false)
    }
  }

  if (load === 'hidden') return null
  const run = data?.run ?? null
  const running = run?.state === 'running'
  return (
    <Panel className="space-y-3 rounded-3xl" dir={t.dir} data-testid="recertification">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.recert.title')}</h2>
        <p className="text-xs text-faint">
          {/* The number, not its formatted string: the ar message carries a plural on {count},
              and a pre-formatted value is a string the plural engine refuses. The engine formats
              the digits itself, in the page's numerals. */}
          {t.t('l9.recert.intro', { count: RECERT_BATCH })}
        </p>
      </div>
      {load === 'loading' || !data ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.recert.loading')}
        </p>
      ) : (
        <>
          <PreviewSheet p={data.preview} t={t} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={busy || (!running && data.preview.wouldReissue === 0)}
              onClick={() =>
                void act(running && run ? { action: 'run', runId: run.id } : { action: 'run' })
              }
            >
              {running ? t.t('l9.recert.next') : t.t('l9.recert.start')}
            </Button>
            {running && run ? (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void act({ action: 'stop', runId: run.id })}
              >
                {t.t('l9.recert.stop')}
              </Button>
            ) : null}
          </div>
          {failed ? (
            <p role="alert" className="text-sm text-faint">
              {t.t('l9.recert.failed')}
            </p>
          ) : null}
          {run ? <RunStatus run={run} t={t} /> : null}
        </>
      )}
    </Panel>
  )
}
