'use client'

/**
 * `useArrivals` — which rows appeared after the person was already looking.
 *
 * The problem this answers: a list that re-renders when its query refetches mounts a new row for
 * every entry that is new. Wrapping every row in an entrance animates all of them on first paint,
 * which is a stagger nobody asked for and, on a list of twenty, noise. What is wanted is the row
 * that arrived while they were watching, and only that one.
 *
 * The hook takes the keys currently rendered, remembers the set from the first render, and returns a
 * predicate: `true` for a key that was not in that first set, `false` for one that was. A row present
 * at mount is simply there; a row that appears later is the one that moves.
 *
 * Two properties worth keeping in mind:
 *
 * - The first set is captured once, in a ref, and never updated. A row that arrived during the
 *   session stays `true` for as long as it is mounted, which is correct: it has not animated twice,
 *   because the entrance runs on mount only.
 * - The key must be stable across renders (an id, not an index). A key built from an array index
 *   makes every row look new when the list shifts, which is the bug this hook would otherwise
 *   introduce into a list that inserts at the top.
 *
 * Pair it with `Reveal`'s `animate` prop: `<Reveal animate={arrived(key)}>` renders a row that was
 * already there as plain children, with no motion element and no frame loop.
 */

import { useRef } from 'react'

export function useArrivals(keys: readonly string[]): (key: string) => boolean {
  const first = useRef<Set<string> | null>(null)
  if (first.current === null) first.current = new Set(keys)
  const initial = first.current
  return (key: string) => !initial.has(key)
}
