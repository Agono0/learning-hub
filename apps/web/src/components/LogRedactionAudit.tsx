'use client'

/**
 * The log redaction audit (spec 27.101, ENC-1000). One small screen that shows, from the core policy
 * rather than a copy: the five fields a log line may carry, the five that are never written with the
 * reason for each, what a debug log adds and that it lasts an hour on one device, and the sentence
 * about what a log without values is still good for.
 */
import { useEffect, useState } from 'react'
import { EyeOff, FileText, ScrollText } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface PolicyRow {
  field: string
  descriptionKey?: string
  reasonKey?: string
}

interface PolicyBody {
  allowed: PolicyRow[]
  debug: PolicyRow[]
  redacted: PolicyRow[]
  debugTtlMinutes: number
  reviewKey: string
}

export function LogRedactionAudit({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/log-policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t('logs.title')}
        subtitle={t('logs.subtitle')}
        icon={<ScrollText className="h-5 w-5" />}
      />

      {failed ? (
        <EmptyState title={t('logs.error.title')}>{t('logs.error.body')}</EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <FileText className="h-4 w-4 text-tertiary" aria-hidden />
              {t('logs.allowed.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.allowed.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-sm sm:grid sm:grid-cols-[9rem_6rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-3"
                >
                  <span className="font-mono text-secondary break-words">{row.field}</span>
                  {/* A row without a description key is a row whose sentence the policy did not
                      name. Printing an empty string left a cell that looks like a translation that
                      failed to load; the field name is what the page still knows for certain, so it
                      is what the row says. A key the catalog does not carry is left to the
                      translator, which prints the key itself: loud, and fixable. */}
                  <p className="text-tertiary sm:col-start-3">
                    {row.descriptionKey ? t(row.descriptionKey) : row.field}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <EyeOff className="h-4 w-4 text-tertiary" aria-hidden />
              {t('logs.redacted.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.redacted.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-sm sm:grid sm:grid-cols-[9rem_6rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-3"
                >
                  <span className="font-mono text-secondary break-words">{row.field}</span>
                  <span className="flex items-center gap-2 sm:contents">
                    <Badge tone="warning">{t('logs.redacted.badge')}</Badge>
                    <span className="text-tertiary">
                      {row.reasonKey ? t(row.reasonKey) : row.field}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-50/60 dark:bg-(--hub-panel)/40 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t('logs.debug.title')}
            </h2>
            <p className="mt-2 text-sm text-tertiary">
              {t('logs.debug.fields')}: {body.debug.map((d) => d.field).join(', ')}
            </p>
            <p className="mt-1 text-sm text-tertiary">
              {t('logs.debug.ttl', { minutes: body.debugTtlMinutes })}
            </p>
          </section>

          <Callout tone="neutral" title={t('logs.review.title')}>
            {t(body.reviewKey)}
          </Callout>
        </>
      )}
    </div>
  )
}
