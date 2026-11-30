'use client'

import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  BLOCK_PADDING_CLASSES,
  BLOCK_SPACING,
  BLOCK_SURFACES,
  BLOCK_SURFACE_PAIRS,
  blockAppearance,
  type BlockAppearance,
} from '@learning-hub/core/design-tokens/block-appearance'
import { useStoredSetting } from '@/lib/settings-store'

/** A block keeps its place even when empty. Appearance never evaluates imported CSS. */
export function DesignerBlockFrame({
  appearance,
  mode,
  children,
}: {
  appearance?: Record<string, unknown>
  mode: 'light' | 'dark'
  children: React.ReactNode
}) {
  const resolved = blockAppearance(appearance)
  const pair = BLOCK_SURFACE_PAIRS[mode][resolved.surface]
  const css = (token: string) => (token.startsWith('--') ? `var(${token})` : token)
  return (
    <div
      data-designer-block
      data-surface={resolved.surface}
      className={`min-w-0 break-words rounded-2xl ${BLOCK_PADDING_CLASSES[resolved.padding]} ${resolved.surface === 'raised' ? 'border border-neutral-200 shadow-sm dark:border-(--hub-border)' : ''}`}
      style={{ background: css(pair.background), color: css(pair.body) }}
    >
      {children}
    </div>
  )
}

/** The three named controls only. Parent records each patch as a single undo step. */
export function BlockAppearanceControls({
  value,
  gap,
  onChange,
  onGap,
}: {
  value: BlockAppearance
  gap: string
  onChange: (patch: Partial<BlockAppearance>) => void
  onGap: (value: string) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const selectClass =
    'mt-1 w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm text-body focus:ring-2 focus:ring-(--ac-mid) dark:border-(--hub-border)'
  return (
    <fieldset className="panel space-y-3">
      <legend className="px-2 text-sm text-body">{t('designer.appearance.title')}</legend>
      <label className="block text-xs text-secondary">
        {t('designer.appearance.padding')}
        <select
          value={value.padding}
          onChange={(event) =>
            onChange({ padding: event.target.value as BlockAppearance['padding'] })
          }
          className={selectClass}
        >
          {BLOCK_SPACING.map((step) => (
            <option key={step} value={step}>
              {t(`designer.appearance.${step}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-secondary">
        {t('designer.appearance.surface')}
        <select
          value={value.surface}
          onChange={(event) =>
            onChange({ surface: event.target.value as BlockAppearance['surface'] })
          }
          className={selectClass}
        >
          {BLOCK_SURFACES.map((surface) => (
            <option key={surface} value={surface}>
              {t(`designer.appearance.${surface}`)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs text-secondary">
        {t('designer.appearance.gap')}
        <select value={gap} onChange={(event) => onGap(event.target.value)} className={selectClass}>
          {BLOCK_SPACING.map((step) => (
            <option key={step} value={step}>
              {t(`designer.appearance.${step}`)}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  )
}
