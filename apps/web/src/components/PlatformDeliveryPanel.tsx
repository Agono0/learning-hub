'use client'

/**
 * Outbound deliveries, on `/notifications` (unit C6, spec PLAT-1774).
 *
 * The Notification Center above this panel answers "what may reach me". This answers "what did the
 * platform server send on my behalf, and what happened to it": every webhook attempt the weekly
 * digest made, the verdict the retry policy gave it, and the digest decisions recorded in the
 * notification log. A failed delivery is visible here with the reason and the next retry, which is
 * what `/diagnostics` links to.
 */
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout } from '@/ui'

const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface DeliveryRecord {
  id: string
  at: string
  target: string
  attempt: number
  status?: number
  outcome: 'delivered' | 'retry' | 'give-up'
  reason?: string
  message?: string
  redirectHost?: string
  nextAttemptAt?: number
}

interface DeliveriesResponse {
  ok: boolean
  generatedAt: string
  records: DeliveryRecord[]
  dueRetries: string[]
  push: {
    devices: number
    endpoints: string[]
    notifications: Array<{ title: string; body: string; decision: string; createdAt: string }>
  }
}

const when = (iso: string): string => new Date(iso).toLocaleString()

export function PlatformDeliveryPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const deliveries = useQuery({
    queryKey: ['platform-deliveries'],
    queryFn: () => apiGet<DeliveriesResponse>('/api/platform/deliveries'),
  })

  const data = deliveries.data

  return (
    <section className={`${GLASS} p-4`} aria-labelledby="platform-delivery-title">
      <h2 id="platform-delivery-title" className="text-sm font-semibold">
        {t('c6.delivery.title')}
      </h2>
      <p className="text-xs opacity-70">{t('c6.delivery.subtitle')}</p>

      {deliveries.isError ? (
        <Callout tone="danger">{t('diagnostics.hub.unmeasured')}</Callout>
      ) : null}

      {data ? (
        <div className="mt-3 space-y-3 text-xs">
          <p className="opacity-70">{t('c6.delivery.devices', { count: data.push.devices })}</p>
          {data.push.endpoints.length > 0 ? (
            <ul className="space-y-0.5">
              {data.push.endpoints.map((endpoint) => (
                <li key={endpoint}>
                  <code>{endpoint}</code>
                </li>
              ))}
            </ul>
          ) : null}

          {data.records.length === 0 ? (
            <p className="opacity-70">{t('c6.delivery.empty')}</p>
          ) : (
            <table className="w-full text-left">
              <thead className="opacity-60">
                <tr>
                  <th className="py-1">{t('c6.delivery.outcome')}</th>
                  <th>{t('c6.delivery.status')}</th>
                  <th>{t('c6.delivery.attempt', { attempt: '' })}</th>
                  <th>{t('c6.delivery.reason')}</th>
                </tr>
              </thead>
              <tbody>
                {data.records.map((record) => (
                  <tr key={record.id} className="border-t border-black/5 dark:border-white/10">
                    <td className="py-1">{record.outcome}</td>
                    <td>{record.status ?? '—'}</td>
                    <td>{record.attempt}</td>
                    <td className="opacity-70">
                      {record.reason ?? record.message ?? record.redirectHost ?? '—'}
                      {record.nextAttemptAt
                        ? ` · ${t('c6.delivery.nextRetry', {
                            at: when(new Date(record.nextAttemptAt).toISOString()),
                          })}`
                        : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div>
            <p className="opacity-60">{t('c6.delivery.notifications')}</p>
            {data.push.notifications.length === 0 ? (
              <p className="opacity-70">{t('c6.delivery.notifications.empty')}</p>
            ) : (
              <ul className="space-y-1">
                {data.push.notifications.map((entry) => (
                  <li
                    key={`${entry.createdAt}-${entry.title}`}
                    className="flex justify-between gap-2"
                  >
                    <span>{entry.body}</span>
                    <span className="opacity-60">{entry.decision}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </section>
  )
}
