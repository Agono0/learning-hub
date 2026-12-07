'use client'

import { useCallback, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { CompletedPrimingSession, PrimingSource } from '@learning-hub/core/coherence/priming'
import { apiSend } from '@/lib/transport'

/** What happened to the session the studio handed over, for the studio's own completion banner. */
export type PrimingRecordState = 'idle' | 'saving' | 'saved' | 'failed'

/**
 * Write one finished priming session, and say whether it landed.
 *
 * The studio is a pacer: it can say how long it ran, how many cycles it completed and how many taps
 * the person entered, and that is exactly what this posts to `/api/physio/priming`. The host adds the
 * two facts only it knows, the surface the session was started from and the reader's UTC offset (so
 * the row belongs to their own calendar day).
 *
 * Every host that mounts the studio records through this hook, so the write path has one
 * implementation: /physiology shows the sessions it produces, /review's pre-review dialog records
 * the same way and the read lives on /physiology. The `priming` query is invalidated on success, so
 * a history panel on the page refetches without the person doing anything.
 */
export function usePrimingRecord(source: PrimingSource): {
  state: PrimingRecordState
  record: (session: CompletedPrimingSession) => void
} {
  const qc = useQueryClient()
  const [state, setState] = useState<PrimingRecordState>('idle')

  const record = useCallback(
    (session: CompletedPrimingSession) => {
      setState('saving')
      void apiSend<{ session: unknown }>('/api/physio/priming', 'POST', {
        ...session,
        source,
        tzOffset: new Date().getTimezoneOffset(),
      })
        .then(() => {
          setState('saved')
          void qc.invalidateQueries({ queryKey: ['priming'] })
        })
        .catch(() => {
          // A session that did not save is not a session that did not happen, but the page must not
          // pretend it is stored: the banner says so and the history stays as it was.
          setState('failed')
        })
    },
    [qc, source],
  )

  return { state, record }
}
