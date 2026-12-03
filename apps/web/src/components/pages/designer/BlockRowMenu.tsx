'use client'

/**
 * The actions a block row offers besides typing (DSG-14101, DSG-15000). A hidden block can be put
 * back, a block can change places with the one above or below it, and nothing here is offered on a
 * block the server will refuse: a locked row shows no menu at all.
 *
 * The trigger sits at the row's leading edge, in the gutter beside the bullet, so it is next to the
 * words it acts on in either direction, and its panel opens from that same leading edge with
 * logical `start-0`: the mirroring comes from the direction, not from a physical side.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { cx } from '@/ui/cx'

export const BLOCK_HIDE_KEY = 'designer.block.hide'
export const BLOCK_MENU_KEY = 'designer.block.menu'
export const BLOCK_MOVE_UP_LABEL_KEY = 'designer.move.upLabel'
export const BLOCK_MOVE_DOWN_LABEL_KEY = 'designer.move.downLabel'

export function BlockRowMenu({
  locale,
  canHide = true,
  canMoveUp,
  canMoveDown,
  onHide,
  onMoveUp,
  onMoveDown,
}: {
  locale: string
  canHide?: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onHide: () => void
  onMoveUp: () => void
  onMoveDown: () => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const [open, setOpen] = useState(false)

  return (
    <div dir={dir} className="relative" data-row-menu>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={t(BLOCK_MENU_KEY)}
        data-row-menu-toggle
        className="rounded-lg px-1.5 py-1 text-sm leading-none text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
      >
        ⋯
      </button>
      {open && (
        <ul
          data-row-menu-list
          className="absolute top-full start-0 z-20 mt-1 w-44 space-y-0.5 rounded-2xl border border-black/10 bg-white/85 p-1.5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-neutral-900/85"
        >
          <li>
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => {
                onMoveUp()
                setOpen(false)
              }}
              className={cx(
                'w-full rounded-xl px-2.5 py-1.5 text-start text-sm text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5',
                !canMoveUp && 'opacity-40',
              )}
            >
              {t(BLOCK_MOVE_UP_LABEL_KEY)}
            </button>
          </li>
          <li>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => {
                onMoveDown()
                setOpen(false)
              }}
              className={cx(
                'w-full rounded-xl px-2.5 py-1.5 text-start text-sm text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5',
                !canMoveDown && 'opacity-40',
              )}
            >
              {t(BLOCK_MOVE_DOWN_LABEL_KEY)}
            </button>
          </li>
          {canHide && (
            <li>
              <button
                type="button"
                onClick={() => {
                  onHide()
                  setOpen(false)
                }}
                className="w-full rounded-xl px-2.5 py-1.5 text-start text-sm text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5"
              >
                {t(BLOCK_HIDE_KEY)}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
