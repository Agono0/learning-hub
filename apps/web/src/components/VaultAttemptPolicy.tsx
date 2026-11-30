'use client'

/**
 * What a wrong passphrase costs (spec 27.106, ENC-1044 and ENC-1045). The schedule is computed by the
 * same function the unlock path will call, so the table cannot claim a wait the code does not apply.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { ShieldAlert } from 'lucide-react'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'

interface PolicyBody {
  freeTries: number
  maxWaitMs: number
  schedule: { attempt: number; waitMs: number }[]
  limits: { copyKey: string; rootedKey: string }
}

const seconds = (ms: number) => Math.round(ms / 1000)

export function VaultAttemptPolicy({ locale = 'en' }: { locale?: string }) {
  const t = createTranslator(locale)
  const [body, setBody] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/attempt-policy')
      .then(setBody)
      .catch(() => setFailed(true))
  }, [])

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('attempts.title')}
        subtitle={t('attempts.subtitle')}
        icon={<ShieldAlert className="h-5 w-5" />}
      />

      {failed ? (
        <EmptyState title={t('attempts.error.title')}>{t('attempts.error.body')}</EmptyState>
      ) : !body ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-white">{t('attempts.schedule.title')}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {body.schedule.map((row) => (
                <li
                  key={row.attempt}
                  className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2 text-sm"
                >
                  <span className="text-white/80">
                    {t('attempts.schedule.attempt').replace('{n}', String(row.attempt))}
                  </span>
                  {row.waitMs === 0 ? (
                    <Badge tone="success">{t('attempts.schedule.free')}</Badge>
                  ) : (
                    <span className="text-white/60">
                      {t('attempts.schedule.wait').replace(
                        '{seconds}',
                        String(seconds(row.waitMs)),
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-white/60">
              {t('attempts.schedule.cap').replace(
                '{minutes}',
                String(seconds(body.maxWaitMs) / 60),
              )}
            </p>
          </section>

          <Callout tone="warning" title={t('attempts.copy.title')}>
            {t(body.limits.copyKey)}
          </Callout>
          <Callout tone="neutral" title={t('attempts.rooted.title')}>
            {t(body.limits.rootedKey)}
          </Callout>
        </>
      )}
    </main>
  )
}
