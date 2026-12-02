'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { ToastProvider } from '@/ui'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { MaxFocusNotifier } from '@/lib/use-max-focus-notifier'
import { FormNotifier } from '@/lib/use-form-notifier'
import { ThemeSync } from './ThemeSync'
import { PwaRegister } from './PwaRegister'
import { QUERY_DEFAULTS } from '@/lib/query-policy'
import { ReachabilityBanner } from './ReachabilityBanner'
import { mirrorQueryResults } from '@/lib/query-cache-persist'

/** Per-render instantiation (SSR-safe), per TanStack docs. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { ...QUERY_DEFAULTS } },
      }),
  )
  // Successful results are mirrored into the read cache, so a reload on a dead network
  // can paint the last answer instead of a spinner. Pages opt in to showing it.
  useEffect(() => mirrorQueryResults(qc.getQueryCache()), [qc])

  return (
    <QueryClientProvider client={qc}>
      <ThemeSync />
      <PwaRegister />
      <MaxFocusNotifier />
      <FormNotifier />
      <GlobalTimerProvider>
        {/* Every framer-motion animation honours the OS reduced-motion setting, not only the
            ones that remember to check it themselves. */}
        <MotionConfig reducedMotion="user">
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
        <ReachabilityBanner />
      </GlobalTimerProvider>
    </QueryClientProvider>
  )
}
