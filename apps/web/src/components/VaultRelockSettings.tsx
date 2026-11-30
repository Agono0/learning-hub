'use client'

/**
 * The relock settings (spec 27.107, ENC-1052 and ENC-1053). One choice for the idle period and one
 * number for the time after the app leaves, both saved on this device, with the two sentences that
 * admit what each costs. The choices come from the core module and the API, not from a copy here.
 */
import { useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { LockKeyhole } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { readRelockSettings, saveRelockSettings } from '@/lib/vault-relock-store'
import { normalizeRelock } from '@learning-hub/core/private-vault/relock'

interface PolicyBody {
  idle: { choices: number[]; defaultMs: number }
  background: { defaultMs: number; maxDeferralMs: number }
  limits: { idleKey: string; zeroKey: string }
}

export function VaultRelockSettings({ locale = 'en' }: { locale?: string }) {
  const t = createTranslator(locale)
  const [policy, setPolicy] = useState<PolicyBody | null>(null)
  const [failed, setFailed] = useState(false)
  const [idleMs, setIdleMs] = useState<number | null>(null)
  const [backgroundMs, setBackgroundMs] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    apiGet<PolicyBody>('/api/vault/relock-policy')
      .then(setPolicy)
      .catch(() => setFailed(true))
    const stored = readRelockSettings()
    setIdleMs(stored.idleMs)
    setBackgroundMs(stored.backgroundMs)
  }, [])

  const save = () => {
    const clean = saveRelockSettings(normalizeRelock({ idleMs, backgroundMs }))
    setIdleMs(clean.idleMs)
    setBackgroundMs(clean.backgroundMs)
    setSaved(true)
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader
        title={t('relock.title')}
        subtitle={t('relock.subtitle')}
        icon={<LockKeyhole className="h-5 w-5" />}
      />

      {failed ? (
        <EmptyState title={t('relock.error.title')}>{t('relock.error.body')}</EmptyState>
      ) : !policy || idleMs === null || backgroundMs === null ? (
        <Skeleton className="h-40 w-full rounded-2xl" />
      ) : (
        <>
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-white">{t('relock.idle.title')}</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {policy.idle.choices.map((choice) => (
                <Button
                  key={choice}
                  variant={choice === idleMs ? 'primary' : 'secondary'}
                  aria-pressed={choice === idleMs}
                  onClick={() => {
                    setIdleMs(choice)
                    setSaved(false)
                  }}
                >
                  {t(`relock.idle.choice.${choice}`)}
                </Button>
              ))}
            </div>
            {idleMs === policy.idle.defaultMs ? (
              <Badge tone="neutral">{t('relock.idle.default')}</Badge>
            ) : null}
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <h2 className="text-sm font-medium text-white">{t('relock.background.title')}</h2>
            <label className="mt-3 block text-sm text-white/70">
              {t('relock.background.label')}
              <input
                type="number"
                min={0}
                max={policy.background.maxDeferralMs / 1000}
                step={5}
                value={Math.round(backgroundMs / 1000)}
                onChange={(e) => {
                  setBackgroundMs(Number(e.target.value) * 1000)
                  setSaved(false)
                }}
                className="mt-1 w-32 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
              />
            </label>
            <p className="mt-2 text-sm text-white/60">{t('relock.background.help')}</p>
          </section>

          <div className="flex items-center gap-3">
            <Button onClick={save}>{t('relock.save')}</Button>
            {saved ? <span className="text-sm text-white/60">{t('relock.saved')}</span> : null}
          </div>

          <Callout tone="warning" title={t('relock.limit.title')}>
            {t(policy.limits.idleKey)}
          </Callout>
          <Callout tone="neutral" title={t('relock.zero.title')}>
            {t(policy.limits.zeroKey)}
          </Callout>
        </>
      )}
    </main>
  )
}
