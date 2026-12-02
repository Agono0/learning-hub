'use client'

/**
 * The security note on metadata (spec 27.17, ENC-160). One paragraph in the person's words, then the
 * two lists the entry requires: what an observer with full database access can learn, and what it
 * cannot. Under them, where a sealed item actually lives and the write timing, each with the sentence
 * that admits what remains visible rather than claiming more than the design gives.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Eye, EyeOff, Timer } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'

interface Row {
  field: string
  key: string
}

interface PolicyBody {
  learnable: Row[]
  notLearnable: Row[]
  paragraphKey: string
  timing: {
    batchIntervalMs: number
    idleFlushMs: number
    maxJitterMs: number
    remainingKey: string
    noCoverKey: string
  }
}

export function VaultMetadataNote({ locale = 'en' }: { locale?: string }) {
  const { t } = createTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/metadata-policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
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
          <p className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 text-sm leading-relaxed text-secondary backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            {t(body.paragraphKey)}
          </p>

          <p className="text-sm leading-relaxed text-tertiary">{t('metadata.local.line')}</p>

          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <Eye className="h-4 w-4 text-tertiary" aria-hidden />
              {t('metadata.learn.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.learnable.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-(--hub-border)"
                >
                  <span className="font-mono text-xs text-faint">{row.field}</span>
                  <span className="text-secondary">{t(row.key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <EyeOff className="h-4 w-4 text-tertiary" aria-hidden />
              {t('metadata.cannot.title')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.notLearnable.map((row) => (
                <li
                  key={row.field}
                  className="flex flex-col gap-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-(--hub-border)"
                >
                  <span className="font-mono text-xs text-faint">{row.field}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone="success">{t('metadata.cannot.badge')}</Badge>
                    <span className="text-secondary">{t(row.key)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <Timer className="h-4 w-4 text-tertiary" aria-hidden />
              {t('metadata.timing.title')}
            </h2>
            <p className="mt-2 text-sm text-tertiary">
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
    </main>
  )
}
