'use client'

/**
 * A deck's export permission in deck settings (spec 10.104 PRK-002, mirroring spec 38).
 *
 * One switch, off only when the deck came from a channel that forbids re-export. The same answer
 * gates the share envelope and the printed sheet, so the switch says what it does: while it is off
 * this deck cannot leave as a file and will not print as a sheet to pass on.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

export function DeckExportToggle({
  deckId,
  exportable,
  onChanged,
}: {
  deckId: number
  exportable: boolean
  onChanged: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [busy, setBusy] = useState(false)

  const toggle = async () => {
    setBusy(true)
    try {
      await apiSend(`/api/decks/${deckId}`, 'PATCH', { exportable: !exportable })
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  return (
    <MotionSurface id="decks.export" className="space-y-2">
      <span className="text-sm font-medium text-strong">{t.t('l11b.export.label')}</span>
      <p className="text-xs text-secondary">{t.t('l11b.export.hint')}</p>
      <button
        type="button"
        role="switch"
        aria-checked={exportable}
        disabled={busy}
        onClick={() => void toggle()}
        className={`rounded-lg border px-3 py-1 text-xs ${exportable ? 'border-(--ac-strong) text-strong' : 'border-(--glass-border) text-tertiary'}`}
      >
        {exportable ? t.t('l11b.export.allowed') : t.t('l11b.export.refused')}
      </button>
    </MotionSurface>
  )
}
