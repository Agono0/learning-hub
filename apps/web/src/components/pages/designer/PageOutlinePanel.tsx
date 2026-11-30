'use client'

/**
 * A page's own outline (DSG-14500..14504). The page's headings in their own order, one line each,
 * with depth shown by indentation, the reader's own line marked, and a press that moves to the
 * heading without reloading the page. A page with no headings draws no panel, the panel never
 * prints, never counts its lines, and only the reader collapses a group.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  OUTLINE_COLLAPSE_KEY,
  OUTLINE_EXPAND_KEY,
  OUTLINE_JUMP_KEY,
  OUTLINE_LABEL_KEY,
  hiddenUnder,
  outlineActive,
  outlinePanelView,
  pageOutline,
} from '@learning-hub/core/pages/outline-panel'
import type { Block } from '@learning-hub/core/blocks/tree'
import { cx } from '@/ui/cx'

export function PageOutlinePanel({
  blocks,
  locale,
  activeId = null,
  onJump,
  className,
}: {
  blocks: readonly Block[]
  locale: string
  /** The heading the reader is at, marked once. */
  activeId?: string | null
  onJump: (blockId: string) => void
  className?: string
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = outlinePanelView({ blocks })
  const lines = useMemo(() => pageOutline(blocks), [blocks])
  const active = outlineActive(lines, activeId)
  const [collapsed, setCollapsed] = useState<string[]>([])

  if (!view.shown) return null

  const hidden = new Set(
    collapsed.flatMap((id) => {
      const index = lines.findIndex((line) => line.id === id)
      return index >= 0 ? hiddenUnder(lines, index) : []
    }),
  )

  return (
    <nav
      dir={dir}
      aria-label={t(OUTLINE_LABEL_KEY)}
      data-outline
      className={cx('w-56 shrink-0 print:hidden', className)}
    >
      <ul className="space-y-0.5">
        {lines.map((line, index) => {
          if (hidden.has(line.id)) return null
          const deeper = index + 1 < lines.length && lines[index + 1].depth > line.depth
          const isCollapsed = collapsed.includes(line.id)
          return (
            <li key={line.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onJump(line.id)}
                aria-current={active === line.id ? 'true' : undefined}
                aria-label={`${t(OUTLINE_JUMP_KEY)}: ${line.text}`}
                data-outline-line={line.id}
                style={{ paddingInlineStart: `${(line.depth - 1) * 0.75 + 0.25}rem` }}
                className={cx(
                  'min-w-0 flex-1 truncate rounded-lg py-0.5 pe-1 text-start text-xs',
                  active === line.id
                    ? 'bg-neutral-900/[0.07] font-medium text-body dark:bg-white/10'
                    : 'text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5',
                  'focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none',
                )}
              >
                {line.text}
              </button>
              {deeper && (
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((prev) =>
                      prev.includes(line.id)
                        ? prev.filter((id) => id !== line.id)
                        : [...prev, line.id],
                    )
                  }
                  aria-expanded={!isCollapsed}
                  aria-label={t(isCollapsed ? OUTLINE_EXPAND_KEY : OUTLINE_COLLAPSE_KEY)}
                  data-outline-collapse={line.id}
                  className="rounded-lg px-1 text-[10px] text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
                >
                  {isCollapsed ? '›' : '⌄'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
