'use client'

/**
 * A personal note on a card (spec 10.47, PNT-001 to PNT-003): the field in the editor, the small mark
 * a card list shows, and the after-answer disclosure in review.
 *
 * The note is the learner's margin. It is never part of the question or the answer, so the disclosure
 * only exists once the card has been revealed, and the editor says plainly that a share never carries
 * it. Everything here renders through `MotionSurface id="cards.note"`, which is registered as a static
 * surface: text someone is writing should not move.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { StickyNote } from 'lucide-react'
import { NOTE_MAX_LENGTH, noteLengthLeft, normalizeNote } from '@learning-hub/core/cards/note'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, TextArea } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

interface NoteResponse {
  ok: boolean
  cardId: number
  note: string | null
}

/** The stored note for a card, loaded once per surface. */
function useCardNote(cardId: number | null | undefined, locale: string) {
  const t = useAppTranslator(locale)
  const [note, setNote] = useState<string | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')

  useEffect(() => {
    if (!cardId) return
    let live = true
    void (async () => {
      try {
        const res = await apiGet<NoteResponse>(`/api/cards/${cardId}/note`)
        if (!live) return
        setNote(res.note ?? null)
        setState('ok')
      } catch {
        if (live) setState('error')
      }
    })()
    return () => {
      live = false
    }
  }, [cardId])

  return { t, note, setNote, state }
}

/** The note field: edit, save, or clear the margin on one card. */
export function CardNoteEditor({
  cardId,
  locale,
}: {
  cardId: number
  locale?: string
}): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const { t, note, setNote, state } = useCardNote(cardId, locale ?? stored ?? 'en')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState<'saved' | 'cleared' | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)

  useEffect(() => {
    setDraft(note ?? '')
  }, [note])

  const save = useCallback(
    async (value: string) => {
      const plan = normalizeNote(value)
      if (!plan.ok) {
        setRefusal(t.t('l11b.note.tooLong', { max: NOTE_MAX_LENGTH }))
        return
      }
      setRefusal(null)
      setBusy(true)
      try {
        const res = await apiSend<NoteResponse & { cleared: boolean }>(
          `/api/cards/${cardId}/note`,
          'PUT',
          { note: plan.note },
        )
        setNote(res.note ?? null)
        setSaved(res.cleared ? 'cleared' : 'saved')
      } catch {
        setRefusal(t.t('l11b.note.err.save'))
      } finally {
        setBusy(false)
      }
    },
    [cardId, setNote, t],
  )

  const left = noteLengthLeft(draft)

  return (
    <MotionSurface
      id="cards.note"
      className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
          <StickyNote className="h-3.5 w-3.5" aria-hidden /> {t.t('l11b.note.field')}
        </span>
        <span className="text-xs text-faint" aria-live="polite">
          {t.t('l11b.note.left', { count: left })}
        </span>
      </div>
      {state === 'error' ? (
        <p role="alert" className="text-xs text-secondary">
          {t.t('l11b.note.err.load')}
        </p>
      ) : (
        <>
          <TextArea
            label={t.t('l11b.note.field')}
            placeholder={t.t('l11b.note.placeholder')}
            value={draft}
            rows={3}
            maxLength={NOTE_MAX_LENGTH * 2}
            onChange={(e) => {
              setDraft(e.target.value)
              setSaved(null)
            }}
          />
          <p className="text-xs text-tertiary">{t.t('l11b.note.hint')}</p>
          {refusal ? (
            <p role="alert" className="text-xs text-secondary">
              {refusal}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void save(draft)} loading={busy} disabled={left < 0}>
              {t.t('l11b.note.save')}
            </Button>
            {note ? (
              <Button variant="ghost" onClick={() => void save('')} loading={busy}>
                {t.t('l11b.note.clear')}
              </Button>
            ) : null}
            {saved ? (
              <span className="text-xs text-tertiary" role="status">
                {saved === 'cleared' ? t.t('l11b.note.cleared') : t.t('l11b.note.saved')}
              </span>
            ) : null}
          </div>
        </>
      )}
    </MotionSurface>
  )
}

/** The small mark a card list shows, so a note is discoverable without being loud (PNT-001.3). */
export function CardNoteMark({
  has,
  locale,
}: {
  has: boolean
  locale?: string
}): React.ReactElement | null {
  const stored = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale ?? stored ?? 'en')
  if (!has) return null
  return (
    <span
      className="inline-flex items-center gap-1 rounded bg-amber-100/70 px-1.5 py-0.5 text-xs text-status-warning-text dark:bg-amber-400/15 dark:text-amber-300"
      title={t.t('l11b.note.mark')}
    >
      <StickyNote className="h-3 w-3" aria-hidden />
      <span className="sr-only">{t.t('l11b.note.mark')}</span>
    </span>
  )
}

/**
 * The after-answer disclosure (PNT-001.2). Mount this only once the card is revealed: in the question
 * phase the note must not exist on the page at all, so the caller gates on `revealed` and this
 * component refuses to fetch before it is allowed to show anything.
 */
export function CardNoteDisclosure({
  cardId,
  locale,
}: {
  cardId: number
  locale?: string
}): React.ReactElement | null {
  const stored = useStoredSetting<string>('language.locale')
  const { t, note, state } = useCardNote(cardId, locale ?? stored ?? 'en')
  const [open, setOpen] = useState(false)
  if (state !== 'ok' || !note) return null
  return (
    <div className="rounded-xl border border-neutral-200 px-3 py-2 dark:border-(--hub-border)">
      <Button variant="ghost" className="px-1 py-0.5 text-xs" onClick={() => setOpen(!open)}>
        <StickyNote className="h-3.5 w-3.5" aria-hidden />
        {open ? t.t('l11b.note.hide') : t.t('l11b.note.show')}
      </Button>
      {open ? (
        <p dir="auto" className="mt-1 whitespace-pre-wrap text-sm text-secondary">
          {note}
        </p>
      ) : null}
    </div>
  )
}
