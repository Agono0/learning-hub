'use client'

/**
 * A divider between parts of a page (DSG-15200..15204). One hairline across the page's column in
 * the page's own text colour, with an optional short word held in the middle and the line kept on
 * both sides. It is never dashed, never thicker on paper, never a page break and never a heading,
 * and it says nothing about itself.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  DIVIDER_LABEL_KEY,
  DIVIDER_WORD_KEY,
  DIVIDER_WORD_MAX,
  dividerView,
  type DividerSurface,
} from '@learning-hub/core/blocks/divider'
import { cx } from '@/ui/cx'

const RULE = 'h-px flex-1 bg-current opacity-20'

export function DividerBlock({
  word,
  locale,
  surface = 'screen',
  editable = false,
  onChange,
}: {
  word?: string | null
  /** The page's own language, for the field's name. */
  locale: string
  surface?: DividerSurface
  /** The person editing may put a short word on the line. */
  editable?: boolean
  onChange?: (word: string) => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = dividerView({ word, surface })

  return (
    <div
      dir={dir}
      role="separator"
      aria-orientation="horizontal"
      aria-label={view.word ?? t(DIVIDER_LABEL_KEY)}
      data-divider
      className={cx(
        'relative flex w-full items-center gap-3 py-2 text-body',
        surface === 'print' && 'break-inside-avoid',
      )}
    >
      {editable ? (
        <>
          {/* One line under the field, so an empty divider is a plain line with no gap. */}
          <span aria-hidden className={RULE} data-divider-line />
          <input
            value={word ?? ''}
            maxLength={DIVIDER_WORD_MAX}
            aria-label={t(DIVIDER_WORD_KEY)}
            onChange={(event) => onChange?.(event.target.value)}
            data-divider-word
            placeholder=""
            className="absolute left-1/2 w-40 max-w-[70%] -translate-x-1/2 rounded-lg bg-white/85 px-2 py-0.5 text-center text-xs text-secondary backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:bg-neutral-900/85"
          />
        </>
      ) : view.word === null ? (
        <span aria-hidden className={RULE} data-divider-line />
      ) : (
        <>
          <span aria-hidden className={RULE} data-divider-line />
          <span data-divider-word className="max-w-[60%] shrink-0 truncate text-xs text-secondary">
            {view.word}
          </span>
          <span aria-hidden className={RULE} data-divider-line />
        </>
      )}
    </div>
  )
}
