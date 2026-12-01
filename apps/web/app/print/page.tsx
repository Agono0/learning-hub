'use client'

/**
 * Print view (spec 10.104 PRK-001): a deck's cards as a clean sheet, front and back, with a quiet
 * header line and nothing else. No navigation, no account chrome, no tracking: paper has no use for
 * any of them.
 *
 * Two layouts: `pairs` puts each card's front and back side by side, `duplex` prints every front then
 * every back in the same order so a stack can be cut and matched. Each card keeps its own direction,
 * so an Arabic card prints right to left inside a left-to-right page, and audio prints as a small
 * mark with its caption because paper cannot play it.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  duplexStacks,
  isPrintLayout,
  printCard,
  printHeader,
  type PrintCard,
  type PrintLayout,
} from '@learning-hub/core/cards/print'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface CardRow {
  id: number
  type: string
  content: unknown
}

function Face({ face }: { face: PrintCard['front'] }) {
  return (
    <div className="min-w-0 break-words" dir="auto">
      {face.image ? <img src={face.image} alt="" className="max-h-40 max-w-full" /> : null}
      {face.text ? <span className="whitespace-pre-wrap">{face.text}</span> : null}
      {face.audio ? (
        <span className="ms-1 text-xs text-neutral-500">♪ {face.audio.split('/').pop()}</span>
      ) : null}
    </div>
  )
}

function SheetCell({ face }: { face: PrintCard['front'] }) {
  return (
    <div className="break-inside-avoid border border-neutral-300 p-2 text-sm">
      <Face face={face} />
    </div>
  )
}

export default function PrintPage() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [cards, setCards] = useState<CardRow[] | null>(null)
  const [deckName, setDeckName] = useState<string | null>(null)
  const [layout, setLayout] = useState<PrintLayout>('pairs')
  const [error, setError] = useState<string | null>(null)
  const [refused, setRefused] = useState(false)

  const params = useMemo(
    () =>
      typeof window === 'undefined'
        ? new URLSearchParams()
        : new URLSearchParams(window.location.search),
    [],
  )
  const deckId = params.get('deckId')
  const tags = params.get('tags')
  const state = params.get('state')
  const requested = params.get('layout')

  useEffect(() => {
    if (isPrintLayout(requested)) setLayout(requested)
  }, [requested])

  useEffect(() => {
    const load = async () => {
      try {
        const query: Record<string, string> = { limit: '500' }
        if (deckId) query.deckId = deckId
        if (tags) query.tags = tags
        if (state) query.state = state
        const res = await apiGet<{ cards: CardRow[] }>('/api/cards', query)
        setCards(res.cards)
        if (deckId) {
          const decksRes = await apiGet<{
            decks: { id: number; name: string; exportable?: boolean | null }[]
          }>('/api/decks')
          const found = decksRes.decks.find((deck) => String(deck.id) === deckId)
          setDeckName(found?.name ?? null)
          // PRK-002: a deck that may not be exported does not print as a sheet either.
          setRefused(found?.exportable === false)
        }
      } catch {
        setError(t.t('l11b.print.err'))
      }
    }
    void load()
  }, [deckId, tags, state, t])

  if (error) {
    return <p className="p-6 text-sm text-neutral-700">{error}</p>
  }
  if (refused) {
    return (
      <p className="mx-auto max-w-2xl p-6 text-sm text-neutral-700">{t.t('l11b.print.refused')}</p>
    )
  }
  if (!cards) return null

  const printed = cards.map(printCard)
  const header = printHeader({
    deckName,
    filter: tags ?? (state ? `state ${state}` : null),
    count: printed.length,
    date: new Date().toISOString().slice(0, 10),
  })
  const duplex = duplexStacks(printed)

  return (
    <div className="mx-auto max-w-4xl p-4 text-neutral-900 print:p-0">
      {/* The header line is the only thing on the sheet that is not a card (PRK-001.5). */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-300 pb-1 text-xs text-neutral-600">
        <span>{header.map((part) => t.t(part.key, part.values)).join(' · ')}</span>
        <span className="flex gap-2 print:hidden">
          <button
            type="button"
            aria-pressed={layout === 'pairs'}
            className={`rounded border px-2 py-1 ${layout === 'pairs' ? 'border-neutral-900' : 'border-neutral-300'}`}
            onClick={() => setLayout('pairs')}
          >
            {t.t('l11b.print.layout.pairs')}
          </button>
          <button
            type="button"
            aria-pressed={layout === 'duplex'}
            className={`rounded border px-2 py-1 ${layout === 'duplex' ? 'border-neutral-900' : 'border-neutral-300'}`}
            onClick={() => setLayout('duplex')}
          >
            {t.t('l11b.print.layout.duplex')}
          </button>
          <button type="button" className="rounded border px-2 py-1" onClick={() => window.print()}>
            {t.t('l11b.print.print')}
          </button>
        </span>
      </div>

      {printed.length === 0 ? (
        <p className="text-sm text-neutral-700">{t.t('l11b.print.empty')}</p>
      ) : layout === 'pairs' ? (
        <div className="grid grid-cols-2 gap-2">
          {printed.map((card) => (
            <React.Fragment key={card.id}>
              <SheetCell face={card.front} />
              <SheetCell face={card.back} />
            </React.Fragment>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {duplex.fronts.map((card) => (
              <SheetCell key={`f-${card.id}`} face={card.front} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 break-before-page">
            {duplex.backs.map((card) => (
              <SheetCell key={`b-${card.id}`} face={card.back} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
