'use client'

/**
 * A page's footer line (DSG-14600..14604). One short line at the end of the page, typed in the page
 * menu rather than added as a block, kept on one line and never pinned. A page with no footer shows
 * nothing at its end, and a line past the limit is cut there with one line saying it stopped.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  FOOTER_LABEL_KEY,
  FOOTER_LIMIT_KEY,
  FOOTER_MAX_CHARS,
  clampFooter,
  footerLimitNotice,
  footerLineView,
} from '@learning-hub/core/pages/footer-line'
import { cx } from '@/ui/cx'

export function PageFooterLine({
  footer,
  locale,
  editable = false,
  onChange,
  surface = 'page',
  className,
}: {
  /** The line the page holds, or null. */
  footer: string | null
  locale: string
  /** The page menu writes the line; the page's end only reads it. */
  editable?: boolean
  onChange?: (footer: string) => void
  /** 'print' draws the paper form, in the page's own text size (DSG-14602.5). */
  surface?: 'page' | 'print'
  className?: string
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = footerLineView({ footer, surface })
  const limit = footerLimitNotice(footer ?? '')

  if (editable) {
    return (
      <div dir={dir} data-footer-field-wrap className={cx('space-y-1', className)}>
        <input
          value={footer ?? ''}
          aria-label={t(FOOTER_LABEL_KEY)}
          onChange={(event) => onChange?.(clampFooter(event.target.value))}
          data-footer-field
          className="w-full rounded-xl bg-transparent px-1 py-1 text-xs text-secondary hover:bg-neutral-900/[0.03] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/[0.04]"
        />
        {limit && (
          <p data-footer-limit className="text-[11px] text-tertiary">
            {t(FOOTER_LIMIT_KEY, { max: FOOTER_MAX_CHARS })}
          </p>
        )}
      </div>
    )
  }

  if (!view.shown || view.text === null) return null

  return (
    <footer
      dir={dir}
      data-page-footer
      data-surface={surface}
      className={cx(
        'mt-6 truncate whitespace-nowrap text-tertiary',
        surface === 'print' ? 'text-base' : 'text-xs',
        className,
      )}
    >
      {clampFooter(view.text)}
    </footer>
  )
}
