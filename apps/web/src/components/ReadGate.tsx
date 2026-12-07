'use client'

import React from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

/**
 * One way to draw a read: loading, then failure, then empty, then content.
 *
 * The class of bug this exists to end: a panel writes `data?.rows ?? []`, renders its "nothing
 * here yet" line for the empty array, and a read that failed draws the same line. The failure is
 * then a fact about the reader, and nothing in the panel says otherwise.
 *
 * The fix is not to remember a guard in every panel. It is to make the empty state unreachable
 * without an answer: `empty` and `children` are only reachable from a resolved `data`, so a
 * surface built on this component cannot draw "nothing here" from a read that never arrived.
 *
 * The failure branch is the shared notice, with a retry for this read, because a failed read in
 * this app always offers the reader a way to ask again.
 */
export type ReadGateQuery<T> = Pick<
  UseQueryResult<T, unknown>,
  'isPending' | 'isError' | 'error' | 'data' | 'refetch'
>

export function ReadGate<T>({
  query,
  what,
  skeleton = null,
  isEmpty,
  empty = null,
  isNoMatch,
  noMatch = null,
  children,
}: {
  /** The read itself: a react-query result. */
  query: ReadGateQuery<T>
  /**
   * What did not load, already translated by the caller ("your goals"). The sentence itself comes
   * from the app catalog, so a panel that names its own noun adds no English of its own.
   */
  what: string
  /** Drawn while the read is in flight. */
  skeleton?: React.ReactNode
  /** True when a resolved answer means there is nothing to show. Never consulted on a failure. */
  isEmpty?: (data: T) => boolean
  /** Drawn for that resolved-but-empty answer: the collection itself is empty. */
  empty?: React.ReactNode
  /** True when a resolved answer has rows but this view's filter matched none of them. */
  isNoMatch?: (data: T) => boolean
  /**
   * Drawn for that answer. Separate from `empty` on purpose: "you have no saved searches yet" and
   * "nothing matched this filter" are different things to tell a reader, and one slot would make
   * every filter look like an empty library.
   */
  noMatch?: React.ReactNode
  /** Drawn for a resolved answer with something in it. Receives the data, so it cannot be undefined. */
  children: (data: T) => React.ReactNode
}) {
  if (query.isPending) return <>{skeleton}</>
  if (query.isError || query.data === undefined) {
    return (
      <LocalizedLoadFailure error={query.error} what={what} onRetry={() => void query.refetch()} />
    )
  }
  if (isEmpty?.(query.data) === true) return <>{empty}</>
  if (isNoMatch?.(query.data) === true) return <>{noMatch}</>
  return <>{children(query.data)}</>
}
