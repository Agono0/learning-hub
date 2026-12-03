'use client'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { placeMenu, type MenuPlacement } from '@learning-hub/core/blocks/slash'
import { readVisibleViewport, toVisibleAnchor, type VisibleViewport } from './visible-viewport'

export interface MenuRow {
  id: string
  label: string
  /** Small text after the label, such as the page kind. */
  hint?: string
  icon?: string
}

/**
 * A caret anchored list for the slash menu and the `[[` autocomplete. It is a
 * listbox the editor keeps focus away from: the editor stays focused and
 * drives the highlighted row through `aria-activedescendant` on its own
 * surface (the editor reads `listId` and `activeId`), so typing never leaves
 * the text.
 *
 * Placement is measured against the visual viewport, not the layout one: with
 * the on-screen keyboard open the two differ, and measuring against the layout
 * viewport puts the menu behind the keyboard on a phone (see
 * `visible-viewport.ts`).
 */
export function EditorMenuPopup({
  listId,
  title,
  rows,
  activeIndex,
  anchor,
  dir,
  status,
  onPick,
  onHover,
}: {
  listId: string
  title: string
  rows: MenuRow[]
  activeIndex: number
  anchor: { left: number; top: number; bottom: number }
  dir: 'ltr' | 'rtl'
  /** A line shown instead of rows: empty, loading or a refusal. */
  status?: ReactNode
  onPick: (index: number) => void
  onHover: (index: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<MenuPlacement | null>(null)
  const [viewport, setViewport] = useState<VisibleViewport | null>(null)

  // Track the visible box: the keyboard opening or closing, and a pinch-zoom
  // pan, both change it without changing the caret.
  useLayoutEffect(() => {
    const sync = () => setViewport(readVisibleViewport(window))
    sync()
    const vv = window.visualViewport
    window.addEventListener('resize', sync)
    vv?.addEventListener('resize', sync)
    vv?.addEventListener('scroll', sync)
    return () => {
      window.removeEventListener('resize', sync)
      vv?.removeEventListener('resize', sync)
      vv?.removeEventListener('scroll', sync)
    }
  }, [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const box = viewport ?? readVisibleViewport(window)
    setPlace(
      placeMenu({
        anchor: toVisibleAnchor(anchor, box),
        viewport: { width: box.width, height: box.height },
        size: { width: 288, height: Math.min(el.scrollHeight, 288) },
        dir,
      }),
    )
  }, [anchor.left, anchor.top, anchor.bottom, dir, rows.length, status, viewport])

  useLayoutEffect(() => {
    ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, rows])

  return (
    <div
      ref={ref}
      dir={dir}
      className="fixed z-50 max-h-72 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 text-sm shadow-lg dark:border-(--hub-border) dark:bg-neutral-900"
      style={{
        left: place?.left ?? anchor.left,
        top: place?.top ?? anchor.bottom + 4,
        width: place?.width ?? 288,
        visibility: place ? 'visible' : 'hidden',
      }}
      // Keep the caret in the editor: a press on the menu must not blur it.
      onMouseDown={(e) => e.preventDefault()}
    >
      <p className="px-2 py-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
        {title}
      </p>
      {status ? (
        <p role="status" className="px-2 py-2 text-neutral-600 dark:text-neutral-300">
          {status}
        </p>
      ) : (
        <ul id={listId} role="listbox" aria-label={title}>
          {rows.map((row, i) => (
            <li
              key={row.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              onMouseEnter={() => onHover(i)}
              data-a11y-pointer-shortcut="the editor drives this listbox with aria-activedescendant and Enter"
              onClick={() => onPick(i)}
              className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 ${
                i === activeIndex ? 'bg-neutral-100 dark:bg-neutral-800' : ''
              }`}
            >
              {row.icon ? (
                <span aria-hidden="true" className="w-5 shrink-0 text-center">
                  {row.icon}
                </span>
              ) : null}
              <span dir="auto" className="min-w-0 flex-1 truncate">
                {row.label}
              </span>
              {row.hint ? (
                <span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">
                  {row.hint}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
