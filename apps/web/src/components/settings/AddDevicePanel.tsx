'use client'

/**
 * Settings: add a device (lane L5). Asks the signed-in owner session for a one-time code that
 * signs one more browser in as the same owner. The code is shown once and held only in this
 * component's state.
 *
 * Mount: <AddDevicePanel /> as one line in app/settings/page.tsx, for example in its own <Reveal>
 * after <PushSettingsPanel />.
 */
import React, { useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Button } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiSend } from '@/lib/transport'

export function AddDevicePanel() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const [code, setCode] = useState<{ secret: string; expiresAt: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function issue() {
    setBusy(true)
    setFailed(false)
    try {
      setCode(await apiSend<{ secret: string; expiresAt: string }>('/api/auth/pair-device', 'POST'))
    } catch {
      setCode(null)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section dir={dir} className="space-y-3" aria-labelledby="l5-add-device">
      <h2 id="l5-add-device" className="text-lg font-semibold">
        {t('l5auth.device.title')}
      </h2>
      <p className="text-sm opacity-80">{t('l5auth.device.body')}</p>
      <Button onClick={issue} loading={busy} variant="secondary">
        {t('l5auth.device.button')}
      </Button>
      {failed ? (
        <p role="alert" className="text-sm text-rose-600">
          {t('l5auth.device.error')}
        </p>
      ) : null}
      {code ? (
        <div role="status" className="space-y-1">
          <code dir="ltr" className="block select-all break-all rounded border px-3 py-2 font-mono">
            {code.secret}
          </code>
          <p className="text-xs opacity-70">
            {t('l5auth.device.expires')}{' '}
            {formatMoment(new Date(code.expiresAt), currentAppLocale(), 'time') ?? ''}
          </p>
        </div>
      ) : null}
    </section>
  )
}
