'use client'

/**
 * Deck picker for the publish wizard: one list, one choice, a filter box.
 * Reads /api/decks (name, emoji, card and due counts).
 */
import { useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { Badge, Callout, EmptyState, TextField } from '@/ui'
import type { DeckOptionView } from './types'
import { writeFailureText } from '@/lib/write-failure'
import './share-lane-catalogs'
import { useAppTranslator } from '@/lib/use-app-translator'

export function DeckPicker({
  selectedId,
  onSelect,
}: {
  selectedId: number | null
  onSelect: (deck: DeckOptionView) => void
}) {
  const { t } = useAppTranslator()
  const [decks, setDecks] = useState<DeckOptionView[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await apiGet<{ decks: DeckOptionView[] }>('/api/decks')
        if (!cancelled) setDecks(res.decks ?? [])
      } catch (err) {
        if (!cancelled) setError(writeFailureText(err, 'failure.what.change'))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const visible = useMemo(() => {
    const query = filter.trim().toLowerCase()
    const rows = decks ?? []
    return query === '' ? rows : rows.filter((d) => d.name.toLowerCase().includes(query))
  }, [decks, filter])

  if (error) return <Callout tone="warning">Could not load your decks: {error}</Callout>
  if (decks === null) return <p className="text-sm text-tertiary">Loading your decks…</p>
  if (decks.length === 0) {
    return (
      <EmptyState title="No decks yet">
        Create a deck first, then come back to share it. Cards and courses you import later can be
        shared the same way.
      </EmptyState>
    )
  }

  return (
    <div className="space-y-3">
      <TextField
        label="Find a deck"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Search by name"
      />
      <ul className="space-y-2" role="listbox" aria-label={t('l11b.share.deckPicker')}>
        {visible.map((deck) => {
          const active = deck.id === selectedId
          return (
            <li key={deck.id}>
              <button
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => onSelect(deck)}
                className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-3 text-start ${
                  active
                    ? 'border-(--ac-strong) bg-(--ac-strong)/5'
                    : 'border-neutral-200 hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-(--hub-panel-2)'
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {deck.emoji ? `${deck.emoji} ` : ''}
                    {deck.name}
                  </span>
                  <span className="block text-xs text-tertiary">
                    {deck.total} card{deck.total === 1 ? '' : 's'} · {deck.due} due now
                  </span>
                </span>
                {active && <Badge tone="accent">Selected</Badge>}
              </button>
            </li>
          )
        })}
        {visible.length === 0 && (
          <li className="text-sm text-tertiary">No deck matches that name.</li>
        )}
      </ul>
    </div>
  )
}
