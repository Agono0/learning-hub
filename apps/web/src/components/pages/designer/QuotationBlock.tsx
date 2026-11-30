'use client'

/**
 * A quotation on a page (DSG-13400..13404): the page's own type at the app's quotation step, a
 * decorative mark beside the first line on the side the text starts from, the text exactly as it
 * was typed, and an author line only when the person wrote one. Nothing is clamped, folded or
 * repeated in print, and the block counts nothing.
 */
import React from 'react'
import { quotationView } from '@learning-hub/core/blocks/quotation'
import { cx } from '@/ui/cx'

export function QuotationBlock({
  text,
  italic = false,
  author = null,
  direction = 'ltr',
  linkColor,
}: {
  text: string
  italic?: boolean
  author?: string | null
  direction?: 'ltr' | 'rtl'
  /** The colour a link inside the quotation draws in; the page's accent, or the app pair. */
  linkColor?: string
}) {
  const view = quotationView({ text, italic, author, direction })
  return (
    <figure dir={view.dir} className="flex items-start gap-2 ps-1" data-quotation>
      {view.mark && (
        <span
          aria-hidden
          data-quotation-mark
          className="mt-0.5 shrink-0 text-2xl leading-none text-tertiary select-none"
        >
          {view.mark}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <blockquote
          className={cx(
            'text-lg leading-relaxed whitespace-pre-wrap text-body',
            view.italic && 'italic',
          )}
          style={linkColor ? ({ '--quote-link': linkColor } as React.CSSProperties) : undefined}
        >
          {view.text}
        </blockquote>
        {view.author && (
          <figcaption className="mt-1 text-xs text-tertiary" data-quotation-author>
            {view.author}
          </figcaption>
        )}
      </div>
    </figure>
  )
}
