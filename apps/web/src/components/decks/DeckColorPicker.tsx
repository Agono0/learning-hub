'use client'

/**
 * A deck's colour mark (spec 10.100 DCL-001, DCL-002): the palette row in deck settings.
 *
 * Eight tested colours plus none. There is no custom hex and no workspace colour policy: one author's
 * taste is every reader's contrast bug. The mark is a chip beside the name, never a row wash, and
 * nothing about study state is ever shown by colour alone.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { DECK_COLORS } from '@learning-hub/core/decks/color'
import { MotionSurface } from '@/motion/MotionSurface'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

export function DeckColorPicker({
  deckId,
  color,
  onChanged,
}: {
  deckId: number
  color: string | null
  onChanged: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [busy, setBusy] = useState<string | null>(null)

  const choose = async (next: string | null) => {
    setBusy(next ?? 'none')
    try {
      await apiSend(`/api/decks/${deckId}`, 'PATCH', { color: next })
      onChanged()
    } finally {
      setBusy(null)
    }
  }

  return (
    <MotionSurface id="decks.color" className="space-y-2">
      <span className="text-sm font-medium text-strong">{t.t('l11b.deckColor.label')}</span>
      <p className="text-xs text-secondary">{t.t('l11b.deckColor.hint')}</p>
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-pressed={!color}
          onClick={() => void choose(null)}
          className={`rounded-lg border px-2.5 py-1 text-xs ${!color ? 'border-(--ac-strong) text-strong' : 'border-(--glass-border) text-tertiary'}`}
        >
          {t.t('l11b.deckColor.none')}
        </button>
        {DECK_COLORS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={color === option.id}
            aria-label={t.t(option.nameKey)}
            disabled={busy === option.id}
            onClick={() => void choose(option.id)}
            className={`rounded-lg px-2.5 py-1 text-xs ${option.chip} ${color === option.id ? 'ring-2' : 'ring-1'}`}
          >
            {t.t(option.nameKey)}
          </button>
        ))}
      </div>
    </MotionSurface>
  )
}
