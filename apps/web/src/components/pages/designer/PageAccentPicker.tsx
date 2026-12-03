'use client'

/**
 * A page's accent, chosen from the app's own steps (DSG-13200). Five swatches and a way to have
 * none; a swatch shows the colour the page will actually paint, so a step that does not read on the
 * page's surface shows the app's pair instead, without a warning and without changing what the page
 * stored. The chosen step is written back as the token name, never as a colour.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PAGE_ACCENT_STEPS, pageAccent, type AccentStep } from '@learning-hub/core/pages/accent'
import { useStoredSetting } from '@/lib/settings-store'
import { cx } from '@/ui/cx'

export function PageAccentPicker({
  value,
  surface,
  onChange,
}: {
  value: string | null
  surface: string
  onChange: (name: string | null) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const accent = pageAccent(value, surface)
  return (
    <div dir={dir} className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-secondary">{t('designer.accent.label')}</span>
      <div
        role="group"
        aria-label={t('designer.accent.label')}
        className="flex items-center gap-1.5"
      >
        {PAGE_ACCENT_STEPS.map((step: AccentStep) => {
          const painted = pageAccent(step.name, surface).color
          const chosen = value === step.name
          return (
            <button
              key={step.name}
              type="button"
              aria-pressed={chosen}
              aria-label={t(`designer.accent.${step.name}`)}
              onClick={() => onChange(step.name)}
              className={cx(
                'h-7 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 w-7 rounded-full border transition-shadow focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
                chosen ? 'border-transparent ring-2 ring-(--ac-mid)' : 'border-black/10',
              )}
              style={{ backgroundColor: painted }}
            />
          )
        })}
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={cx(
            'rounded-xl px-2 py-1 text-xs',
            value === null ? 'bg-neutral-900/10 text-body dark:bg-white/15' : 'text-secondary',
            'hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5',
          )}
        >
          {t('designer.accent.none')}
        </button>
      </div>
      <span className="text-[11px] text-tertiary">
        {accent.fellBack ? t('designer.accent.pair') : t('designer.accent.headingsLinks')}
      </span>
    </div>
  )
}
