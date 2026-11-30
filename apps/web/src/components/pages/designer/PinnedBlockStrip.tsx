'use client'

/**
 * The strip that keeps the one pinned block in view (DSG-16300..16301). It sticks under the page
 * toolbar, never covers more than a quarter of a narrow screen, scrolls inside itself rather than
 * cutting text, and draws the block once. The block's own direction is kept. A page with no pinned
 * block shows nothing.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PINNED_UNPIN_KEY } from '@learning-hub/core/blocks/pinned'
import { cx } from '@/ui/cx'

export function PinnedBlockStrip({
  locale,
  blockId,
  onUnpin,
  children,
}: {
  locale: string
  /** The pinned block's id, or null when nothing is pinned. */
  blockId: string | null
  onUnpin: (blockId: string) => void
  /** The pinned block, drawn by the page's own block renderer. */
  children: React.ReactNode
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  if (!blockId) return null
  return (
    <div
      dir={dir}
      data-pinned-strip
      className={cx(
        'sticky top-0 z-10 flex items-start gap-2 rounded-2xl border border-black/10 bg-white/90 p-2 shadow-sm backdrop-blur-md',
        'max-h-[25vh] overflow-y-auto dark:border-white/10 dark:bg-neutral-900/90',
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        onClick={() => onUnpin(blockId)}
        data-pinned-unpin
        className="shrink-0 rounded-lg px-1.5 py-0.5 text-[11px] text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
      >
        {t(PINNED_UNPIN_KEY)}
      </button>
    </div>
  )
}
