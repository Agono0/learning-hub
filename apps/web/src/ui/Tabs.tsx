'use client'

import React, { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cx } from './cx'
import { duration, ease, motion } from '@/motion'
import { tabDomId, tabPanelDomId } from '@/lib/control-a11y'
import { compositeKeyIndex, reconcileCompositeIndex } from '@/lib/composite-navigation'

/** The tab-pill morph: one axis, `duration.micro` / `ease.move` (blueprint §3). */
const pillEase: [number, number, number, number] = [...ease.move]

export interface TabItem<K extends string> {
  key: K
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
}

export interface TabsProps<K extends string> {
  items: TabItem<K>[]
  value: K
  onChange: (key: K) => void
  /** Accessible name of the tab list. */
  label: string
  /**
   * When set, each tab gets an id and aria-controls pointing at the panel id from
   * `tabPanelProps(idPrefix, key)`. Leave it unset when no panel carries those ids.
   */
  idPrefix?: string
}

/**
 * Segmented tabs (WAI-ARIA tablist): arrow keys move between tabs, the row
 * scrolls horizontally on narrow screens instead of wrapping. The active pill
 * morphs between tabs as one shared-layout element (`kit.tabs` in the motion
 * registry) instead of hard-swapping backgrounds — ui-design-signature §5
 * signature opportunity 5. Reduced motion swaps it instantly (MotionConfig).
 */
export function Tabs<K extends string>({ items, value, onChange, label, idPrefix }: TabsProps<K>) {
  const navigation = items.map((item) => ({ id: item.key, disabled: item.disabled }))
  const activeIndex = reconcileCompositeIndex(navigation, value)
  const container = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  // Shared-layout identity for this list's pill; unique per tablist instance.
  const listId = useId()

  useEffect(() => {
    refs.current[activeIndex]?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'instant',
    })
  }, [value, activeIndex])

  const onKey = (e: KeyboardEvent, index: number) => {
    const next = compositeKeyIndex(
      navigation,
      index,
      e.key,
      'horizontal',
      getComputedStyle(e.currentTarget).direction === 'rtl',
    )
    if (!next.handled || next.index < 0) return
    e.preventDefault()
    onChange(items[next.index]!.key)
    refs.current[next.index]?.focus()
    refs.current[next.index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }

  return (
    <div
      ref={container}
      role="tablist"
      aria-label={label}
      className="panel-inset scroll-x relative flex gap-1 p-1"
    >
      {items.map((item, i) => {
        const active = item.key === value && !item.disabled
        return (
          <button
            key={item.key}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="tab"
            type="button"
            disabled={item.disabled}
            aria-selected={active}
            id={idPrefix ? tabDomId(idPrefix, item.key) : undefined}
            aria-controls={idPrefix ? tabPanelDomId(idPrefix, item.key) : undefined}
            tabIndex={i === activeIndex ? 0 : -1}
            onClick={() => onChange(item.key)}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              'relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors [@media(pointer:coarse)]:min-h-11',
              'focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none',
              active
                ? 'font-medium text-neutral-900 dark:text-neutral-100'
                : 'text-tertiary hover:text-neutral-800 dark:hover:text-neutral-200',
            )}
          >
            {active && (
              <motion.span
                layoutId={`tabs-pill-${listId}`}
                aria-hidden
                className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-(--hub-border)"
                transition={{ duration: duration.micro / 1000, ease: pillEase }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon}
              {item.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
