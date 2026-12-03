'use client'

/**
 * Resetting a deck's settings (spec 10.101 RSD-001): the action in deck settings and the confirm
 * that lists every differing value with both sides before anything moves.
 *
 * The list is the point. "Reset" next to a deck full of progress is a terrifying word, so the sheet
 * says what changes, says that cards and notes are untouched, and keeps the undo for the same short
 * window the API allows. A deck already on the defaults says so instead of offering a no-op.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface SettingChange {
  key: string
  current: unknown
  next: unknown
}

const show = (value: unknown) => (value === null || value === undefined ? '\u2014' : String(value))

export function DeckResetSettings({
  deckId,
  onChanged,
}: {
  deckId: number
  onChanged: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [changes, setChanges] = useState<SettingChange[] | null>(null)
  const [nothingToDo, setNothingToDo] = useState(false)
  const [undone, setUndone] = useState(false)
  const [busy, setBusy] = useState(false)

  const reset = async () => {
    setBusy(true)
    setUndone(false)
    try {
      const res = await apiSend<{ changesNothing?: boolean; changes?: SettingChange[] }>(
        `/api/decks/${deckId}/reset-settings`,
        'POST',
        {},
      )
      setChanges(res.changes ?? [])
      setNothingToDo(Boolean(res.changesNothing))
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  const undo = async () => {
    setBusy(true)
    try {
      await apiSend(`/api/decks/${deckId}/reset-settings/undo`, 'POST', {})
      setChanges(null)
      setNothingToDo(false)
      setUndone(true)
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionSurface id="decks.reset" className="space-y-2">
      <span className="text-sm font-medium text-strong">{t.t('l11b.reset.label')}</span>
      <p className="text-xs text-secondary">{t.t('l11b.reset.hint')}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => void reset()}
        className="rounded-lg border border-(--glass-border) px-3 py-1 text-xs text-tertiary"
      >
        {t.t('l11b.reset.label')}
      </button>
      {nothingToDo ? <p className="text-xs text-tertiary">{t.t('l11b.reset.same')}</p> : null}
      {changes && changes.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-strong">
            {t.t('l11b.reset.changed', { count: changes.length })}
          </p>
          <ul className="space-y-0.5 text-xs text-secondary">
            {changes.map((change) => (
              <li key={change.key}>
                {t.t('l11b.reset.row', {
                  field: change.key,
                  current: show(change.current),
                  next: show(change.next),
                })}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={busy}
            onClick={() => void undo()}
            className="rounded-lg border border-(--glass-border) px-3 py-1 text-xs text-tertiary"
          >
            {t.t('l11b.reset.undo')}
          </button>
        </div>
      ) : null}
      {undone ? (
        <p className="text-xs text-status-success-text">{t.t('l11b.reset.undone')}</p>
      ) : null}
    </MotionSurface>
  )
}
