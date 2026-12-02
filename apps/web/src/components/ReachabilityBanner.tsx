'use client'

import { isDegraded, useReachability } from '@/lib/reachability'

/**
 * One line, only when something is wrong. It says what will happen to work the user is
 * about to do, because "offline" alone leaves them to guess: nothing here is queued, so a
 * save made now fails, and the honest thing is to say so before they make it.
 */
export function ReachabilityBanner() {
  const state = useReachability()
  if (!isDegraded(state)) return null

  const message =
    state === 'offline'
      ? 'You are offline. Saves will fail until the connection comes back.'
      : 'Cannot reach the server. Saves will fail until it answers.'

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
