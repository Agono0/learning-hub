'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { MotionConfig, useStillness } from '@/motion'
import { ToastProvider } from '@/ui/Toast'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { MaxFocusNotifier } from '@/lib/use-max-focus-notifier'
import { FormNotifier } from '@/lib/use-form-notifier'
import { WidgetSnapshotPublisher } from './WidgetSnapshotPublisher'
import { ThemeSync } from './ThemeSync'
import { PwaRegister } from './PwaRegister'
import { QUERY_DEFAULTS } from '@/lib/query-policy'
import { ReachabilityBanner } from './ReachabilityBanner'
import { mirrorQueryResults } from '@/lib/query-cache-persist'
import { markStartup } from '@/lib/startup-timing'

/**
 * Cold-start mark: this module is in the first client chunk the webview evaluates, so the
 * timestamp is the end of "download + parse + execute the entry bundle" as the browser sees it.
 * Module scope (not an effect) on purpose: an effect would land after hydration and measure the
 * wrong thing.
 */
if (typeof window !== 'undefined') markStartup('client.eval')

/** Per-render instantiation (SSR-safe), per TanStack docs. */
export function Providers({ children }: { children: React.ReactNode }) {
  // The e-ink theme is a second off switch beside the OS setting; framer only knows the
  // media query, so the provider answers for both.
  const stillness = useStillness()
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { ...QUERY_DEFAULTS } },
      }),
  )
  // Successful results are mirrored into the read cache, so a reload on a dead network
  // can paint the last answer instead of a spinner. Pages opt in to showing it.
  useEffect(() => mirrorQueryResults(qc.getQueryCache()), [qc])

  /**
   * Cold-start marks for the first screen: when the dashboard aggregate arrived, and when
   * hydration finished (this effect runs after the children's, so it is the end of the initial
   * commit). Cheap subscriptions, first write wins — see lib/startup-timing.
   */
  useEffect(() => {
    markStartup('hydrate')
    return qc.getQueryCache().subscribe((event) => {
      const key = event.query.queryKey[0]
      if (key !== 'dashboard') return
      if (event.query.state.status === 'success') markStartup('dashboard.data')
      if (event.query.state.status === 'error') markStartup('dashboard.error')
    })
  }, [qc])

  return (
    <QueryClientProvider client={qc}>
      <ThemeSync />
      <PwaRegister />
      <MaxFocusNotifier />
      <FormNotifier />
      {/* Android home-screen widget data: publishes the dashboard snapshot the widget paints. */}
      <WidgetSnapshotPublisher />
      <GlobalTimerProvider>
        {/* Every framer-motion animation honours the OS reduced-motion setting AND the
            e-ink theme (`always` turns off transform/layout animation outright), not only
            the ones that remember to check it themselves. */}
        <MotionConfig reducedMotion={stillness ? 'always' : 'user'}>
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
        <ReachabilityBanner />
      </GlobalTimerProvider>
    </QueryClientProvider>
  )
}
