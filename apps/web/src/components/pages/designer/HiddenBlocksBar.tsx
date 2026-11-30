'use client'

/**
 * The one control a page offers for the blocks the person hid (DSG-14101). It says how many there
 * are, opens a short list with the first line of each, and brings one back where it stood. A page
 * with no hidden blocks shows nothing at all, and nothing on the page marks a hidden block's place.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { HIDDEN_SHOW_KEY, HIDDEN_UNHIDE_KEY, hiddenList } from '@learning-hub/core/blocks/hidden'
import type { Block } from '@learning-hub/core/blocks/tree'
import { cx } from '@/ui/cx'

export function HiddenBlocksBar({
  blocks,
  locale,
  onShow,
}: {
  /** Every block on the page, hidden ones included. */
  blocks: readonly Block[]
  locale: string
  onShow: (blockId: string) => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const list = hiddenList(blocks)
  const [open, setOpen] = useState(false)

  if (!list) return null

  return (
    <div dir={dir} className="relative" data-hidden-bar>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        data-hidden-toggle
        className="rounded-xl px-2 py-1 text-xs text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
      >
        {t(HIDDEN_SHOW_KEY)} · {list.count}
      </button>
      {open && (
        <ul
          data-hidden-list
          className="absolute bottom-full end-0 z-20 mb-2 w-64 max-w-[calc(100vw-2rem)] space-y-0.5 rounded-2xl border border-black/10 bg-white/85 p-1.5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/85"
        >
          {list.items.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs text-secondary">
                {item.firstLine || t(HIDDEN_SHOW_KEY)}
              </span>
              <button
                type="button"
                onClick={() => {
                  onShow(item.id)
                  setOpen(false)
                }}
                data-hidden-unhide={item.id}
                className={cx(
                  'shrink-0 rounded-lg px-1.5 py-0.5 text-[11px] text-tertiary',
                  'hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5',
                )}
              >
                {t(HIDDEN_UNHIDE_KEY)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
