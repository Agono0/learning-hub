'use client'

/**
 * A page's own header line (DSG-14200..14204). The page's name once, at the top of the column, with
 * the day the person put under it. Nothing here is typed into or renamed, the line never sticks to
 * the window, and a page with no name gets a plain empty line rather than a written one.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { headerLineView } from '@learning-hub/core/pages/header-line'
import { cx } from '@/ui/cx'

export function PageHeaderLine({
  title,
  date,
  locale,
  numerals,
  surface = 'page',
  className,
}: {
  /** The page's own name; the line never holds a second one. */
  title: string
  /** The day stored with the page, or null. */
  date?: string | null
  locale: string
  numerals?: string | null
  /** 'print' draws the paper form: always in a small window, in the page's own text size. */
  surface?: 'page' | 'print'
  className?: string
}) {
  const { dir } = useMemo(() => createTranslator(locale), [locale])
  const view = headerLineView({ title, date, locale, numerals, surface })

  if (!view.shown) return null

  return (
    <header
      dir={dir}
      data-page-header
      data-surface={surface}
      className={cx('mb-4', surface === 'page' && 'max-[479px]:hidden', className)}
    >
      <h1
        data-page-header-title
        className={cx(
          'min-h-[1.5em] leading-tight font-semibold text-body',
          surface === 'print' ? 'text-base' : 'text-xl',
        )}
      >
        {view.title}
      </h1>
      {view.date && (
        <p data-page-header-date className="mt-1 text-xs text-tertiary">
          {view.date}
        </p>
      )}
    </header>
  )
}
