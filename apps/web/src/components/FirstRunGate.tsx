'use client'

/**
 * First-run and signed-out handling (lane L5).
 *
 * Two cases, one seam (`AUTH_REQUIRED_EVENT`, raised by the transport on a 401 sign-in code):
 *
 * - Native app (the hub runs inside the user's own webview): when the install has no owner yet,
 *   show the set-up screen. "Keep my existing data" is ticked by default when the install already
 *   holds data; the person confirms it with the button, and only then does set-up adopt the
 *   app's pre-sign-in actor id. Without existing data there is nothing to adopt.
 * - Browser: there is no in-process trust, so the page sends the person to /pair, where a code
 *   from the CLI or from a paired device is presented. Nothing here creates an owner for a
 *   network client.
 */
import React, { useEffect, useRef, useState } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { AUTH_REQUIRED_EVENT, HubApiError, apiGet, apiSend, usesHubWorker } from '@/lib/transport'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useReadResult } from '@/lib/read-state'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { trackEvent } from '@/lib/analytics'
import '@/ui/lane-catalogs/subsets/src-components--l5-owner-auth'

interface SetupStatus {
  ownerInitialized: boolean
  hasExistingData: boolean
  preAuthActorId: string
}

export function FirstRunScreen({
  status,
  onDone,
  locale,
}: {
  status: Pick<SetupStatus, 'hasExistingData' | 'preAuthActorId'>
  onDone: () => void
  locale?: string
}) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  const [keep, setKeep] = useState(status.hasExistingData)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)
    try {
      await apiSend('/api/auth/setup', 'POST', {
        adoptActorId: status.hasExistingData && keep ? status.preAuthActorId : null,
      })
      // The device now has an owner. The route offers no password or passkey, so the event says
      // what actually happened rather than naming a method this screen does not have.
      void trackEvent('signup.completed', '/setup', { method: 'device' })
      onDone()
    } catch (err) {
      setError(
        err instanceof HubApiError && err.status === 409
          ? t('l5auth.firstRun.error.owner')
          : t('l5auth.firstRun.error'),
      )
    } finally {
      setBusy(false)
    }
  }

  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, true)
  return (
    <div
      ref={rootRef}
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-labelledby="l5-first-run-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--background,#faf9f5)] p-6"
    >
      <FocusTrap className="contents">
        <div className="w-full max-w-md space-y-5">
          <h1 id="l5-first-run-title" className="text-2xl font-semibold">
            {t('l5auth.firstRun.title')}
          </h1>
          <p className="text-sm opacity-80">{t('l5auth.firstRun.body')}</p>
          {status.hasExistingData ? (
            <label className="flex items-start gap-3 rounded border p-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={keep}
                onChange={(e) => setKeep(e.target.checked)}
              />
              <span className="space-y-1">
                <span className="block text-sm font-medium">{t('l5auth.firstRun.keep')}</span>
                <span className="block text-xs opacity-70">{t('l5auth.firstRun.keepHelp')}</span>
              </span>
            </label>
          ) : null}
          {error ? (
            <p dir="auto" role="alert" className="text-sm text-danger-text">
              {error}
            </p>
          ) : null}
          <button
            type="button"
            onClick={start}
            disabled={busy}
            className="w-full rounded border px-4 py-2 font-medium"
          >
            {busy ? t('l5auth.firstRun.starting') : t('l5auth.firstRun.start')}
          </button>
        </div>
      </FocusTrap>
    </div>
  )
}

export function FirstRunGate() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator()
  // A setup check that failed is not a set-up install. `null` means "render nothing", which is how
  // the app shows itself, so a rejected read used to hand the front door to an install that may
  // have no owner yet (#2995). Unknown stays unknown: the failure is drawn with a retry, and
  // neither the app nor the set-up screen is shown until the read answers.
  const setup = useReadResult(() => apiGet<SetupStatus>('/api/auth/setup'), 'setup', {
    enabled: usesHubWorker,
  })
  const check = setup.reload

  useEffect(() => {
    if (usesHubWorker) void check()
    function onAuthRequired() {
      if (usesHubWorker) {
        void check()
      } else if (!window.location.pathname.startsWith('/pair')) {
        window.location.assign('/pair')
      }
    }
    window.addEventListener(AUTH_REQUIRED_EVENT, onAuthRequired)
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, onAuthRequired)
  }, [check])

  if (setup.state.status === 'failed') {
    return (
      <LocalizedLoadFailure
        error={setup.state.error}
        what={t('l5auth.firstRun.title')}
        onRetry={setup.reload}
      />
    )
  }
  // Loading, or an install with an owner: nothing to draw here.
  if (setup.state.status !== 'ready' || setup.state.data.ownerInitialized) return null
  return (
    <FirstRunScreen
      status={setup.state.data}
      locale={locale}
      onDone={() => window.location.reload()}
    />
  )
}
