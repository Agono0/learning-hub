'use client'

/**
 * Deck picker for the publish wizard: one list, one choice, a filter box.
 * Reads /api/decks (name, emoji, card and due counts).
 */
import { useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/transport'
import { Badge, EmptyState, TextField } from '@/ui'
import type { DeckOptionView } from './types'
import { LoadFailure } from '@/ui/LoadFailure'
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
  // The read's error, kept as it arrived: this surface only ever reads, and a failed read was
  // being described with a write's sentence and no way to try again (#3953).
  const [error, setError] = useState<unknown>(null)
  const [reload, setReload] = useState(0)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    // The retry counter is the trigger, not a value the read uses. Reading it here is what makes
    // `reload` a dependency the effect actually has, which is the shape the other retry effects in
    // the app use (Bookmarks, CollectionsIndex); without it the dependency list names a variable the
    // effect never reads and `check:hooks` refuses the tree (#3953).
    void reload
    let cancelled = false
    void (async () => {
      try {
        const res = await apiGet<{ decks: DeckOptionView[] }>('/api/decks')
        if (!cancelled) {
          setDecks(res.decks ?? [])
          // A retry that succeeds has to take the notice down with it.
          setError(null)
        }
      } catch (err) {
        if (!cancelled) setError(err)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  const visible = useMemo(() => {
    const query = filter.trim().toLowerCase()
    const rows = decks ?? []
    return query === '' ? rows : rows.filter((d) => d.name.toLowerCase().includes(query))
  }, [decks, filter])

  if (error !== null)
    return (
      <LoadFailure
        error={error}
        what="failure.what.decks"
        onRetry={() => setReload((n) => n + 1)}
      />
    )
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
