'use client'

/**
 * Draw a read's outcome: the failure when it failed, the empty sentence only when the read
 * answered and there is nothing in the answer, the content otherwise.
 *
 * The empty branch is unreachable without a successful read, by construction: `children` is only
 * ever called with `data`, and `empty` cannot be passed without `isEmpty`, the predicate that says
 * what "nothing here" means for this payload. That pairing is the whole point. A guard that draws
 * an empty state on `data === undefined` says "you have none" about a request that never came
 * back, and a guard that draws one without a predicate says it about a payload it never looked at.
 *
 * The failure is the app's one load-failure notice (`LocalizedLoadFailure`), so the sentence, the
 * classification and the retry are the same as every other surface's. `what` is already
 * translated: pass the title already translated, not a raw key, or the reader gets the key.
 */
import React, { type ReactNode } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import type { ReadResult } from '@/lib/read-state'

type EmptyBranch<T> =
  | { empty?: undefined; isEmpty?: undefined }
  | {
      /** What to draw when the read answered and the answer is empty. */
      empty: ReactNode
      /** Whether this payload counts as empty. Required with `empty`. */
      isEmpty: (data: T) => boolean
    }

/**
 * The second resolved-but-empty branch: the answer has rows and this view's filter matched none.
 *
 * Separate from `empty` on purpose, and the reason both pairs exist here rather than in two
 * components (#6564): "you have no saved searches yet" and "nothing matched this filter" are
 * different sentences about the same successful read, and one slot would make every filtered view
 * report an empty library. `ReadGate` carried this pair and `ReadOutcome` did not, which is the
 * only capability the older gate had that this one lacked; it moves here so the tree keeps one
 * guard instead of two that a reviewer has to know both of.
 */
type NoMatchBranch<T> =
  | { noMatch?: undefined; isNoMatch?: undefined }
  | {
      /** What to draw when the read answered, has rows, and none of them match. */
      noMatch: ReactNode
      /** Whether this payload's rows all fall outside the view's filter. Required with `noMatch`. */
      isNoMatch: (data: T) => boolean
    }

type ReadOutcomeProps<T> = {
  state: ReadResult<T>
  /** The thing that did not load, already translated ("your versions"). */
  what: string
  /** Retry the read. Omit it and the notice keeps its sentence without a button. */
  onRetry?: () => void
  /** What to draw while the read is in flight. Omit for nothing. */
  loading?: ReactNode
  children: (data: T) => ReactNode
} & EmptyBranch<T> &
  NoMatchBranch<T>

export function ReadOutcome<T>({
  state,
  what,
  onRetry,
  loading,
  empty,
  isEmpty,
  noMatch,
  isNoMatch,
  children,
}: ReadOutcomeProps<T>) {
  if (state.status === 'failed') {
    return <LocalizedLoadFailure error={state.error} what={what} onRetry={onRetry} />
  }
  if (state.status === 'loading') return <>{loading ?? null}</>
  if (empty !== undefined && isEmpty?.(state.data)) return <>{empty}</>
  if (noMatch !== undefined && isNoMatch?.(state.data)) return <>{noMatch}</>
  return <>{children(state.data)}</>
}
