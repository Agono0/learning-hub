'use client'

/**
 * What telemetry may carry (spec 27.17, ENC-164). Four paths, what each is allowed to hold, the crash
 * redaction list and the quarterly sample, so a person can see that none of them is a way for content
 * to leave the device.
 */
import { useEffect, useState } from 'react'
import { Radio, ShieldCheck } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

interface PolicyBody {
  paths: { path: string; allows: string[]; key: string }[]
  redaction: { field: string; key: string }[]
  sample: { traces: number; crashReports: number; analyticsEvents: number }
}

export function TelemetryPolicyNote({ locale = 'en' }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/telemetry/policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('telemetry.title')}
        subtitle={t('telemetry.subtitle')}
        icon={<Radio className="h-5 w-5" />}
      />

      {failed ? (
        <EmptyState title={t('telemetry.error.title')}>{t('telemetry.error.body')}</EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('telemetry.paths.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.paths.map((row) => (
                <li
                  key={row.path}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-sm sm:grid sm:grid-cols-[9rem_6rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-3"
                >
                  <span className="font-mono text-secondary break-words">{row.path}</span>
                  <span className="text-tertiary sm:col-start-3">{t(row.key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <ShieldCheck className="h-4 w-4 text-tertiary" aria-hidden />
              {t('telemetry.redaction.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.redaction.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-sm sm:grid sm:grid-cols-[9rem_6rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-3"
                >
                  <span className="font-mono text-secondary break-words">{row.field}</span>
                  <span className="flex items-center gap-2 sm:contents">
                    <Badge tone="warning">{t('telemetry.redaction.badge')}</Badge>
                    <span className="text-tertiary">{t(row.key)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <Callout tone="neutral" title={t('telemetry.sample.title')}>
            {t('telemetry.sample.body')
              .replace('{traces}', String(body.sample.traces))
              .replace('{crashes}', String(body.sample.crashReports))
              .replace('{events}', String(body.sample.analyticsEvents))}
          </Callout>
        </>
      )}
    </div>
  )
}
