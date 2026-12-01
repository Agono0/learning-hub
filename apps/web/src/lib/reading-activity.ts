'use client'

/**
 * In-page reader activity signal (spec 18.70, IDG-002).
 *
 * When the OS idle reader is unavailable (every platform but Windows, and all of mobile) the
 * reading session falls back to this signal: the time of the last scroll, keydown, pointerdown or
 * touchstart on the reader, with page visibility folded in (rules 3 and 5). A hidden page counts
 * as idle after 10 seconds: activity freezes at `hidden + 10s`, so a quick tab glance never asks
 * a question (rule 3). A failed or absent OS read is 'unknown', never zero idle (rule 7) — this
 * signal is the fallback, and the dialog it feeds only ever suggests (rule 4).
 *
 * The hook reports raw signals through `onSignal`; the gap math lives in core
 * `reading-session.ts`. Pure helper {@link effectiveLastActivity} is exported for tests.
 */
import { useEffect, useRef } from 'react'

/** A hidden page counts as idle only after this grace (IDG-002 rule 3). */
export const VISIBILITY_GRACE_MS = 10_000

/**
 * The activity timestamp the session should see. While the page is hidden, activity freezes at
 * `hiddenAt + VISIBILITY_GRACE_MS`; real activity before that stands.
 */
export function effectiveLastActivity(lastActivity: number, hiddenAt: number | null): number {
  if (hiddenAt === null) return lastActivity
  return Math.min(lastActivity, hiddenAt + VISIBILITY_GRACE_MS)
}

const ACTIVITY_EVENTS = ['scroll', 'keydown', 'pointerdown', 'touchstart'] as const

/**
 * Subscribe to the reader's activity. `onSignal` fires on every real interaction and once when
 * the page becomes visible again (the "return" the idle question waits for, IDG-003 rule 4).
 * The returned ref getter always reads the effective last activity, visibility folded in.
 */
export function useReaderActivity(onSignal: () => void): () => number {
  const lastRef = useRef<number>(Date.now())
  const hiddenAtRef = useRef<number | null>(null)
  const signalRef = useRef(onSignal)
  signalRef.current = onSignal

  useEffect(() => {
    const mark = () => {
      lastRef.current = Date.now()
      if (!document.hidden) hiddenAtRef.current = null
      signalRef.current()
    }
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now()
      } else {
        // Returning to the tab is the moment the gap becomes a question (rule 4).
        mark()
      }
    }
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, mark, { passive: true })
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, mark)
      }
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return () => effectiveLastActivity(lastRef.current, hiddenAtRef.current)
}
