'use client'

/**
 * Writes a running focus block's time into the browser tab title (spec 08 ambient focus,
 * AMB-12200). Renders nothing. Mounted inside the providers so the global timer is available.
 */
import { useEffect, useRef } from 'react'
import { useGlobalTimer } from '@/lib/use-global-timer'
import { baseTitleOf, sessionClockSuffix, sessionTabTitle } from '@/lib/session-tab-title'

export function SessionTabTitle() {
  const timer = useGlobalTimer()
  const clock = timer.focusing ? timer.clock : null
  const lastSuffix = useRef<string | null>(null)

  useEffect(() => {
    const base = baseTitleOf(document.title, lastSuffix.current)
    const next = sessionTabTitle(base, clock)
    if (document.title !== next) document.title = next
    lastSuffix.current = sessionClockSuffix(clock)
  }, [clock])

  return null
}
