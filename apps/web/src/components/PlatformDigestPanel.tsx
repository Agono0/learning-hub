'use client'

/**
 * The weekly digest, on `/inbox/digest` (unit C6, spec PLAT-1772).
 *
 * The capture digest above this panel answers "what did I bring in this week". This answers the other
 * half: what the weekly summary will say, who it goes to, what a failure costs, and whether last
 * week's actually went out. It reads `/api/platform/digest`, which composes the same rules the
 * headless job runs with, so the preview is the plan and not a mock of it.
 */
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, useToast } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--c6-platform-server'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface DigestStatusResponse {
  ok: boolean
  generatedAt: string
  plan: {
    window: { since: string; until: string }
    summary: { week: Record<string, number | null> }
    pushBody: string
    plan: { webhookDeliveries: number; push: boolean; silent: boolean }
    subscribers: Array<{ id: string; eventType: string; critical: boolean }>
    delivery: { targets: string[]; skipped: Array<{ id: string; reason: string }> }
    retry: { maxAttempts: number; schedule: number[]; totalWaitMs: number }
  }
  targets: { configured: number; ignored: number }
  devices: { total: number; endpoints: string[] }
  failedReads: string[]
  ledger: {
    records: number
    lastRunAt: string | null
    delivered: number
    givenUp: number
    awaitingRetry: number
    dueRetries: number
  }
}

/**
 * A body the server did not describe is not a digest. The panel reads `plan.plan`, `plan.window`,
 * the subscriber list and `ledger` on every row, so a `{}` that passes `status.data` would throw
 * mid-render; an unshaped body reads as no digest yet instead.
 */
function isDigestStatus(value: DigestStatusResponse | undefined): value is DigestStatusResponse {
  return Boolean(
    value &&
      value.plan?.plan &&
      value.plan.window &&
      value.plan.summary &&
      Array.isArray(value.plan.subscribers) &&
      value.plan.delivery &&
      Array.isArray(value.plan.delivery.skipped) &&
      value.plan.retry &&
      value.ledger,
  )
}

interface RunResponse {
  ok: boolean
  runId: string
  attempted: number
  delivered: number
  scheduled: number
  givenUp: number
}

export function PlatformDigestPanel({ locale }: { locale?: string } = {}) {
  const stored = useStoredSetting<string>('language.locale')
  const format = useAppFormatters()
  const { t } = useAppTranslator(locale ?? stored)
  const when = (iso: string | null): string =>
    iso ? format.date(new Date(iso), { dateStyle: 'short', timeStyle: 'short' }) : '—'
  const { toast } = useToast()
  const client = useQueryClient()
  const [running, setRunning] = useState<'run' | 'retry' | null>(null)

  const status = useQuery({
    queryKey: ['platform-digest'],
    queryFn: () => apiGet<DigestStatusResponse>('/api/platform/digest'),
  })

  const run = async (retryOnly: boolean) => {
    setRunning(retryOnly ? 'retry' : 'run')
    try {
      const result = await apiSend<RunResponse>('/api/platform/digest', 'POST', { retryOnly })
      toast({
        title: t('c6.digest.ran', {
          runId: result.runId,
          attempted: result.attempted,
          delivered: result.delivered,
          scheduled: result.scheduled,
          givenUp: result.givenUp,
        }),
      })
      await client.invalidateQueries({ queryKey: ['platform-digest'] })
      await client.invalidateQueries({ queryKey: ['platform-deliveries'] })
    } finally {
      setRunning(null)
    }
  }

  const data = isDigestStatus(status.data) ? status.data : undefined
  const week = data?.plan.summary.week ?? {}
  const number = (value: number | null | undefined) =>
    typeof value === 'number' ? format.number(value, { maximumFractionDigits: 2 }) : '—'
  // `retention_pct` arrives from the view as 0..100 with one decimal, so the cell prints the unit
  // rather than leaving a bare 0.83 that reads as a ratio.
  const percent = (value: number | null | undefined) =>
    typeof value === 'number' ? `${format.number(value, { maximumFractionDigits: 1 })}%` : '—'

  return (
    <section className={`${GLASS} p-4`} aria-labelledby="platform-digest-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="platform-digest-title" className="text-sm font-semibold">
            {t('c6.digest.title')}
          </h2>
          <p className="text-xs opacity-70">{t('c6.digest.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button disabled={running !== null} onClick={() => void run(false)}>
            {t('c6.digest.run')}
          </Button>
          {data && data.ledger.dueRetries > 0 ? (
            <Button variant="secondary" disabled={running !== null} onClick={() => void run(true)}>
              {t('c6.digest.retryDue', { count: data.ledger.dueRetries })}
            </Button>
          ) : null}
        </div>
      </div>

      {status.isError ? <Callout tone="danger">{t('diagnostics.hub.unmeasured')}</Callout> : null}

      {data ? (
        <div className="mt-3 space-y-3 text-xs">
          <p className="opacity-80">
            {data.plan.plan.silent
              ? t('c6.digest.plan.silent')
              : t('c6.digest.plan.routes', {
                  webhooks: data.plan.plan.webhookDeliveries,
                  push: t(data.plan.plan.push ? 's40.diag.on' : 's40.diag.off'),
                })}
          </p>
          <p className="opacity-70">
            {t('c6.digest.window', {
              since: when(data.plan.window.since),
              until: when(data.plan.window.until),
            })}
          </p>

          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              ['c6.digest.week.reviews', number(week['reviews'])],
              ['c6.digest.week.xp', number(week['xp'])],
              ['c6.digest.week.focus', number(week['focusMinutes'])],
              ['c6.digest.week.trees', number(week['trees'])],
              ['c6.digest.week.retention', percent(week['trueRetention'])],
            ].map(([key, value]) => (
              <div key={key} className="rounded-xl bg-black/5 p-2 dark:bg-white/5">
                <dt className="opacity-60">{t(key as string)}</dt>
                <dd className="text-sm font-semibold">
                  <bdi dir="auto">{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="opacity-60">{t('c6.digest.pushPreview')}</p>
            <p className="rounded-xl bg-black/5 p-2 dark:bg-white/5">
              <bdi dir="auto">{data.plan.pushBody}</bdi>
            </p>
          </div>

          <div>
            <p className="opacity-60">{t('c6.digest.subscribers')}</p>
            {data.plan.subscribers.length === 0 ? (
              <p className="opacity-70">{t('c6.digest.subscribers.none')}</p>
            ) : (
              <table className="w-full max-w-md text-start">
                <thead className="opacity-60">
                  <tr>
                    <th className="whitespace-nowrap px-1 py-1 text-start">
                      {t('c6.digest.subscribers.target')}
                    </th>
                    <th className="px-1 text-start">{t('c6.digest.subscribers.delivery')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.plan.subscribers.map((subscriber) => {
                    const reaches = data.plan.delivery.targets.includes(subscriber.id)
                    const skipped = data.plan.delivery.skipped.find((s) => s.id === subscriber.id)
                    return (
                      <tr
                        key={subscriber.id}
                        className="border-t border-black/5 dark:border-white/10"
                      >
                        <td className="whitespace-nowrap px-1 py-1">
                          <code>
                            <bdi dir="auto">{subscriber.id}</bdi>
                          </code>
                        </td>
                        <td className="break-words px-1 opacity-70">
                          {reaches
                            ? t('c6.digest.subscriber.targets')
                            : t('c6.digest.subscriber.skipped', {
                                reason: skipped?.reason ?? '—',
                              })}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <p className="opacity-70">
            {t('c6.digest.retry', {
              attempts: data.plan.retry.maxAttempts,
              schedule: data.plan.retry.schedule.join(', '),
            })}
          </p>
          <p className="opacity-70">
            {t('c6.digest.ledger', {
              records: data.ledger.records,
              delivered: data.ledger.delivered,
              givenUp: data.ledger.givenUp,
              awaitingRetry: data.ledger.awaitingRetry,
            })}
          </p>
          <p className="opacity-70">
            {data.ledger.lastRunAt
              ? t('c6.digest.ledger.lastRun', { at: when(data.ledger.lastRunAt) })
              : t('c6.digest.ledger.never')}
          </p>
          <p className="opacity-70">{t('c6.digest.devices', { count: data.devices.total })}</p>
          {data.failedReads.length > 0 ? (
            <p className="opacity-70">
              {t('c6.digest.failedReads', { names: data.failedReads.join(', ') })}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
