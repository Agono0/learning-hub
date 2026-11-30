'use client'

/**
 * The page menu's width control (DSG-13500): three steps and a number. It shows the saved width and
 * says nothing when offline. The page's own margin follows the document direction.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  PAGE_WIDTH_LABEL_KEY,
  PAGE_WIDTH_MAX,
  PAGE_WIDTH_MIN,
  PAGE_WIDTH_STEPS,
  activeStep,
  normalizePageWidth,
} from '@learning-hub/core/pages/page-width'
import { cx } from '@/ui/cx'

export function PageWidthControl({
  width,
  locale,
  onChange,
  saving = false,
}: {
  width: number
  locale: string
  onChange: (width: number) => void
  saving?: boolean
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const current = normalizePageWidth(width)
  const step = activeStep(current)
  const [draft, setDraft] = useState<string | null>(null)

  const commit = () => {
    if (draft === null) return
    const n = Number(draft)
    setDraft(null)
    if (Number.isFinite(n) && n !== current) onChange(normalizePageWidth(n))
  }

  return (
    <div dir={dir} data-page-width className="space-y-1.5" aria-busy={saving}>
      <div className="text-xs text-secondary">{t(PAGE_WIDTH_LABEL_KEY)}</div>
      <div className="flex items-center gap-1.5">
        <div role="radiogroup" aria-label={t(PAGE_WIDTH_LABEL_KEY)} className="flex gap-1">
          {PAGE_WIDTH_STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={step === s.id}
              onClick={() => onChange(s.width)}
              data-page-width-step={s.id}
              className={cx(
                'rounded-xl px-2 py-1 text-xs focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
                step === s.id
                  ? 'bg-neutral-900/10 text-primary dark:bg-white/10'
                  : 'text-tertiary hover:bg-neutral-900/5 dark:hover:bg-white/5',
              )}
            >
              {t(s.key)}
            </button>
          ))}
        </div>
        <input
          type="number"
          inputMode="numeric"
          min={PAGE_WIDTH_MIN}
          max={PAGE_WIDTH_MAX}
          value={draft ?? String(current)}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') setDraft(null)
          }}
          aria-label={t(PAGE_WIDTH_LABEL_KEY)}
          data-page-width-number
          className="w-16 rounded-lg border border-black/10 bg-white/70 px-1.5 py-0.5 text-xs tabular-nums focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/10 dark:bg-neutral-900/70"
        />
      </div>
    </div>
  )
}
