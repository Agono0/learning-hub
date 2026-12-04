'use client'
import React, { useState } from 'react'
import { apiSend } from '@/lib/transport'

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
  const [cardId, setCardId] = useState(h.cardId ? String(h.cardId) : '')
  const [note, setNote] = useState(h.note ?? '')
  const [error, setError] = useState('')
  async function save(patch: { cardId?: number | null; note?: string | null }) {
    setError('')
    try {
      await apiSend('/api/reading/highlights', 'PATCH', { id: h.id, ...patch })
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save')
    }
  }
  const parsed = /^\d+$/.test(cardId.trim()) ? Number(cardId) : null
  return (
    <div className="mb-3 ms-4 flex flex-wrap items-center gap-2 text-xs">
      <input
        dir="auto"
        aria-label="Highlight note"
        className={`${field} flex-1`}
        value={note}
        placeholder="Note"
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => note !== (h.note ?? '') && void save({ note: note.trim() || null })}
      />
      <input
        inputMode="numeric"
        aria-label="Linked card number"
        className={`${field} w-28`}
        value={cardId}
        placeholder="Card #"
        onChange={(e) => setCardId(e.target.value)}
      />
      <button
        className={field}
        disabled={parsed === null || parsed === h.cardId}
        onClick={() => void save({ cardId: parsed })}
      >
        Link card
      </button>
      {h.cardId ? (
        <button
          className={field}
          onClick={() => {
            setCardId('')
            void save({ cardId: null })
          }}
        >
          Unlink card {h.cardId}
        </button>
      ) : null}
      {error && (
        <span dir="auto" role="alert" className="text-rose-600">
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
      setError(e instanceof Error ? e.message : 'Could not add the highlight')
    }
  }
  return (
    <div className="mt-3 border-t pt-3">
      <div className="label mb-2">Add a highlight by hand</div>
      <textarea
        dir="auto"
        aria-label="Highlight text"
        rows={2}
        className={`${field} w-full`}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="my-2 flex flex-wrap gap-2">
        <input
          dir="auto"
          aria-label="New highlight note"
          className={`${field} flex-1`}
          value={note}
          placeholder="Note (optional)"
          onChange={(e) => setNote(e.target.value)}
        />
        <input
          inputMode="numeric"
          aria-label="New highlight card number"
          className={`${field} w-28`}
          value={cardId}
          placeholder="Card # (optional)"
          onChange={(e) => setCardId(e.target.value)}
        />
        <button className={field} disabled={!text.trim() || !cardOk} onClick={() => void add()}>
          Add highlight
        </button>
      </div>
      {error && (
        <p dir="auto" role="alert" className="text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  )
}
