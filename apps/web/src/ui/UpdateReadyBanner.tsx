'use client'

/**
 * The polite "an update is ready" banner for the web app (PWS-003).
 *
 * The shipped worker used to call `skipWaiting()` on install, so a new version
 * took over open tabs mid-capture. The decision now lives in
 * `packages/core/src/platform/sw-update.ts`: a waiting worker is announced,
 * never applied by itself, and the reload happens only when the reader asks and
 * nothing is in flight. This component is the render of that decision; the
 * browser objects it needs are read in `@/lib/sw-update-client`.
 *
 * Calm by default: nothing renders unless a worker is actually waiting.
 */
import React, { useEffect, useRef, useState } from 'react'

import {
  canReloadNow,
  decideUpdate,
  updateAnnouncement,
  type SessionState,
  type SwState,
} from '@learning-hub/core/platform/sw-update'
import { readSwState, requestTakeover, type SwRegistrationLike } from '@/lib/sw-update-client'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--a18b-sw-update'

/** The parts of `navigator.serviceWorker` this banner uses. */
export interface ServiceWorkerSource {
  getRegistration(): Promise<SwRegistrationLike | undefined>
  addEventListener?(type: 'controllerchange', listener: () => void): void
  removeEventListener?(type: 'controllerchange', listener: () => void): void
}

export interface UpdateReadyBannerProps {
  /** What is in flight. The shell has nothing to lose, so idle is the default. */
  session?: SessionState
  /** Test seam; defaults to the real `navigator.serviceWorker`. */
  serviceWorker?: ServiceWorkerSource | null
  /** Test seam; defaults to `window.location.reload`. */
  reload?: () => void
}

const IDLE: SessionState = { dirtyDraft: false, readingSessionOpen: false }

export function UpdateReadyBanner({
  session = IDLE,
  serviceWorker,
  reload,
}: UpdateReadyBannerProps): React.ReactElement | null {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [state, setState] = useState<SwState>({ waiting: false })
  const [dismissed, setDismissed] = useState(false)
  const [deferred, setDeferred] = useState(false)
  const takeover = useRef(false)
  const registration = useRef<SwRegistrationLike | null>(null)

  useEffect(() => {
    const source =
      serviceWorker ??
      (typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        ? (navigator.serviceWorker as unknown as ServiceWorkerSource)
        : null)
    if (!source) return
    let cancelled = false

    const read = () => {
      if (cancelled) return
      setState(readSwState(registration.current))
    }
    void source
      .getRegistration()
      .then((reg) => {
        if (cancelled) return
        registration.current = reg ?? null
        read()
        // A worker that finishes installing while the page is open is announced
        // the same way as one that was already waiting at load.
        reg?.addEventListener?.('updatefound', read)
      })
      .catch(() => {
        // No registration is not a failure to report here: nothing is waiting,
        // so there is nothing to say.
      })

    const onControllerChange = () => {
      if (!takeover.current) return
      takeover.current = false
      ;(reload ?? (() => window.location.reload()))()
    }
    source.addEventListener?.('controllerchange', onControllerChange)

    return () => {
      cancelled = true
      source.removeEventListener?.('controllerchange', onControllerChange)
      registration.current?.removeEventListener?.('updatefound', read)
    }
  }, [serviceWorker, reload])

  const decision = decideUpdate(state, session)
  const announcement = updateAnnouncement(state)
  if (!decision.banner || dismissed) return null

  const canReload = canReloadNow(session)

  function onReload(): void {
    if (!canReload) {
      // The reader asked, and the app answers honestly: it waits for the work.
      setDeferred(true)
      return
    }
    takeover.current = requestTakeover(registration.current?.waiting)
    if (!takeover.current) (reload ?? (() => window.location.reload()))()
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-neutral-200 bg-white p-3 text-sm text-neutral-700 shadow-xs dark:border-(--hub-border) dark:bg-(--hub-panel) dark:text-neutral-200"
    >
      <p className="font-medium text-neutral-900 dark:text-neutral-100">{t(decision.bannerKey)}</p>
      {announcement ? <p className="sr-only">{t(announcement)}</p> : null}
      {deferred ? (
        <p className="mt-1 text-neutral-600 dark:text-neutral-300">{t('pws.update.deferred')}</p>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onReload}
          className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-sm font-medium text-neutral-800 shadow-xs hover:text-neutral-950 dark:border-(--hub-border) dark:bg-(--hub-panel) dark:text-neutral-100"
        >
          {t('pws.update.reload')}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="px-1.5 py-1 text-sm text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          {t('pws.update.later')}
        </button>
      </div>
    </div>
  )
}
