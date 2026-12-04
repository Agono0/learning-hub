'use client'

/**
 * The flashcard block (spec 02, BLK-246): a deck of front and back cards in one block's props. Each
 * card keeps its id through every edit, move and archive, so review history kept elsewhere stays
 * attached. Archive takes a card out of review without deleting it; delete drops it.
 */

import React, { useEffect, useRef, useState } from 'react'
import { Archive, ArchiveRestore, Plus, Trash2 } from 'lucide-react'
import {
  addCard,
  archiveCard,
  newBlockId,
  readCards,
  removeCard,
  reviewable,
  updateCard,
  type Flashcard,
} from '@learning-hub/core/blocks/index'
import '../pages-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

export function FlashcardBlock({
  props,
  t,
  onChange,
  registerFocus,
}: {
  props: unknown
  t: T
  onChange: (cards: Flashcard[]) => void
  registerFocus?: (el: HTMLElement | null) => void
}) {
  const [cards, setCards] = useState<Flashcard[]>(() => readCards(props))
  const saved = useRef(JSON.stringify(readCards(props)))

  useEffect(() => {
    const incoming = readCards(props)
    const key = JSON.stringify(incoming)
    if (key !== saved.current) {
      saved.current = key
      setCards(incoming)
    }
  }, [props])

  const push = (next: Flashcard[]) => {
    setCards(next)
    saved.current = JSON.stringify(next)
    onChange(next)
  }
  const commitIfChanged = () => {
    const key = JSON.stringify(cards)
    if (key === saved.current) return
    saved.current = key
    onChange(cards)
  }

  const button =
    'inline-flex items-center gap-1 rounded border border-neutral-200 px-2 py-1 text-xs hover:bg-neutral-100 dark:border-(--hub-border) dark:hover:bg-neutral-800'
  const field =
    'w-full resize-none rounded border border-neutral-200 bg-transparent px-2 py-1.5 text-sm outline-none focus:border-indigo-400 dark:border-(--hub-border)'
  const ready = reviewable(cards).length

  return (
    <div
      ref={registerFocus}
      tabIndex={-1}
      role="group"
      aria-label={t('editor.block.cards.label')}
      className="min-w-0 flex-1 space-y-2"
    >
      {cards.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t('editor.block.cards.empty')}
        </p>
      ) : (
        <ul className="space-y-2">
          {cards.map((card, i) => (
            <li
              key={card.id}
              className={`rounded-lg border border-neutral-200 p-2 dark:border-(--hub-border) ${
                card.archived ? 'opacity-60' : ''
              }`}
            >
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block text-xs text-neutral-500 dark:text-neutral-400">
                  {t('editor.block.cards.front')}
                  <textarea
                    dir="auto"
                    rows={2}
                    value={card.front}
                    aria-label={`${t('editor.block.cards.front')} ${i + 1}`}
                    className={field}
                    onChange={(e) =>
                      setCards((prev) => updateCard(prev, card.id, { front: e.target.value }))
                    }
                    onBlur={commitIfChanged}
                  />
                </label>
                <label className="block text-xs text-neutral-500 dark:text-neutral-400">
                  {t('editor.block.cards.back')}
                  <textarea
                    dir="auto"
                    rows={2}
                    value={card.back}
                    aria-label={`${t('editor.block.cards.back')} ${i + 1}`}
                    className={field}
                    onChange={(e) =>
                      setCards((prev) => updateCard(prev, card.id, { back: e.target.value }))
                    }
                    onBlur={commitIfChanged}
                  />
                </label>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  className={button}
                  onClick={() => push(archiveCard(cards, card.id, card.archived !== true))}
                >
                  {card.archived ? (
                    <ArchiveRestore size={12} aria-hidden />
                  ) : (
                    <Archive size={12} aria-hidden />
                  )}
                  {card.archived
                    ? t('editor.block.cards.restore')
                    : t('editor.block.cards.archive')}
                </button>
                <button
                  type="button"
                  className={button}
                  onClick={() => push(removeCard(cards, card.id))}
                >
                  <Trash2 size={12} aria-hidden /> {t('editor.block.cards.remove')}
                </button>
                {card.archived ? (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('editor.block.cards.archived')}
                  </span>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={button}
          onClick={() => push(addCard(cards, { id: newBlockId() }))}
        >
          <Plus size={12} aria-hidden /> {t('editor.block.cards.add')}
        </button>
        {cards.length > 0 ? (
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('editor.block.cards.count', { count: ready })}
          </span>
        ) : null}
      </div>
    </div>
  )
}
