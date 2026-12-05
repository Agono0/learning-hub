'use client'

import React, { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { NavigationOrientation, RovingTabindexItem } from '@learning-hub/core/a11y'
import { compositeKeyIndex, reconcileCompositeIndex } from '@/lib/composite-navigation'
import { cx } from './cx'

export interface KeyboardNavGroupProps {
  items: RovingTabindexItem[]
  orientation?: NavigationOrientation
  loop?: boolean
  defaultIndex?: number
  onFocusChange?: (index: number, item: RovingTabindexItem) => void
  children?: (props: {
    focusedIndex: number
    getItemProps: (index: number) => {
      tabIndex: number
      onKeyDown: (e: React.KeyboardEvent) => void
      onFocus: () => void
      ref: (el: HTMLElement | null) => void
    }
  }) => ReactNode
  className?: string
  role?: string
  ariaLabel?: string
}
/** Roving focus tracks item IDs, not stale indices from the first render. No enabled item means no tab stop. */
export function KeyboardNavGroup({
  items,
  orientation = 'horizontal',
  loop = true,
  defaultIndex = 0,
  onFocusChange,
  children,
  className,
  role = 'toolbar',
  ariaLabel,
}: KeyboardNavGroupProps) {
  const [identity, setIdentity] = useState<string | null>(() => items[defaultIndex]?.id ?? null)
  const fallback = useRef(defaultIndex)
  const index = reconcileCompositeIndex(items, identity, fallback.current)
  const refs = useRef<(HTMLElement | null)[]>([])
  const ownedFocus = useRef(false)
  const setFocused = (next: number, focus: boolean) => {
    if (next < 0) return
    const item = items[next]!
    fallback.current = next
    setIdentity(item.id)
    if (focus) refs.current[next]?.focus()
    onFocusChange?.(next, item)
  }
  useLayoutEffect(() => {
    // Repair a removed/disabled focused item without stealing focus from the rest of the page.
    if (index >= 0 && items[index]!.id !== identity) {
      setIdentity(items[index]!.id)
      if (ownedFocus.current) refs.current[index]?.focus()
    }
  }, [index, items, identity])
  const getItemProps = (i: number) => ({
    tabIndex: i === index && !items[i]?.disabled ? 0 : -1,
    onFocus: () => {
      ownedFocus.current = true
      if (i !== index) setFocused(i, false)
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      const next = compositeKeyIndex(
        items,
        i,
        event.key,
        orientation,
        getComputedStyle(event.currentTarget).direction === 'rtl',
        loop,
      )
      if (next.handled) {
        event.preventDefault()
        setFocused(next.index, true)
      }
    },
    ref: (element: HTMLElement | null) => {
      refs.current[i] = element
    },
  })
  return (
    <div
      role={role}
      aria-label={ariaLabel}
      aria-orientation={orientation === 'both' ? undefined : orientation}
      className={cx(
        'outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)',
        className,
      )}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          ownedFocus.current = false
      }}
    >
      {children?.({ focusedIndex: index, getItemProps })}
    </div>
  )
}
