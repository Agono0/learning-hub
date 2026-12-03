'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  newAnnouncerQueue,
  queueAnnouncement,
  takeNextAnnouncement,
  type LivePriority,
} from './live-announcer-queue'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { clampAnnouncement } from '@learning-hub/core/announce/policy'
import { announcementPriority } from '@learning-hub/core/platform-accessibility'
import { createConnectivityGate } from '@learning-hub/core/announce/save'
import { useStoredSetting } from '@/lib/settings-store'

export type { LivePriority }

export interface LiveAnnouncerContextValue {
  /**
   * Broadcasts an accessible message to screen readers via ARIA live region.
   *
   * @param message - The announcement text.
   * @param priority - 'polite' (speaks when idle, default) or 'assertive' (interrupts).
   */
  announce: (message: string, priority?: LivePriority) => void
}

const LiveAnnouncerContext = createContext<LiveAnnouncerContextValue | null>(null)

export interface LiveAnnouncerProviderProps {
  children: ReactNode
}

/**
 * LiveAnnouncerProvider (WCAG 2.2 SC 4.1.3 Status Messages).
 *
 * Hosts dedicated visually-hidden ARIA live regions to convey dynamic asynchronous
 * updates (e.g. card flips, timer countdown alerts, practice grade results,
 * network sync state) to assistive technologies without stealing visual focus.
 */
export function LiveAnnouncerProvider({ children }: LiveAnnouncerProviderProps) {
  const [politeMessage, setPoliteMessage] = useState('')
  const [assertiveMessage, setAssertiveMessage] = useState('')

  // Announcements go through the core queue so repeats and floods follow the same rules on every
  // surface (spec 16/52 rules 2 to 4): a repeat inside the 1500 ms dedupe window is spoken once, an
  // assertive message goes first, and at most 20 wait. Each message clears its region first so a
  // screen reader re-announces rather than treating it as unchanged text.
  const queueRef = useRef(newAnnouncerQueue())
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const speak = useCallback(() => {
    const { state, item } = takeNextAnnouncement(queueRef.current)
    queueRef.current = state
    if (!item) return
    const set = item.priority === 'assertive' ? setAssertiveMessage : setPoliteMessage
    set('')
    timersRef.current.push(
      setTimeout(() => {
        set(item.message)
        if (queueRef.current.queue.length > 0) {
          timersRef.current.push(setTimeout(speak, 200))
        }
      }, 20),
    )
  }, [])

  const announce = useCallback(
    (message: string, priority: LivePriority = 'polite') => {
      // Clamp first (spec 16.52): an empty or oversize message never reaches the queue.
      const text = clampAnnouncement(message)
      if (!text) return
      const result = queueAnnouncement(queueRef.current, text, priority, Date.now())
      queueRef.current = result.state
      if (!result.accepted) return
      speak()
    },
    [speak],
  )

  useEffect(
    () => () => {
      for (const timer of timersRef.current) clearTimeout(timer)
      timersRef.current = []
    },
    [],
  )

  // PLAT-763 rule 1: polite unless the message reports a blocking error. The region roles come
  // from the platform rule, so a status message can never be handed the alert role by hand.
  const polite = announcementPriority(false)
  const assertive = announcementPriority(true)

  return (
    <LiveAnnouncerContext.Provider value={{ announce }}>
      {children}
      <ConnectivityAnnouncer announce={announce} />
      {/* Visually hidden live regions */}
      <div
        id="a11y-live-polite"
        role={polite === 'assertive' ? 'alert' : 'status'}
        aria-live={polite}
        aria-atomic="true"
        className="sr-only fixed pointer-events-none"
      >
        {politeMessage}
      </div>
      <div
        id="a11y-live-assertive"
        role={assertive === 'assertive' ? 'alert' : 'status'}
        aria-live={assertive}
        aria-atomic="true"
        className="sr-only fixed pointer-events-none"
      >
        {assertiveMessage}
      </div>
    </LiveAnnouncerContext.Provider>
  )
}

/**
 * Hook to trigger screen reader announcements anywhere in the UI tree.
 */
export function useAnnounce(): (message: string, priority?: LivePriority) => void {
  const context = useContext(LiveAnnouncerContext)
  if (!context) {
    // Graceful fallback for components used outside the provider (or in SSR/test)
    return (message: string) => {
      if (typeof document !== 'undefined') {
        const fallbackId = 'a11y-live-fallback'
        let fallback = document.getElementById(fallbackId)
        if (!fallback) {
          fallback = document.createElement('div')
          fallback.id = fallbackId
          fallback.setAttribute('aria-live', announcementPriority(false))
          fallback.setAttribute('aria-atomic', 'true')
          fallback.className = 'sr-only'
          document.body.appendChild(fallback)
        }
        fallback.textContent = message
      }
    }
  }
  return context.announce
}

export interface LiveRegionProps {
  /** The message to broadcast. */
  message?: string
  /** Priority level ('polite' or 'assertive'). */
  priority?: LivePriority
}

/**
 * Declarative LiveRegion component for rendering inside specific views or studios.
 */
export function LiveRegion({ message = '', priority = 'polite' }: LiveRegionProps) {
  const announce = useAnnounce()

  useEffect(() => {
    if (message) {
      announce(message, priority)
    }
  }, [message, priority, announce])

  return (
    <span
      role={priority === 'assertive' ? 'alert' : 'status'}
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    >
      {message}
    </span>
  )
}

/** Says "You are offline" and "Back online" once per change, at most once per 10 seconds. */
function ConnectivityAnnouncer({
  announce,
}: {
  announce: (message: string, priority?: LivePriority) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  useEffect(() => {
    const t = createTranslator(locale).t
    const gate = createConnectivityGate()
    gate.change(navigator.onLine !== false, Date.now())
    const update = () => {
      const said = gate.change(navigator.onLine !== false, Date.now())
      if (said === 'offline') announce(t('announce.offline'), 'polite')
      else if (said === 'online') announce(t('announce.online'), 'polite')
    }
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [announce, locale])
  return null
}
