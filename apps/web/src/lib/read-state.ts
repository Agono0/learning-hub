/**
 * Which state a read is in, decided once (issue #2995).
 *
 * The class: a read fails, the render never reads the error, and the screen shows the
 * reader a statement about their own data that it has no evidence for - "your list is
 * empty", "no tracked time yet", "nothing to resolve". A failed read and a successful
 * empty read took the same branch.
 *
 * The rule this encodes is the issue's: **an empty state may only render when the read
 * succeeded.** `failed` is decided before `loading` and before `empty`, so a caller that
 * switches on the result cannot reach the empty branch with an error in hand, and the
 * stale data a failed refetch leaves behind still renders as `ready` data.
 */
export type ReadState = 'loading' | 'failed' | 'empty' | 'ready'

export function readState(input: {
  isLoading: boolean
  error: unknown
  isEmpty: boolean
}): ReadState {
  if (input.error !== null && input.error !== undefined) return 'failed'
  if (input.isLoading) return 'loading'
  return input.isEmpty ? 'empty' : 'ready'
}
