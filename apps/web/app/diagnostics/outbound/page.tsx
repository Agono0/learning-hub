'use client'

/**
 * Diagnostics > Outbound requests (unit T6). The rules the outbound fetch enforces, and the
 * classifier's verdict on a fixed set of addresses and URLs computed by the same functions it uses.
 *
 * The page does not make a request: a diagnostics screen that quietly calls the internet to prove
 * it can is doing the thing it is describing.
 */
import { useQuery } from '@tanstack/react-query'
import { Badge, Callout, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../diagnostics-lane-catalogs'

// Verdicts and refusal reasons come from the server in English. Each known one maps to a catalog key;
// anything unknown is shown as it arrived.
const VERDICT_KEYS: Record<string, string> = {
  loopback: 'outbound.verdict.loopback',
  unspecified: 'outbound.verdict.unspecified',
  private: 'outbound.verdict.private',
  'link-local': 'outbound.verdict.link-local',
  'shared-address-space': 'outbound.verdict.shared-address-space',
  reserved: 'outbound.verdict.reserved',
  'multicast-or-reserved': 'outbound.verdict.multicast-or-reserved',
  'ipv4-embedded': 'outbound.verdict.ipv4-embedded',
  'not-an-ip': 'outbound.verdict.not-an-ip',
}

interface OutboundPolicy {
  rules: string[]
  ruleKeys?: string[]
  addresses: { address: string; verdict: string | null }[]
  urls: { url: string; ok: boolean; reason: string | null }[]
}

export default function OutboundDiagnosticsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const query = useQuery<OutboundPolicy>({
    queryKey: ['diagnostics', 'outbound'],
    queryFn: () => apiGet<OutboundPolicy>('/api/diagnostics/outbound'),
  })

  // A 200 is not a payload: the page prints `rules`, `addresses` and `urls` off this read, so a body
  // without them (a proxy, a partial deploy, a handler answering `{}`) is the unavailable state
  // below, not a throw on `rules.map`.
  const shapeOk =
    query.data === undefined ||
    (Array.isArray(query.data?.rules) &&
      Array.isArray(query.data?.addresses) &&
      Array.isArray(query.data?.urls))

  const verdictLabel = (verdict: string) => {
    const key = VERDICT_KEYS[verdict]
    return key ? t(key) : verdict
  }

  const reasonLabel = (reason: string) => {
    if (reason === 'not a valid URL') return t('outbound.reason.invalid')
    if (reason === 'credentials in the URL are not allowed') return t('outbound.reason.credentials')
    if (reason === 'missing host') return t('outbound.reason.missingHost')
    const scheme = /^scheme (.+) is not allowed$/.exec(reason)
    if (scheme) return t('outbound.reason.scheme', { scheme: scheme[1] ?? '' })
    const address = /^(.+) address$/.exec(reason)
    if (address && VERDICT_KEYS[address[1] ?? '']) {
      return t('outbound.reason.address', { kind: verdictLabel(address[1] ?? '') })
    }
    return reason
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6" dir={dir}>
      <PageHeader title={t('outbound.title')} subtitle={t('outbound.intro')} />
      {query.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : query.isError || !query.data || !shapeOk ? (
        <Callout tone="warning">{t('outbound.unavailable')}</Callout>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-strong">{t('outbound.rules')}</h2>
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {query.data.rules.map((rule, i) => {
                const key = query.data.ruleKeys?.[i]
                return <li key={rule}>{key ? t(key) : rule}</li>
              })}
            </ul>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-strong">{t('outbound.addresses')}</h2>
            <ul className="space-y-1 text-sm">
              {query.data.addresses.map((row) => (
                <li key={row.address} className="flex items-center justify-between gap-3">
                  <span dir="ltr">{row.address}</span>
                  <Badge tone={row.verdict === null ? 'success' : 'warning'}>
                    {row.verdict === null ? t('outbound.public') : verdictLabel(row.verdict)}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-strong">{t('outbound.urls')}</h2>
            <ul className="space-y-1 text-sm">
              {query.data.urls.map((row) => (
                <li key={row.url} className="flex items-center justify-between gap-3">
                  <span dir="ltr">{row.url}</span>
                  <span className="text-secondary">
                    {row.ok
                      ? t('outbound.allowed')
                      : row.reason === null
                        ? ''
                        : reasonLabel(row.reason)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  )
}
