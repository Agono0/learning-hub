'use client'

/**
 * A page's cover image (DSG-11900..11904). The picture sits in a band above the page's name, cropped
 * to the page's width at its own proportions and never stretched. A page with no cover draws no band
 * at all, and a cover that will not open leaves the plain top with no frame, no error line and no
 * second try. The picture is a decoration: no text on it, nothing read out of it, no link, and it
 * never holds the page's text back.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  COVER_ADD_KEY,
  COVER_REMOVE_KEY,
  coverView,
  type CoverSurface,
} from '@learning-hub/core/pages/cover'
import { cx } from '@/ui/cx'

export function PageCover({
  cover,
  locale,
  surface = 'page',
  onAdd,
  onRemove,
}: {
  cover: Record<string, unknown> | null | undefined
  /** The page's own language, for the two controls around the picture. */
  locale: string
  surface?: CoverSurface
  /** Offered only where the page view can set a cover; the app never sets one by itself. */
  onAdd?: () => void
  /** Removing takes no confirmation and offers no undo (DSG-11901.3). */
  onRemove?: () => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [failed, setFailed] = useState(false)
  const view = coverView({ cover, surface, failed })

  if (!view.src) {
    // A cover that failed is still on the page, so nothing is offered in its place.
    if (failed || !onAdd || surface !== 'page') return null
    return (
      <button
        type="button"
        dir={dir}
        onClick={onAdd}
        data-cover-add
        className="mb-3 rounded-xl px-2 py-1 text-xs text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
      >
        {t(COVER_ADD_KEY)}
      </button>
    )
  }

  return (
    <figure
      dir={dir}
      data-cover
      className={cx(
        'group relative mb-4 w-full overflow-hidden rounded-2xl bg-neutral-900/5',
        surface === 'print' && 'break-inside-avoid',
      )}
      style={view.band ? { aspectRatio: view.band.aspect } : undefined}
    >
      <img
        src={view.src}
        alt={view.alt}
        loading={view.loading}
        decoding="async"
        onError={() => setFailed(true)}
        data-cover-image
        className="h-full w-full object-cover"
      />
      {onRemove && surface === 'page' && (
        <button
          type="button"
          onClick={onRemove}
          data-cover-remove
          className="absolute end-2 top-2 rounded-xl bg-white/85 px-2 py-1 text-[11px] text-secondary opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:bg-neutral-900/80"
        >
          {t(COVER_REMOVE_KEY)}
        </button>
      )}
    </figure>
  )
}
