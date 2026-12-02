'use client'

import { staleNotice, type CachedReadState } from '@/lib/offline-reads'

/**
 * The one line every screen that can show old data has to render.
 *
 * It exists so the sentence is written once and says the same true thing everywhere:
 * how old the answer is, and that the server was not reached. A screen that renders a
 * stale state without this is showing old data as if it were current.
 */
export function StaleDataNotice<T>({ state }: { state: CachedReadState<T> }) {
  if (state.status !== 'stale') return null
  return (
    <p className="mt-2 text-sm text-tertiary" role="status">
      {staleNotice(state)}
    </p>
  )
}
