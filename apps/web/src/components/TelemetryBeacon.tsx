'use client'

/**
 * The one mount point for analytics: a pageview on every pathname change, and the web vitals for
 * that page sent once when it is hidden.
 *
 * It renders nothing. Everything it sends goes through `@/lib/analytics`, so the consent setting,
 * the env-inert rule and the PII rule are decided in one place and this file cannot bypass them.
 */
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { trackPageview, trackWebVitals } from '@/lib/analytics'
import type { WebVitals } from '@learning-hub/core/telemetry'

/** LCP is the last entry before the page is hidden; CLS is a sum of shifts without input. */
function observeVitals(collect: (vitals: WebVitals) => void): () => void {
  if (typeof PerformanceObserver === 'undefined') return () => {}
  const vitals: WebVitals = {}

  const observers: PerformanceObserver[] = []
  const watch = (type: string, handler: (entries: PerformanceEntryList) => void) => {
    try {
      const observer = new PerformanceObserver((list) => handler(list.getEntries()))
      observer.observe({ type, buffered: true } as PerformanceObserverInit)
      observers.push(observer)
    } catch {
      // An unsupported entry type is not an error: the vital is simply not sent.
    }
  }

  watch('largest-contentful-paint', (entries) => {
    const last = entries[entries.length - 1]
    if (last) vitals.lcp = last.startTime
  })
  watch('layout-shift', (entries) => {
    // An approximation of CLS: shifts without recent input, summed. Session windows are not
    // reconstructed, so this can be slightly above the official number on a very long page.
    let sum = vitals.cls ?? 0
    for (const entry of entries) {
      const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean }
      if (!shift.hadRecentInput) sum += shift.value ?? 0
    }
    vitals.cls = sum
  })

  try {
    const paints = performance.getEntriesByType('paint')
    for (const paint of paints) {
      if (paint.name === 'first-contentful-paint') vitals.fcp = paint.startTime
    }
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    if (navigation) vitals.ttfb = navigation.responseStart
  } catch {
    // Navigation timing is not available in every shell; the two observers above still report.
  }

  const flush = () => {
    if (document.visibilityState !== 'hidden') return
    collect(vitals)
  }
  document.addEventListener('visibilitychange', flush)
  return () => {
    document.removeEventListener('visibilitychange', flush)
    for (const observer of observers) observer.disconnect()
  }
}

export function TelemetryBeacon(): null {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname) return
    void trackPageview(pathname, typeof document === 'undefined' ? undefined : document.title)
    return observeVitals((vitals) => {
      void trackWebVitals(pathname, vitals)
    })
  }, [pathname])

  return null
}
