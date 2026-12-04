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

interface OutboundPolicy {
  rules: string[]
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

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6" dir={dir}>
      <PageHeader title={t('outbound.title')} subtitle={t('outbound.intro')} />
      {query.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : query.isError ? (
        <Callout tone="warning">{t('outbound.unavailable')}</Callout>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-strong">{t('outbound.rules')}</h2>
            <ul className="list-disc space-y-1 ps-5 text-sm">
              {query.data.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-strong">{t('outbound.addresses')}</h2>
            <ul className="space-y-1 text-sm">
              {query.data.addresses.map((row) => (
                <li key={row.address} className="flex items-center justify-between gap-3">
                  <span dir="ltr">{row.address}</span>
                  <Badge tone={row.verdict === null ? 'success' : 'warning'}>
                    {row.verdict ?? t('outbound.public')}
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
                    {row.ok ? t('outbound.allowed') : row.reason}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  )
}
