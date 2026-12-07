'use client'

/**
 * Settings > Security > App lock (spec 16.28 LKS-001 and 16.59 TMP-004, rules in
 * `@learning-hub/core/privacy/lock`).
 *
 * One setting, `privacy.lock.delay`, which lives in the registry as a device-scoped value: the same
 * account on a shared tablet is not locked the way the person's own phone is, so it never syncs.
 * The panel shows the choice and what the rules say follows from it. It does not show a lock
 * screen: unlocking is the platform's own prompt (`authRoute`), the web build has no bridge to it,
 * and a lock a person cannot open would be worse than none. So while the lock is on, the panel says
 * in words that this version saves the choice and does not enforce it yet.
 */
import {
  LOCK_DELAYS,
  authRoute,
  continuesWhileLocked,
  delayNote,
  isLockEnabled,
  lockState,
  type LockDelay,
} from '@learning-hub/core/privacy/lock'
import { Callout, SelectField } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useState } from 'react'
import '@/ui/lane-catalogs/subsets/src-components--a16-privacy-lock'

const MINUTES: Partial<Record<LockDelay, number>> = { '5m': 5, '15m': 15 }

export function AppLockPanel({ locale }: { locale?: string }) {
  const translator = useAppTranslator(locale)
  const { t, dir } = translator
  const delay = useStoredSetting<LockDelay>('privacy.lock.delay')
  const [saveFailed, setSaveFailed] = useState(false)
  const enabled = isLockEnabled(delay)
  const route = authRoute(delay)
  const note = delayNote(delay, translator)
  // A long absence is what a locked app looks like, so the rule is asked with one.
  const locked = lockState(delay, Number.MAX_SAFE_INTEGER, { hasDraft: true })
  const keepsRunning = (['audio', 'reminder', 'study_timer'] as const).every(continuesWhileLocked)

  return (
    <section className="space-y-3" dir={dir} aria-labelledby="app-lock-h" data-testid="app-lock">
      <div>
        <h2 id="app-lock-h" className="text-lg font-semibold text-strong">
          {t('privacy.lock.title')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('privacy.lock.intro')}</p>
      </div>
      <SelectField
        label={t('privacy.lock.delayLabel')}
        value={delay}
        onChange={(event) =>
          setSaveFailed(!writeStoredSetting('privacy.lock.delay', event.target.value))
        }
      >
        {LOCK_DELAYS.map((option) => (
          <option key={option} value={option}>
            {t(`privacy.lock.delay.${option}`, { minutes: MINUTES[option] ?? 0 })}
          </option>
        ))}
      </SelectField>
      <p className="text-xs text-tertiary">{t('privacy.lock.deviceOnly')}</p>
      {note ? <p className="text-sm text-secondary">{note}</p> : null}
      {saveFailed ? <Callout tone="warning">{t('privacy.lock.saveFailed')}</Callout> : null}
      {enabled ? (
        <>
          <ul
            className="list-disc space-y-1 ps-5 text-sm text-secondary"
            data-testid="app-lock-rules"
          >
            {route.prompt === 'platform' ? <li>{t('privacy.lock.promptNote')}</li> : null}
            {locked.hideInSwitcher ? <li>{t('privacy.lock.hiddenNote')}</li> : null}
            {keepsRunning && locked.keepDraft ? <li>{t('privacy.lock.keepsRunning')}</li> : null}
          </ul>
          <Callout tone="info">{t('privacy.lock.notEnforced')}</Callout>
        </>
      ) : null}
    </section>
  )
}
