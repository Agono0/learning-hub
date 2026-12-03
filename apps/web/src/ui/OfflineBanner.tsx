'use client'

/**
 * OfflineBanner — honest connection state in the chrome.
 *
 * Renders nothing while online. When the connection is not online, a calm sticky banner states
 * exactly what that means for THIS app (viewing saved data; writes will fail and toast on attempt) —
 * no panic, no fake reconnecting spinners. Reappears on repeated drops; dismissible for the current
 * session only (it's information, not a notification).
 *
 * The state comes from `platform/connectivity.ts`, not from `navigator.onLine` directly: that module
 * is the one place that decides whether the reader is offline or our server is, and it holds the
 * state through a flap so a blinking link cannot make this banner blink. `navigator.onLine` is only
 * the platform signal handed to it, because it is the one signal this shell measures today.
 */
import { useEffect, useRef, useState } from 'react'
import { WifiOff, X } from 'lucide-react'
import { useStoredSetting } from '../lib/settings-store'
import { useAnnounce } from './LiveAnnouncer'
import { announcementForVisibility } from './offline-banner-announce'
import { offlineBannerTexts } from './offline-banner-strings'
import {
  INITIAL_CONNECTION,
  connectionSignalsOf,
  observeConnection,
  shellSignals,
  type ConnectionBanner,
  type FlapState,
} from '../platform/connectivity'

export function OfflineBanner() {
  const announce = useAnnounce()
  const [banner, setBanner] = useState<ConnectionBanner>('none')
  const { title, body, dismiss, dir } = offlineBannerTexts(
    useStoredSetting<string>('language.locale'),
    banner === 'server' ? 'server' : 'offline',
    useStoredSetting<string>('language.numerals'),
  )
  const [dismissed, setDismissed] = useState(false)
  const [mounted, setMounted] = useState(false)
  /** The state carried between observations, so the flap window can hold the banner still. */
  const previous = useRef<FlapState>(INITIAL_CONNECTION)

  useEffect(() => {
    setMounted(true)
    const update = () => {
      const result = observeConnection({
        ...connectionSignalsOf(shellSignals(navigator.onLine !== false)),
        previous: previous.current,
        nowMs: Date.now(),
      })
      previous.current = result.next
      setBanner(result.banner)
    }
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  // A fresh drop after a dismissal shows the banner again (state changed).
  useEffect(() => {
    if (banner === 'none') setDismissed(false)
  }, [banner])

  // One announcement per appearance, not one per render and not one per drop while dismissed: the
  // banner is the only thing a screen reader user gets when the connection goes away.
  const visible = banner !== 'none' && !dismissed
  const previousVisible = useRef(false)
  useEffect(() => {
    const message = announcementForVisibility(
      { wasVisible: previousVisible.current, isVisible: visible },
      `${title} ${body}`,
    )
    previousVisible.current = visible
    if (message) announce(message)
  }, [visible, announce, title, body])

  if (!mounted || banner === 'none' || dismissed) return null

  return (
    <div
      role="status"
      dir={dir}
      className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-status-warning-text dark:text-status-warning-text"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{title}</span> {body}
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={dismiss}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-tertiary transition-colors hover:bg-neutral-100 hover:text-strong focus-visible:ring-2 focus-visible:ring-(--ac-strong) dark:hover:bg-(--hub-panel-2)"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
