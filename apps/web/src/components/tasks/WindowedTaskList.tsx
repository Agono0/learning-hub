'use client'

/**
 * WindowedTaskList (S3-99, LDG-001 to LDG-008) — fixed-row virtualization for 1000+ item task
 * lists, dependency-free.
 *
 * Renders ONLY the visible slice (+ overscan) of `items`: an outer scroll container of `height`, an
 * inner spacer of the full virtual height, and the absolutely-positioned visible rows at the current
 * offset. Rows are uniform `rowHeight` (the O(1) windowing assumption — see `useWindowedList`);
 * content longer than a row truncates, which the row renderer controls.
 *
 * What changed for a screen reader (16.69): every row is a `listitem` that carries the real set size
 * and its own position, so a 1200 item list no longer announces "20 items"; the row holding focus
 * stays mounted even when the window scrolls past it, so focus is not dropped to the body; and a count
 * line above the list says which slice is on screen. Scroll writes are coalesced to one per frame in
 * `useWindowedList`, so a fast flick cannot re-render the slice dozens of times a frame.
 *
 * Consumers with short lists should NOT use this (the Tasks page switches to plain rendering below a
 * threshold — no behavior change for the 95% case).
 */
import React from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { countLineParts, focusedRowOutside, rowA11yProps } from '@learning-hub/core/large/virtual'
import { useWindowedList } from '@/lib/use-windowed-list'

export interface WindowedTaskListProps<T> {
  items: readonly T[]
  /** Uniform row height in px (rows truncate to fit). */
  rowHeight: number
  /** Viewport height in px. */
  height: number
  /** Rows rendered above/below the viewport (default 4). */
  overscan?: number
  renderItem: (item: T, index: number) => React.ReactNode
  className?: string
  ariaLabel?: string
  /** Locale for the count line; defaults to English. */
  locale?: string
  /** Hide the count line (shown by default). */
  showCount?: boolean
}

/** The absolute position shared by every row, visible or kept for focus. */
function rowStyle(index: number, rowHeight: number): React.CSSProperties {
  return { position: 'absolute', top: index * rowHeight, left: 0, right: 0, height: rowHeight }
}

export function WindowedTaskList<T>({
  items,
  rowHeight,
  height,
  overscan,
  renderItem,
  className,
  ariaLabel,
  locale,
  showCount,
}: WindowedTaskListProps<T>) {
  const { startIndex, endIndex, totalHeight, onScroll, viewportRef, onFocus, focusedIndex } =
    useWindowedList({
      itemCount: items.length,
      rowHeight,
      overscan,
      height,
    })

  const t = createTranslator(locale ?? 'en')
  const parts = countLineParts({ startIndex, endIndex }, items.length)
  const countText =
    parts === null
      ? t.t('a16.large.countEmpty')
      : t.t('a16.large.count', { from: parts.from, to: parts.to, total: parts.total })

  const visible: Array<React.ReactNode> = []
  for (let i = startIndex; i < endIndex; i++) {
    const item = items[i]
    if (item === undefined) continue
    const a11y = rowA11yProps(i, items.length)
    visible.push(
      <div
        key={i}
        data-row-index={i}
        role={a11y.role}
        aria-setsize={a11y['aria-setsize']}
        aria-posinset={a11y['aria-posinset']}
        style={rowStyle(i, rowHeight)}
      >
        {renderItem(item, i)}
      </div>,
    )
  }

  // The row holding focus is mounted even when the window has moved past it: unmounting it would drop
  // the focus to the body and the next Tab would start from the top of the page.
  const keptIndex = focusedRowOutside({ startIndex, endIndex }, focusedIndex, items.length)
  const keptItem: T | undefined = keptIndex === null ? undefined : items[keptIndex]
  if (keptIndex !== null && keptItem !== undefined) {
    const a11y = rowA11yProps(keptIndex, items.length)
    visible.push(
      <div
        key={`kept-${keptIndex}`}
        data-row-index={keptIndex}
        role={a11y.role}
        aria-setsize={a11y['aria-setsize']}
        aria-posinset={a11y['aria-posinset']}
        style={rowStyle(keptIndex, rowHeight)}
      >
        {renderItem(keptItem, keptIndex)}
      </div>,
    )
  }

  return (
    <div>
      {showCount === false ? null : (
        <p aria-live="polite" className="text-xs text-tertiary">
          {countText}
        </p>
      )}
      <div
        ref={viewportRef as React.RefObject<HTMLDivElement>}
        onScroll={onScroll}
        onFocus={onFocus}
        role="list"
        aria-label={ariaLabel}
        style={{ height, overflowY: 'auto' }}
        className={className}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>{visible}</div>
      </div>
    </div>
  )
}
