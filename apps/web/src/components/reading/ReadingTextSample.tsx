'use client'

/**
 * The reading-text sample (spec 13, settings > study).
 *
 * One place draws the sample both doors to these settings show: the reader's own panel and the
 * settings page. It is set in the same `.lh-reading-text` class the book is (`globals.css` paints
 * that class from the `--lh-reading-*` custom properties `AppearanceApplier` writes on `<html>`),
 * so the sample cannot drift from the page it previews: there is no second stylesheet, no inline
 * style, and no local copy of a value.
 *
 * The copy is a catalog entry in both locales, not a fixed English line: an Arabic reader must
 * preview Arabic text, because leading, letter spacing and hyphenation all read differently on it.
 */

import type { ReactNode } from 'react'
import { MotionSurface } from '@/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface ReadingTextSampleProps {
  /** The heading to draw above the paragraphs; a caller may pass its own animated one. */
  heading?: ReactNode
  className?: string
}

export function ReadingTextSample({ heading, className }: ReadingTextSampleProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <MotionSurface
      id="reading.sample"
      as="article"
      data-testid="reading-sample"
      lang={locale}
      className={['lh-reading-text', className].filter(Boolean).join(' ')}
    >
      {heading ?? (
        <p className="text-lg font-semibold">{t('settings.study.readingPreview.heading')}</p>
      )}
      <p>{t('settings.study.readingPreview.body')}</p>
      <p>{t('settings.study.readingPreview.body2')}</p>
    </MotionSurface>
  )
}
