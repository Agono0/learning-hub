'use client'

/**
 * A card reference inside a page (KNW-320, spec 05.13).
 *
 * The block holds a card id and nothing else that matters, so a card renamed or edited keeps its
 * reference and the page can never drift from the card. The front text comes from
 * `core/knowledge-graph/entity-links.ts` `cardReference`, which is the same rule the card side panel
 * uses: the author's display text wins, the card's own front is the tooltip, a removed card reads as
 * removed instead of vanishing.
 *
 * The picker searches the card browser read, so nobody types an id. It is self-contained: the only
 * thing the editor gives it is the workspace and the props write-back.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { cardPreviewText } from '@learning-hub/core/cards-text'
import { cardReference } from '@learning-hub/core/knowledge-graph/entity-links'
import type { BlockProps } from '@learning-hub/core/blocks/index'
import { apiGet } from '@/lib/transport'
import { currentAppLocale } from '@/lib/app-locale'

type Locale = 'en' | 'ar'

/** The whole front is read, so the tooltip shows it all; cardReference cuts what is displayed. */
const FRONT_READ_LIMIT = 2000

const COPY: Record<Locale, Record<string, string>> = {
  en: {
    pick: 'Choose a card',
    search: 'Search cards',
    searching: 'Searching',
    noResults: 'No card matches that.',
    change: 'Change card',
    cancel: 'Cancel',
    removed: 'The card this page pointed at is gone.',
    reference: 'Card reference',
    failed: 'The card could not be read.',
  },
  ar: {
    pick: 'اختر بطاقة',
    search: 'ابحث في البطاقات',
    searching: 'جارٍ البحث',
    noResults: 'لا توجد بطاقة تطابق هذا.',
    change: 'غيّر البطاقة',
    cancel: 'إلغاء',
    removed: 'البطاقة التي كانت تشير إليها هذه الصفحة لم تعد موجودة.',
    reference: 'إشارة إلى بطاقة',
    failed: 'تعذّرت قراءة البطاقة.',
  },
}

interface CardRow {
  id: number
  type: string
  content?: unknown
}

interface Candidate {
  id: number
  preview?: string
  front?: string
}

export interface CardEmbedBlockProps {
  workspaceId: string
  props: BlockProps
  onChange: (next: BlockProps) => void
}

export function CardEmbedBlock({ workspaceId, props, onChange }: CardEmbedBlockProps) {
  const locale: Locale = currentAppLocale() === 'ar' ? 'ar' : 'en'
  const s = COPY[locale]
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  const raw = props as { cardId?: unknown; displayText?: unknown }
  const cardId = typeof raw.cardId === 'string' ? raw.cardId.trim() : ''
  const displayText = typeof raw.displayText === 'string' ? raw.displayText : undefined
  const [card, setCard] = useState<CardRow | null>(null)
  const [gone, setGone] = useState(false)
  const [failed, setFailed] = useState(false)
  const [picking, setPicking] = useState(cardId === '')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Candidate[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (cardId === '') {
      setCard(null)
      setGone(false)
      return
    }
    let live = true
    setFailed(false)
    void apiGet<{ card: CardRow }>(`/api/cards/${encodeURIComponent(cardId)}`)
      .then((body) => {
        if (!live) return
        setCard(body.card)
        setGone(false)
      })
      .catch(() => {
        if (!live) return
        setCard(null)
        setGone(true)
      })
    return () => {
      live = false
    }
  }, [cardId])

  const search = useCallback(async () => {
    const q = query.trim()
    if (q === '') return
    setBusy(true)
    setFailed(false)
    try {
      const body = await apiGet<{ cards: Candidate[] }>(
        `/api/cards/browser?search=${encodeURIComponent(q)}`,
      )
      setResults(body.cards.slice(0, 20))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [query])

  const choose = useCallback(
    (id: number) => {
      onChange({ ...props, cardId: String(id), displayText: undefined })
      setPicking(false)
      setResults([])
      setQuery('')
    },
    [onChange, props],
  )

  if (picking) {
    return (
      <div dir={dir} className="space-y-2 rounded-md border p-3">
        <p className="text-sm font-medium">{s.pick}</p>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void search()
          }}
        >
          <input
            type="search"
            value={query}
            dir={dir}
            aria-label={s.search}
            placeholder={s.search}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 grow rounded-md border px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="min-h-10 rounded-md border px-3 text-sm"
            disabled={busy || query.trim() === ''}
          >
            {busy ? s.searching : s.search}
          </button>
          {cardId !== '' ? (
            <button
              type="button"
              className="min-h-10 rounded-md border px-3 text-sm"
              onClick={() => {
                setPicking(false)
                setResults([])
                setQuery('')
                setFailed(false)
              }}
            >
              {s.cancel}
            </button>
          ) : null}
        </form>
        {failed ? (
          <p role="alert" className="text-sm break-words">
            {s.failed}
          </p>
        ) : null}
        {results.length === 0 && !busy && query.trim() !== '' ? (
          <p className="text-sm text-secondary break-words">{s.noResults}</p>
        ) : (
          <ul className="space-y-1">
            {results.map((candidate) => (
              <li key={candidate.id}>
                <button
                  type="button"
                  className="w-full rounded-md border px-3 py-2 text-start text-sm break-words"
                  onClick={() => choose(candidate.id)}
                >
                  {candidate.preview ?? candidate.front ?? String(candidate.id)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const view = cardReference(
    card === null
      ? null
      : { front: cardPreviewText(card.type, card.content, FRONT_READ_LIMIT) ?? `Card #${card.id}` },
    displayText,
  )

  return (
    <div dir={dir} className="space-y-2 rounded-md border p-3" data-testid="card-embed">
      {view.kind === 'live' ? (
        <p className="text-sm break-words" title={view.tooltip}>
          {view.front}
        </p>
      ) : (
        <p className="text-sm text-secondary break-words">{s.removed}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-9 rounded-md border px-3 text-sm"
          onClick={() => {
            setPicking(true)
            setResults([])
            setQuery('')
          }}
        >
          {s.change}
        </button>
      </div>
      <p className="text-xs text-secondary">{s.reference}</p>
    </div>
  )
}
