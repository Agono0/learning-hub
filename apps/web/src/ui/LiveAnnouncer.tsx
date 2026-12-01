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
  createAnnouncerQueue,
  dequeueAnnouncement,
  enqueueAnnouncement,
  type AnnouncerQueueState,
} from '@learning-hub/core/a11y/wcag'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { clampAnnouncement } from '@learning-hub/core/announce/policy'
import { createConnectivityGate } from '@learning-hub/core/announce/save'
import { useStoredSetting } from '@/lib/settings-store'

export type LivePriority = 'polite' | 'assertive'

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

  // The shared queue drops the same text inside its dedupe window (1500 ms) and keeps history,
  // so two components reporting one event are spoken once (spec 16.52 LNS-001).
  const queue = useRef<AnnouncerQueueState>(createAnnouncerQueue())

  const announce = useCallback((message: string, priority: LivePriority = 'polite') => {
    const text = clampAnnouncement(message)
    if (!text) return
    const next = enqueueAnnouncement(queue.current, text, priority)
    if (next === queue.current) return
    // Speak at once: take the item straight back out so it moves to history for later dedupe.
    const { state, item } = dequeueAnnouncement(next)
    queue.current = state
    if (!item) return

    if (priority === 'assertive') {
      // Clear briefly first to force screen readers to re-announce identical consecutive strings
      setAssertiveMessage('')
      setTimeout(() => setAssertiveMessage(item.message), 20)
    } else {
      setPoliteMessage('')
      setTimeout(() => setPoliteMessage(item.message), 20)
    }
  }, [])

  return (
    <LiveAnnouncerContext.Provider value={{ announce }}>
      {children}
      <ConnectivityAnnouncer announce={announce} />
      {/* Visually hidden live regions */}
      <div
        id="a11y-live-polite"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only fixed pointer-events-none"
      >
        {politeMessage}
      </div>
      <div
        id="a11y-live-assertive"
        role="alert"
        aria-live="assertive"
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
          fallback.setAttribute('aria-live', 'polite')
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
