'use client'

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
import { useCallback, useEffect, useRef, useState } from 'react'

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

/* ---------------------------------------------------------------------------------------------
 * The same rule with the payload attached.
 *
 * `readState` decides which of the four states a read is in and hands back the name. A surface
 * that then needs the data has to reach for it separately, and that is where the class came back:
 * `data?.rows ?? []` on a read that failed is the empty value again, one line below a correct
 * decision. `ReadResult<T>` keeps the payload inside the `ready` state, so a render that needs
 * rows cannot be written against a failed read at all - there is nothing to destructure.
 *
 * Emptiness is not a state here. It is the caller's predicate over a payload that exists
 * (`ReadOutcome`'s `isEmpty`), because "nothing here" means something different to every surface
 * and only the surface can say it. A read that has not answered has no payload, so it cannot be
 * called empty: `readResultOf({})` is `loading`, not `empty`.
 * ------------------------------------------------------------------------------------------- */

export type ReadResult<T> =
  { status: 'loading' } | { status: 'failed'; error: unknown } | { status: 'ready'; data: T }

function loadingResult<T>(): ReadResult<T> {
  return { status: 'loading' }
}

function failedResult<T>(error: unknown): ReadResult<T> {
  return { status: 'failed', error }
}

function readyResult<T>(data: T): ReadResult<T> {
  return { status: 'ready', data }
}

/**
 * A query's shape (`data`, `error`, `isLoading`) as a `ReadResult`, without importing react-query.
 *
 * `data` wins over `error`: a refetch that failed behind a good answer leaves the answer on
 * screen, which is what the offline-aware cache already promises. A read with neither is
 * `loading`, never a payload - the state a surface would otherwise draw as an empty answer.
 */
export function readResultOf<T>(read: {
  data?: T
  error?: unknown
  isLoading?: boolean
}): ReadResult<T> {
  if (read.data !== undefined) return readyResult(read.data)
  if (read.error !== null && read.error !== undefined) return failedResult<T>(read.error)
  return loadingResult<T>()
}

/**
 * Run one read and keep its state honest.
 *
 * `key` names everything the load depends on (`${workspaceId}`). When it changes the read runs
 * again; the loader may be a fresh closure on every render and is read through a ref, so a caller
 * does not have to memoize it. `reload` re-runs the same read, which is what the failure notice's
 * retry calls. `enabled: false` holds the read until the surface needs it (a sheet that is closed,
 * a page whose clock has not been read), and the state stays `loading` rather than pretending the
 * read answered.
 */
export function useReadResult<T>(
  load: () => Promise<T>,
  key = '',
  options: { enabled?: boolean } = {},
): { state: ReadResult<T>; reload: () => void } {
  const [state, setState] = useState<ReadResult<T>>(loadingResult<T>())
  const [attempt, setAttempt] = useState(0)
  const loadRef = useRef(load)
  loadRef.current = load
  const enabled = options.enabled ?? true

  useEffect(() => {
    // key re-runs the read when the caller's identity changes; attempt is the retry counter.
    void key
    void attempt
    if (!enabled) return
    // `key` and `attempt` are read here on purpose, and this is the shape every reader in the tree
    // follows: a retry calls the load, and the effect depends on the reader rather than on a counter
    // it never reads. The load itself arrives through `loadRef` so a caller that builds it inline
    // does not refetch every render, which leaves these two as the only things that say when to run
    // it again. Naming them in the body is what makes the dependency list true.
    void key
    void attempt
    let live = true
    setState(loadingResult<T>())
    loadRef.current().then(
      (data) => {
        if (live) setState(readyResult(data))
      },
      (error: unknown) => {
        if (live) setState(failedResult<T>(error))
      },
    )
    return () => {
      live = false
    }
  }, [key, attempt, enabled])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  return { state, reload }
}
