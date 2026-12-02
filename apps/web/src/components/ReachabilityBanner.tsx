'use client'

import { bannerMessage, useReachability } from '@/lib/reachability'
import { usePendingWrites } from '@/lib/offline-writes'

/**
 * One line, only when something is wrong or something is waiting. It says what will
 * happen to work the user is about to do, because "offline" alone leaves them to guess.
 */
export function ReachabilityBanner() {
  const state = useReachability()
  const { count } = usePendingWrites()
  const message = bannerMessage(state, count)
  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="reachability-banner"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
    >
      <p className="pointer-events-auto rounded-full bg-neutral-900/90 px-3 py-1.5 text-xs text-white shadow-lg dark:bg-neutral-100/90 dark:text-neutral-900">
        {message}
      </p>
    </div>
  )
}
