'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { MotionConfig, useStillness } from '@/motion'
import { ToastProvider } from '@/ui'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { MaxFocusNotifier } from '@/lib/use-max-focus-notifier'
import { FormNotifier } from '@/lib/use-form-notifier'
import { ThemeSync } from './ThemeSync'
import { PwaRegister } from './PwaRegister'

/** Per-render instantiation (SSR-safe), per TanStack docs. */
export function Providers({ children }: { children: React.ReactNode }) {
  // The e-ink theme is a second off switch beside the OS setting; framer only knows the
  // media query, so the provider answers for both.
  const stillness = useStillness()
  const [qc] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: false } },
      }),
  )
  return (
    <QueryClientProvider client={qc}>
      <ThemeSync />
      <PwaRegister />
      <MaxFocusNotifier />
      <FormNotifier />
      <GlobalTimerProvider>
        {/* Every framer-motion animation honours the OS reduced-motion setting AND the
            e-ink theme (`always` turns off transform/layout animation outright), not only
            the ones that remember to check it themselves. */}
        <MotionConfig reducedMotion={stillness ? 'always' : 'user'}>
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
      </GlobalTimerProvider>
    </QueryClientProvider>
  )
}
