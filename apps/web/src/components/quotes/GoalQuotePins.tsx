'use client'

/**
 * Quotes pinned to one goal (QTS-401): a small strip under the goal card with an unpin button on
 * each quote and a picker to pin another one from the library. Self-contained: it owns its own
 * queries and talks only to /api/goals/[id]/quotes and /api/quotes, so the goal screen mounts it
 * with a single line.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pin, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'

interface PinnedQuote {
  id: number
  text: string
  author: string
}

export function GoalQuotePins({ goalId }: { goalId: number }) {
  const qc = useQueryClient()
  const [picking, setPicking] = useState(false)
  const [choice, setChoice] = useState('')
  const pinsKey = ['goals', goalId, 'quotes']

  const pins = useQuery({
    queryKey: pinsKey,
    queryFn: () => apiGet<{ quotes: PinnedQuote[] }>(`/api/goals/${goalId}/quotes`),
  })
  const library = useQuery({
    queryKey: ['quotes', 'all'],
    queryFn: () => apiGet<{ quotes: PinnedQuote[] }>('/api/quotes?mode=all'),
    enabled: picking,
  })

  const pin = useMutation({
    onError: (err) => reportWriteFailure(err, 'your pinned quote'),
    mutationFn: (quoteId: number) => apiSend(`/api/goals/${goalId}/quotes`, 'POST', { quoteId }),
    onSuccess: () => {
      setChoice('')
      setPicking(false)
      void qc.invalidateQueries({ queryKey: pinsKey })
    },
  })
  const unpin = useMutation({
    onError: (err) => reportWriteFailure(err, 'your pinned quote'),
    mutationFn: (quoteId: number) => apiSend(`/api/goals/${goalId}/quotes`, 'DELETE', { quoteId }),
    onSettled: () => void qc.invalidateQueries({ queryKey: pinsKey }),
  })

  const pinned = pins.data?.quotes ?? []
  const pinnedIds = new Set(pinned.map((q) => q.id))
  const options = (library.data?.quotes ?? []).filter((q) => !pinnedIds.has(q.id))
  const failure = pin.error ?? unpin.error ?? (pins.isError ? pins.error : null)

  return (
    <div className="mt-2 space-y-1">
      {pinned.map((q) => (
        <div
          key={q.id}
          className="flex items-start justify-between gap-2 rounded-md bg-indigo-500/10 px-2 py-1"
        >
          <p dir="auto" className="min-w-0 text-xs text-body">
            “{q.text}” <span className="text-indigo-300">by {q.author}</span>
          </p>
          <button
            type="button"
            aria-label={`Unpin quote by ${q.author}`}
            className="shrink-0 text-faint hover:text-body [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 inline-flex items-center justify-center min-w-6 min-h-6 -mx-[5px] -my-[5px] [@media(pointer:coarse)]:-mx-[15px] [@media(pointer:coarse)]:-my-[15px]"
            disabled={unpin.isPending}
            onClick={() => unpin.mutate(q.id)}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ))}

      {failure && (
        <Callout tone="danger" title="Couldn't update the pinned quotes">
          {(failure as Error).message || 'Please try again.'}
        </Callout>
      )}

      {picking ? (
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input min-w-0 flex-1"
            aria-label="Quote to pin"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">{library.isLoading ? 'Loading quotes…' : 'Choose a quote'}</option>
            {options.map((q) => (
              <option key={q.id} value={q.id}>
                {q.text.length > 70 ? `${q.text.slice(0, 70)}…` : q.text} · {q.author}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn-ghost text-xs"
            disabled={!choice || pin.isPending}
            onClick={() => pin.mutate(Number(choice))}
          >
            Pin
          </button>
          <button type="button" className="btn-ghost text-xs" onClick={() => setPicking(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="btn-ghost text-xs" onClick={() => setPicking(true)}>
          <Pin className="me-1 inline h-3 w-3" aria-hidden /> Pin a quote
        </button>
      )}
    </div>
  )
}
