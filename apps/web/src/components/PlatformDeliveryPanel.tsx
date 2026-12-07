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
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, Panel, Scroller } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--c6-platform-server'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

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

/**
 * One shape for the decision column.
 *
 * The log stores the gate's own ids (`deliver`, `suppress_quiet_hours`, ...). Printed raw they mix a
 * verb with compound adjectives, so each id gets a past-tense label here, and an id with no label
 * still prints as itself rather than as a key.
 */
function decisionLabel(
  t: (key: string) => string,
  has: (key: string) => boolean,
  decision: string,
): string {
  const key = `c6.delivery.decision.${decision}`
  return has(key) ? t(key) : decision
}

export function PlatformDeliveryPanel({ locale }: { locale?: string } = {}) {
  const stored = useStoredSetting<string>('language.locale')
  const format = useAppFormatters()
  const { t, has } = useAppTranslator(locale ?? stored)
  const deliveries = useQuery({
    queryKey: ['platform-deliveries'],
    queryFn: () => apiGet<DeliveriesResponse>('/api/platform/deliveries'),
  })

  const data = deliveries.data
  // A 200 is not a payload, and naming three fields is not enough: the panel also renders
  // `push.notifications` and each record's own fields, so the shape check has to cover what is
  // printed, not just what was named when the guard was written.
  const shapeOk =
    data === undefined ||
    (typeof data?.push?.devices === 'number' &&
      Array.isArray(data?.push?.endpoints) &&
      Array.isArray(data?.push?.notifications) &&
      Array.isArray(data?.records))

  return (
    <Panel title={t('c6.delivery.title')} description={t('c6.delivery.subtitle')}>
      {deliveries.isError || !shapeOk ? (
        <Callout tone="danger">{t('diagnostics.hub.unmeasured')}</Callout>
      ) : null}

      {shapeOk && data ? (
        <div className="mt-3 space-y-3 text-xs">
          <p className="opacity-70">{t('c6.delivery.devices', { count: data.push.devices })}</p>
          {data.push.endpoints.length > 0 ? (
            <ul className="space-y-0.5">
              {data.push.endpoints.map((endpoint) => (
                <li key={endpoint}>
                  <code className="break-all">
                    <bdi dir="auto">{endpoint}</bdi>
                  </code>
                </li>
              ))}
            </ul>
          ) : null}

          {data.records.length === 0 ? (
            <p className="opacity-70">{t('c6.delivery.empty')}</p>
          ) : (
            <Scroller className="-mx-1">
              <table className="w-full text-start">
                <thead className="opacity-60">
                  <tr>
                    <th className="whitespace-nowrap px-1 py-1 text-start">
                      {t('c6.delivery.outcome')}
                    </th>
                    <th className="whitespace-nowrap px-1 text-start">{t('c6.delivery.status')}</th>
                    <th className="whitespace-nowrap px-1 text-start">
                      {t('c6.delivery.attemptHeader')}
                    </th>
                    <th className="px-1 text-start">{t('c6.delivery.reason')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.records.map((record) => (
                    <tr key={record.id} className="border-t border-black/5 dark:border-white/10">
                      <td className="whitespace-nowrap px-1 py-1">
                        <bdi dir="auto">{record.outcome}</bdi>
                      </td>
                      <td className="whitespace-nowrap px-1">
                        <bdi dir="auto">{record.status ?? '—'}</bdi>
                      </td>
                      <td className="whitespace-nowrap px-1">{record.attempt}</td>
                      <td className="break-words px-1 opacity-70">
                        <bdi dir="auto">
                          {record.reason ?? record.message ?? record.redirectHost ?? '—'}
                        </bdi>
                        {record.nextAttemptAt
                          ? ` · ${t('c6.delivery.nextRetry', {
                              at: format.date(new Date(record.nextAttemptAt), {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              }),
                            })}`
                          : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroller>
          )}

          <div>
            <p className="opacity-60">{t('c6.delivery.notifications')}</p>
            {data.push.notifications.length === 0 ? (
              <p className="opacity-70">{t('c6.delivery.notifications.empty')}</p>
            ) : (
              // The notification log carries no subscriber column, so the row is keyed by the two
              // things it does carry that differ per entry: when it happened and what was decided.
              <Scroller className="-mx-1">
                <table className="w-full text-start">
                  <thead className="opacity-60">
                    <tr>
                      <th className="whitespace-nowrap px-1 py-1 text-start">
                        {t('c6.delivery.notifications.when')}
                      </th>
                      <th className="px-1 text-start">{t('c6.delivery.notifications.body')}</th>
                      <th className="whitespace-nowrap px-1 text-start">
                        {t('c6.delivery.notifications.decision')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.push.notifications.map((entry) => (
                      <tr
                        key={`${entry.createdAt}-${entry.decision}`}
                        className="border-t border-black/5 dark:border-white/10"
                      >
                        <td className="whitespace-nowrap px-1 py-1 opacity-70">
                          {format.date(new Date(entry.createdAt), {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="break-words px-1">
                          <bdi dir="auto">{entry.body}</bdi>
                        </td>
                        <td className="whitespace-nowrap px-1 opacity-70">
                          {decisionLabel(t, has, entry.decision)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Scroller>
            )}
          </div>
        </div>
      ) : null}
    </Panel>
  )
}
