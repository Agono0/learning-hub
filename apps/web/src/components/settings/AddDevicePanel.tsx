'use client'

/**
 * Settings: add a device (lane L5). Asks the signed-in owner session for a one-time code that
 * signs one more browser in as the same owner. The code is shown once and held only in this
 * component's state.
 *
 * The countdown, the resend gate and the live-region pacing come from `@learning-hub/core/time/codes`
 * through `./device-code-countdown`, which had no caller. Without them the resend button stayed live,
 * so a second press replaced a code the reader may already have been typing into the other browser,
 * and nothing said how long the code had left.
 *
 * Mount: <AddDevicePanel /> as one line in app/settings/page.tsx, for example in its own <Reveal>
 * after <PushSettingsPanel />.
 */
import React, { useEffect, useState } from 'react'
import { Button } from '@/ui'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { deviceCodeView } from './device-code-countdown'
import './settings-lane-catalogs'

interface IssuedCode {
  secret: string
  expiresAt: string
  /** When this browser received it, which is what the resend gate counts from. */
  issuedAtMs: number
}

export function AddDevicePanel() {
  const { t, dir } = useAppTranslator()
  const [code, setCode] = useState<IssuedCode | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [announcedAtMs, setAnnouncedAtMs] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function issue() {
    setBusy(true)
    setFailed(false)
    try {
      const issued = await apiSend<{ secret: string; expiresAt: string }>(
        '/api/auth/pair-device',
        'POST',
      )
      setCode({ ...issued, issuedAtMs: Date.now() })
      setNowMs(Date.now())
      setAnnouncedAtMs(null)
    } catch {
      setCode(null)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  // One clock while a code is on screen, so the countdown and the resend gate read the same moment.
  useEffect(() => {
    if (!code) return
    const timer = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [code])

  const view = code
    ? deviceCodeView({
        issuedAtMs: code.issuedAtMs,
        expiresAtMs: Date.parse(code.expiresAt),
        nowMs,
        lastAnnouncedMs: announcedAtMs,
      })
    : null

  // The live region takes the countdown only when core says it may, so a reader hears a clock rather
  // than a number changing under it every second.
  useEffect(() => {
    if (view?.announce) setAnnouncedAtMs(nowMs)
  }, [view?.announce, nowMs])

  return (
    <section dir={dir} className="space-y-3" aria-labelledby="l5-add-device">
      <h2 id="l5-add-device" className="text-lg font-semibold">
        {t('l5auth.device.title')}
      </h2>
      <p className="text-sm opacity-80">{t('l5auth.device.body')}</p>
      <Button
        onClick={issue}
        loading={busy}
        variant="secondary"
        disabled={view ? !view.canResend : false}
      >
        {t('l5auth.device.button')}
      </Button>
      {failed ? (
        <p role="alert" className="text-sm text-danger-text">
          {t('l5auth.device.error')}
        </p>
      ) : null}
      {code && view ? (
        <div className="space-y-1">
          <div role="status">
            <code dir="ltr" className="block select-all break-all rounded border px-3 py-2 font-mono">
              {code.secret}
            </code>
          </div>
          <p className="text-xs opacity-70">
            {view.expired
              ? t('l5auth.device.expired')
              : `${t('l5auth.device.expiresIn')} ${view.countdown}`}
            {' · '}
            {t('l5auth.device.expires')}{' '}
            {formatMoment(new Date(code.expiresAt), currentAppLocale(), 'time') ?? ''}
          </p>
          <span className="sr-only" aria-live="polite">
            {view.announce && !view.expired
              ? `${t('l5auth.device.expiresIn')} ${view.countdown}`
              : ''}
          </span>
        </div>
      ) : null}
    </section>
  )
}
