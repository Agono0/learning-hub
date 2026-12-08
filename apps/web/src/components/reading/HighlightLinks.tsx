'use client'
import React, { useState } from 'react'
import { apiSend } from '@/lib/transport'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { readingErrorMessage } from '@/components/reading/reading-errors'

export interface LinkableHighlight {
  id: number
  text: string
  note?: string | null
  cardId?: number | null
}

const field =
  'min-h-11 rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-600'

/** Note and card link controls for one highlight (highlights.note / highlights.card_id). */
export function HighlightLinkRow({
  h,
  onChanged,
}: {
  h: LinkableHighlight
  onChanged: () => void
}) {
  const { t } = useReadingTranslator()
  const [cardId, setCardId] = useState(h.cardId ? String(h.cardId) : '')
  const [note, setNote] = useState(h.note ?? '')
  const [error, setError] = useState('')
  async function save(patch: { cardId?: number | null; note?: string | null }) {
    setError('')
    try {
      await apiSend('/api/reading/highlights', 'PATCH', { id: h.id, ...patch })
      onChanged()
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlSaveFail'))
    }
  }
  const parsed = /^\d+$/.test(cardId.trim()) ? Number(cardId) : null
  return (
    <div className="mb-3 ms-4 flex flex-wrap items-center gap-2 text-xs">
      <input
        dir="auto"
        aria-label={t('l6.hlinks.note')}
        className={`${field} flex-1`}
        value={note}
        placeholder={t('l6.hlinks.notePlaceholder')}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (h.note ?? '') && void save({ note: note.trim() || null })}
      />
      <input
        inputMode="numeric"
        aria-label={t('l6.hlinks.cardNumber')}
        className={`${field} w-28`}
        value={cardId}
        placeholder={t('l6.hlinks.cardPlaceholder')}
        onChange={(e) => setCardId(e.target.value)}
      />
      <button
        className={field}
        disabled={parsed === null || parsed === h.cardId}
        onClick={() => void save({ cardId: parsed })}
      >
        {t('s5rv5y.link.link')}
      </button>
      {h.cardId ? (
        <button
          className={field}
          onClick={() => {
            setCardId('')
            void save({ cardId: null })
          }}
        >
          {t('s5rv5y.link.unlink', { id: h.cardId })}
        </button>
      ) : null}
      {error && (
        <span dir="auto" role="alert" className="text-danger-text">
          {error}
        </span>
      )}
    </div>
  )
}

/** Add one highlight by hand to a source, with an optional note and card link. */
export function ManualHighlightForm({
  sourceId,
  onAdded,
}: {
  sourceId: number
  onAdded: () => void
}) {
  const { t } = useReadingTranslator()
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [cardId, setCardId] = useState('')
  const [error, setError] = useState('')
  const cardOk = cardId.trim() === '' || /^\d+$/.test(cardId.trim())
  async function add() {
    setError('')
    try {
      await apiSend('/api/reading/highlights', 'POST', {
        sourceId,
        manual: {
          text,
          note: note.trim() || null,
          cardId: cardId.trim() ? Number(cardId) : null,
        },
      })
      setText('')
      setNote('')
      setCardId('')
      onAdded()
    } catch (e) {
      setError(readingErrorMessage(e, t, 'l6.rcopy.hlAddFail'))
    }
  }
  return (
    <div className="mt-3 border-t pt-3">
      <div className="label mb-2">{t('s5rv5y.link.manualTitle')}</div>
      <textarea
        dir="auto"
        aria-label={t('l6.hlinks.text')}
        rows={2}
        className={`${field} w-full`}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="my-2 flex flex-wrap gap-2">
        <input
          dir="auto"
          aria-label={t('l6.hlinks.newNote')}
          className={`${field} flex-1`}
          value={note}
          placeholder={t('l6.hlinks.noteOptional')}
          onChange={(e) => setNote(e.target.value)}
        />
        <input
          inputMode="numeric"
          aria-label={t('l6.hlinks.newCardNumber')}
          className={`${field} w-28`}
          value={cardId}
          placeholder={t('l6.hlinks.cardOptional')}
          onChange={(e) => setCardId(e.target.value)}
        />
        <button className={field} disabled={!text.trim() || !cardOk} onClick={() => void add()}>
          {t('s5rv5y.link.addHighlight')}
        </button>
      </div>
      {error && (
        <p dir="auto" role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}
