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
import './shared-lane-catalogs'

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

/** The note's own surface. The app ships a light theme as well as a dark one, so this reads from
 *  the same tokens the rest of the settings pages use rather than fixing itself to white. */
const SECTION =
  'rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-panel)/40'
const HEADING = 'flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100'
const ICON = 'h-4 w-4 text-neutral-500 dark:text-neutral-400'
const BODY_TEXT = 'text-neutral-600 dark:text-neutral-300'
const FIELD_TEXT = 'font-mono text-neutral-700 dark:text-neutral-300'

/**
 * `locale` is optional on purpose: the page renders this component with no prop, and
 * `useAppTranslator` reads the reader's stored language when it is given undefined. Defaulting the
 * prop to 'en' here pinned the whole note to English for an Arabic reader, whatever their setting.
 */
export function VaultMetadataNote({ locale }: { locale?: string }) {
  const { t } = useAppTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/metadata-policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="flex w-full flex-col gap-6">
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

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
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
                  <span className="font-mono text-secondary">{row.field}</span>
                  <span className="text-tertiary">{t(row.key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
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
                  <span className="font-mono text-secondary">{row.field}</span>
                  <span className="flex items-center gap-2">
                    <Badge tone="success">{t('metadata.cannot.badge')}</Badge>
                    <span className="text-tertiary">{t(row.key)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <h2 className="flex items-center gap-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
              <Timer className="h-4 w-4 text-tertiary" aria-hidden />
              {t('metadata.timing.title')}
            </h2>
            <p className="mt-2 text-sm text-tertiary">
              {t('metadata.sizes.line', {
                // Numbers, not strings: the translator writes them in the reader's digits and
                // isolates them in an Arabic sentence, and a hand-replaced template would do
                // neither (and would show the raw template if this message ever gains a plural).
                first: body.buckets[0] ?? 0,
                last: body.maxItemBytes,
              })}
            </p>
            <p className="mt-1 text-sm text-tertiary">
              {t('metadata.timing.line', {
                // Numbers, not strings: the sentence picks its plural form from the value, and a
                // pre-formatted string cannot select a plural category (the translator rejects it).
                batch: body.timing.batchIntervalMs / 1000,
                idle: body.timing.idleFlushMs / 1000,
                jitter: body.timing.maxJitterMs / 1000,
              })}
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
