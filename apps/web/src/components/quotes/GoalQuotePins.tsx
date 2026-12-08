'use client'

/**
 * Quotes pinned to one goal (QTS-401): a small strip under the goal card with an unpin button on
 * each quote and a picker to pin another one from the library. Self-contained: it owns its own
 * queries and talks only to /api/goals/[id]/quotes and /api/quotes, so the goal screen mounts it
 * with a single line.
 */
import { useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pin, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout } from '@/ui'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface PinnedQuote {
  id: number
  text: string
  author: string
}

export function GoalQuotePins({ goalId }: { goalId: number }) {
  const { t } = useAppTranslator()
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
    onError: (err) => reportWriteFailure(err, 'failure.what.pinnedQuote'),
    mutationFn: (quoteId: number) => apiSend(`/api/goals/${goalId}/quotes`, 'POST', { quoteId }),
    onSuccess: () => {
      setChoice('')
      setPicking(false)
      void qc.invalidateQueries({ queryKey: pinsKey })
    },
  })
  const unpin = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.pinnedQuote'),
    mutationFn: (quoteId: number) => apiSend(`/api/goals/${goalId}/quotes`, 'DELETE', { quoteId }),
    onSettled: () => void qc.invalidateQueries({ queryKey: pinsKey }),
  })

  const pinned = pins.data?.quotes ?? []
  const pinnedIds = new Set(pinned.map((q) => q.id))
  const options = (library.data?.quotes ?? []).filter((q) => !pinnedIds.has(q.id))
  // A read that failed and a pin that did not save are different faults: the first is drawn as a
  // load with a retry, the second as an action that did not happen. They used to share one Callout
  // that printed whatever the server said, which is the transport's words, not a sentence.
  const writeFailure = pin.error ?? unpin.error ?? null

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
            aria-label={t('l6x.excerpts.unpinQuoteAria', { author: q.author })}
            className="shrink-0 text-faint hover:text-body [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
            disabled={unpin.isPending}
            onClick={() => unpin.mutate(q.id)}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ))}

      {pins.isError ? (
        <LocalizedLoadFailure
          error={pins.error}
          what={t('failure.what.pinnedQuotes')}
          onRetry={() => void pins.refetch()}
        />
      ) : null}

      {writeFailure ? (
        <Callout tone="danger">
          {writeFailureText(writeFailure, 'failure.what.pinnedQuotes')}
        </Callout>
      ) : null}

      {picking ? (
        <div className="space-y-2">
          {/* The picker's options are the library read. A failed read left the placeholder saying
              "Choose a quote" over an empty list, so it read as a library with nothing in it. */}
          {library.isError ? (
            <LocalizedLoadFailure
              error={library.error}
              what={t('failure.what.pinnedQuotes')}
              onRetry={() => void library.refetch()}
            />
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
          <select
            className="input min-w-0 flex-1"
            aria-label={t('l6x.excerpts.pinPickerLabel')}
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
        </div>
      ) : (
        <button type="button" className="btn-ghost text-xs" onClick={() => setPicking(true)}>
          <Pin className="me-1 inline h-3 w-3" aria-hidden /> Pin a quote
        </button>
      )}
    </div>
  )
}
