'use client'

/**
 * The security note on metadata (spec 27.17, ENC-160). One paragraph in the person's words, then the
 * two lists the entry requires: what an observer with full database access can learn, and what it
 * cannot. Under them, the size buckets and the write timing, each with the sentence that admits what
 * remains visible rather than claiming more than the design gives.
 */
import { useEffect, useState } from 'react'
import { Eye, EyeOff, Timer } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

interface Row {
  field: string
  key: string
}

interface PolicyBody {
  learnable: Row[]
  notLearnable: Row[]
  paragraphKey: string
  buckets: number[]
  maxItemBytes: number
  timing: {
    batchIntervalMs: number
    idleFlushMs: number
    maxJitterMs: number
    remainingKey: string
    noCoverKey: string
  }
}

export function VaultMetadataNote({ locale = 'en' }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/metadata-policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('metadata.title')}
        subtitle={t('metadata.subtitle')}
        icon={<Eye className="h-5 w-5" />}
      />

      {failed ? (
        <EmptyState title={t('metadata.error.title')}>{t('metadata.error.body')}</EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <p className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 p-5 text-sm leading-relaxed text-secondary dark:text-white/80 backdrop-blur">
            {t(body.paragraphKey)}
          </p>

          <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-strong dark:text-white">
              <Eye className="h-4 w-4 text-tertiary dark:text-white/60" aria-hidden />
              {t('metadata.learn.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.learnable.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-black/10 dark:border-white/10 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-mono text-secondary dark:text-white/80">{row.field}</span>
                  <span className="text-tertiary dark:text-white/60">{t(row.key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-strong dark:text-white">
              <EyeOff className="h-4 w-4 text-tertiary dark:text-white/60" aria-hidden />
              {t('metadata.cannot.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.notLearnable.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-black/10 dark:border-white/10 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="font-mono text-secondary dark:text-white/80">{row.field}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone="success">{t('metadata.cannot.badge')}</Badge>
                    <span className="text-tertiary dark:text-white/60">{t(row.key)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-strong dark:text-white">
              <Timer className="h-4 w-4 text-tertiary dark:text-white/60" aria-hidden />
              {t('metadata.timing.title')}
            </h2>
            <p className="mt-2 text-sm text-tertiary dark:text-white/60">
              {t('metadata.sizes.line')
                .replace('{first}', String(body.buckets[0]))
                .replace('{last}', String(body.maxItemBytes))}
            </p>
            <p className="mt-1 text-sm text-tertiary dark:text-white/60">
              {t('metadata.timing.line')
                .replace('{batch}', String(body.timing.batchIntervalMs / 1000))
                .replace('{idle}', String(body.timing.idleFlushMs / 1000))
                .replace('{jitter}', String(body.timing.maxJitterMs / 1000))}
            </p>
          </section>

          <Callout tone="warning" title={t('metadata.timing.remainingTitle')}>
            {t(body.timing.remainingKey)}
          </Callout>
          <Callout tone="neutral" title={t('metadata.timing.noCoverTitle')}>
            {t(body.timing.noCoverKey)}
          </Callout>
        </>
      )}
    </div>
  )
}
