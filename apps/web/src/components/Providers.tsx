'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { ToastProvider } from '@/ui/Toast'
import { GlobalTimerProvider } from '@/lib/use-global-timer'
import { MaxFocusNotifier } from '@/lib/use-max-focus-notifier'
import { FormNotifier } from '@/lib/use-form-notifier'
import { ThemeSync } from './ThemeSync'
import { PwaRegister } from './PwaRegister'

/** Per-render instantiation (SSR-safe), per TanStack docs. */
export function Providers({ children }: { children: React.ReactNode }) {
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
        {/* Every framer-motion animation honours the OS reduced-motion setting, not only the
            ones that remember to check it themselves. */}
        <MotionConfig reducedMotion="user">
          <ToastProvider>{children}</ToastProvider>
        </MotionConfig>
      </GlobalTimerProvider>
    </QueryClientProvider>
  )
}
