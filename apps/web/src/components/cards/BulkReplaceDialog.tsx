'use client'

/**
 * Find and replace across cards (spec 10.99 FNR-001, FNR-002): the dialog that shows the count and a
 * sample before anything changes, then runs the same plan in one transaction and offers the undo.
 *
 * The scope line restates the browser's own selection: the replacement never reaches a deck the
 * learner cannot see. The find text is literal, case and Arabic normalisation are two separate
 * toggles, and the refused list names the cards a cloze marker protected. It renders through
 * `MotionSurface id="cards.replace"`, registered as static: a destructive operation should be read,
 * not animated.
 */
import React, { useRef, useState } from 'react'
import { Replace } from 'lucide-react'
import { REPLACE_TEXT_FIELDS } from '@learning-hub/core/cards/find-replace'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, SelectField, TextField, useAnnounce } from '@/ui'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useModalOverlay } from '@/lib/modal-overlay'
import { FocusTrap } from '@/ui/FocusTrap'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

interface PreviewResponse {
  ok: boolean
  count: number
  sample: { cardId: number; before: string; after: string }[]
  refused: { cardId: number; reason: string }[]
  undoId?: number | null
}

export function BulkReplaceDialog({
  deckId,
  locale,
  onClose,
  onRan,
}: {
  deckId: number
  locale?: string
  onClose: () => void
  onRan: () => void
}): React.ReactElement {
  const stored = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale ?? stored)
  const [field, setField] = useState<string>(REPLACE_TEXT_FIELDS[0])
  const [find, setFind] = useState('')
  const [replacement, setReplacement] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(true)
  const [normalizeArabic, setNormalizeArabic] = useState(false)
  const [preview, setPreview] = useState<PreviewResponse | null>(null)
  const [undoId, setUndoId] = useState<number | null>(null)
  const [ranCount, setRanCount] = useState<number | null>(null)
  const [undone, setUndone] = useState(false)
  const [busy, setBusy] = useState<'preview' | 'run' | 'undo' | null>(null)
  // A bulk change lands without a page load, so the count, the undo and a failure are spoken.
  const announce = useAnnounce()

  // The dialog root: body scroll and an inert page behind it, which `FocusTrap` does not do on its
  // own (src/lib/modal-overlay.ts).
  const rootRef = useRef<HTMLElement | null>(null)
  useModalOverlay(rootRef, true)
  const [error, setError] = useState<string | null>(null)

  const body = (confirm: boolean) => ({
    deckId,
    field,
    find,
    replace: replacement,
    caseSensitive,
    normalizeArabic,
    confirm,
  })

  const ask = async () => {
    setBusy('preview')
    setError(null)
    setRanCount(null)
    setUndone(false)
    try {
      setPreview(await apiSend<PreviewResponse>('/api/cards/bulk-replace', 'POST', body(false)))
    } catch {
      setPreview(null)
      setError(t.t('l11b.replace.err'))
    } finally {
      setBusy(null)
    }
  }

  const run = async () => {
    setBusy('run')
    setError(null)
    try {
      const res = await apiSend<PreviewResponse>('/api/cards/bulk-replace', 'POST', body(true))
      setPreview(res)
      setUndoId(res.undoId ?? null)
      setRanCount(res.count)
      announce(t.t('l11b.replace.announce.ran', { count: res.count }), 'polite')
      onRan()
    } catch {
      setError(t.t('l11b.replace.err'))
      announce(t.t('l11b.replace.announce.failed'), 'assertive')
    } finally {
      setBusy(null)
    }
  }

  const undo = async () => {
    if (!undoId) return
    setBusy('undo')
    setError(null)
    try {
      await apiSend('/api/cards/bulk-replace/undo', 'POST', { undoId })
      setUndone(true)
      setRanCount(null)
      announce(t.t('l11b.replace.announce.undone'), 'polite')
      onRan()
    } catch {
      setError(t.t('l11b.replace.err.undo'))
      announce(t.t('l11b.replace.announce.undoFailed'), 'assertive')
    } finally {
      setBusy(null)
    }
  }

  return (
    <FocusTrap
      active
      onEscape={onClose}
      nodeRef={rootRef}
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
    >
      <MotionSurface id="cards.replace" className="panel w-full max-w-lg p-4 text-sm">
        {/* The dialog semantics sit on the inner panel: MotionSurface takes only its surface id,
            children and className, so a role passed to it would be dropped silently. */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.t('l11b.replace.title')}
          className="space-y-3"
        >
          <div className="flex items-center gap-2">
            <Replace className="h-4 w-4" aria-hidden />
            <h2 className="text-base font-semibold">{t.t('l11b.replace.title')}</h2>
          </div>
          <p className="text-xs text-tertiary">{t.t('l11b.replace.scope')}</p>
          <p className="text-xs text-tertiary">{t.t('l11b.replace.literal')}</p>

          <SelectField
            label={t.t('l11b.replace.field')}
            value={field}
            onChange={(e) => {
              setField(e.target.value)
              setPreview(null)
            }}
          >
            {REPLACE_TEXT_FIELDS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </SelectField>

          <div className="grid gap-2 sm:grid-cols-2">
            <TextField
              label={t.t('l11b.replace.find')}
              value={find}
              onChange={(e) => {
                setFind(e.target.value)
                setPreview(null)
              }}
            />
            <TextField
              label={t.t('l11b.replace.replace')}
              value={replacement}
              onChange={(e) => {
                setReplacement(e.target.value)
                setPreview(null)
              }}
            />
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={caseSensitive}
                onChange={(e) => {
                  setCaseSensitive(e.target.checked)
                  setPreview(null)
                }}
              />
              {t.t('l11b.replace.case')}
            </label>
            <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={normalizeArabic}
                onChange={(e) => {
                  setNormalizeArabic(e.target.checked)
                  setPreview(null)
                }}
              />
              {t.t('l11b.replace.arabic')}
            </label>
          </div>

          <p className="text-xs text-tertiary">{t.t('l11b.replace.untouched')}</p>

          {preview ? (
            <div className="panel space-y-2 p-3">
              <p className="text-sm font-semibold">
                {t.t('l11b.replace.matches', { count: preview.count })}
              </p>
              <p className="text-xs text-tertiary">
                {t.t('l11b.replace.refused', { count: preview.refused.length })}
              </p>
              {preview.refused.length > 0 ? (
                <p className="text-xs text-secondary">{t.t('l11b.replace.refusedCloze')}</p>
              ) : null}
              {preview.sample.length > 0 ? (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-secondary">
                    {t.t('l11b.replace.sample')}
                  </span>
                  {preview.sample.map((match) => (
                    <div key={match.cardId} className="text-xs">
                      <span className="text-tertiary line-through" dir="auto">
                        {match.before}
                      </span>{' '}
                      <span dir="auto">{match.after}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {ranCount !== null ? (
            <p className="text-sm text-secondary">{t.t('l11b.replace.ran', { count: ranCount })}</p>
          ) : null}
          {undone ? <p className="text-sm text-secondary">{t.t('l11b.replace.undone')}</p> : null}
          {error ? (
            <p dir="auto" role="alert" className="text-sm text-secondary">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              {t.t('l11b.replace.close')}
            </Button>
            <Button variant="secondary" onClick={() => void ask()} loading={busy === 'preview'}>
              {t.t('l11b.replace.preview')}
            </Button>
            {preview && preview.count > 0 && ranCount === null ? (
              <Button variant="primary" onClick={() => void run()} loading={busy === 'run'}>
                {t.t('l11b.replace.run', { count: preview.count })}
              </Button>
            ) : null}
            {undoId ? (
              <Button variant="ghost" onClick={() => void undo()} loading={busy === 'undo'}>
                {t.t('l11b.replace.undo')}
              </Button>
            ) : null}
          </div>
        </div>
      </MotionSurface>
    </FocusTrap>
  )
}
