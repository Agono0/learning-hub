'use client'

/**
 * /pair (lane L5): where a browser presents the one-time pairing code. No code, no session: the
 * page never creates an owner by itself. The code comes from `learning-hub auth init` (first
 * time) or `auth pair-device` / the owner's signed-in session (more devices).
 */
import React, { useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { HubApiError, apiSend } from '@/lib/transport'

export default function PairPage() {
  const { t, dir } = createTranslator(useStoredSetting<string>('language.locale'))
  const [secret, setSecret] = useState('')
  const [device, setDevice] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await apiSend('/api/auth/pair', 'POST', {
        secret: secret.trim(),
        deviceLabel: device.trim(),
      })
      setDone(true)
      window.location.assign('/')
    } catch (err) {
      const status = err instanceof HubApiError ? err.status : 0
      setMessage(
        status === 429
          ? t('l5auth.error.locked')
          : status === 409
            ? t('l5auth.error.owner')
            : status === 0
              ? t('l5auth.error.network')
              : t('l5auth.error.bad'),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main dir={dir} className="mx-auto max-w-md space-y-5 p-6">
      <h1 className="text-xl font-semibold">{t('l5auth.title')}</h1>
      <p className="text-sm opacity-80">{t('l5auth.subtitle')}</p>
      <p className="text-sm">{t('l5auth.reassure')}</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm">{t('l5auth.field.label')}</span>
          <input
            className="w-full rounded border px-3 py-2 font-mono"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm">{t('l5auth.field.device')}</span>
          <input
            className="w-full rounded border px-3 py-2"
            value={device}
            onChange={(e) => setDevice(e.target.value)}
            placeholder={t('l5auth.field.devicePlaceholder')}
            maxLength={120}
          />
        </label>
        {message ? (
          <p role="alert" className="text-sm text-rose-600">
            {message}
          </p>
        ) : null}
        {done ? <p role="status">{t('l5auth.done')}</p> : null}
        <button
          type="submit"
          disabled={busy || secret.trim().length < 10}
          className="rounded border px-4 py-2"
        >
          {busy ? t('l5auth.submitting') : t('l5auth.submit')}
        </button>
      </form>
      <p className="text-xs opacity-70">{t('l5auth.help.first')}</p>
      <p className="text-xs opacity-70">{t('l5auth.help.more')}</p>
    </main>
  )
}
