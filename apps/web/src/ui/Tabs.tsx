'use client'

import React, { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cx } from './cx'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { tabDomId, tabPanelDomId } from '@/lib/control-a11y'
import { compositeKeyIndex, reconcileCompositeIndex } from '@/lib/composite-navigation'

export interface TabItem<K extends string> {
  key: K
  label: ReactNode
  icon?: ReactNode
  disabled?: boolean
  /**
   * Why the tab is unavailable. With a reason the tab stays focusable and says why through
   * aria-disabled plus aria-describedby; without one it stays natively disabled.
   */
  disabledReason?: string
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
 * slides between tabs (transform only, --ease-move) instead of hard-swapping
 * backgrounds — ui-design-signature §5 signature opportunity 5.
 */
export function Tabs<K extends string>({ items, value, onChange, label, idPrefix }: TabsProps<K>) {
  const reducedMotion = useReducedMotion()
  const baseId = useId()
  // A tab disabled *with a reason* stays focusable so a screen reader can read why (the ARIA
  // practices' shape for an unavailable tab); one disabled with no reason to give stays natively
  // disabled rather than becoming a silent focusable dead end. Selection is inert either way.
  const unavailable = (item: { disabled?: boolean; disabledReason?: string }) =>
    Boolean(item.disabled && item.disabledReason)
  const navigation = items.map((item) => ({
    id: item.key,
    disabled: Boolean(item.disabled) && !unavailable(item),
  }))
  const activeIndex = reconcileCompositeIndex(navigation, value)
  const container = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  // Measure the active tab so the pill can slide to it. Re-measure on resize
  // and after fonts/layout settle; position via offsetLeft/offsetWidth so the
  // pill scrolls together with a horizontally scrolled row.
  useEffect(() => {
    const measure = () => {
      const i = activeIndex
      const el = refs.current[i]
      if (!el || items[i]?.key !== value || items[i]?.disabled) {
        setPill(null)
        return
      }
      // Keep object identity when unchanged — callers commonly pass inline
      // `items` arrays, and a fresh object here would re-render in a loop.
      setPill((prev) =>
        prev && prev.left === el.offsetLeft && prev.width === el.offsetWidth
          ? prev
          : { left: el.offsetLeft, width: el.offsetWidth },
      )
    }
    measure()
    // First paint of dynamically-rendered tabs can shift after hydration.
    const raf = requestAnimationFrame(measure)
    window.addEventListener('resize', measure)
    // Buttons resize after the initial measure when the webfont swaps in
    // (fallback metrics are narrower), leaving the pill stale and offset.
    // Re-measure when any button resizes and once fonts settle.
    const observer = new ResizeObserver(measure)
    for (const el of refs.current) if (el) observer.observe(el)
    let fontsCancelled = false
    void document.fonts?.ready.then(() => {
      if (!fontsCancelled) measure()
    })
    const directionObserver = new MutationObserver(measure)
    for (let parent: HTMLElement | null = container.current; parent; parent = parent.parentElement)
      directionObserver.observe(parent, {
        attributes: true,
        attributeFilter: ['dir', 'class', 'style'],
      })
    return () => {
      directionObserver.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', measure)
      observer.disconnect()
      fontsCancelled = true
    }
  }, [items, value, activeIndex])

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
    const target = items[next.index]!
    // Focus may land on an unavailable tab so its reason is reachable; selection never follows.
    if (!target.disabled) onChange(target.key)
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
      {pill && (
        <span
          aria-hidden
          className={cx(
            'pointer-events-none absolute inset-y-1 rounded-lg bg-white shadow-sm dark:bg-(--hub-border)',
            !reducedMotion &&
              'transition-[transform,width] duration-(--duration-base) ease-(--ease-move)',
          )}
          style={{
            transform: `translateX(${pill.left - 4}px)`,
            width: pill.width,
            left: 4,
          }}
        />
      )}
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
            disabled={Boolean(item.disabled) && !unavailable(item)}
            aria-disabled={unavailable(item) ? true : undefined}
            aria-describedby={unavailable(item) ? `${baseId}-${item.key}-why` : undefined}
            aria-selected={active}
            id={idPrefix ? tabDomId(idPrefix, item.key) : undefined}
            aria-controls={idPrefix ? tabPanelDomId(idPrefix, item.key) : undefined}
            tabIndex={i === activeIndex ? 0 : -1}
            onClick={() => {
              if (!item.disabled) onChange(item.key)
            }}
            onKeyDown={(e) => onKey(e, i)}
            className={cx(
              'relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors [@media(pointer:coarse)]:min-h-11',
              'focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none',
              active
                ? 'font-medium text-neutral-900 dark:text-neutral-100'
                : 'text-tertiary hover:text-neutral-800 dark:hover:text-neutral-200',
            )}
          >
            {item.icon}
            {item.label}
            {unavailable(item) && (
              <span id={`${baseId}-${item.key}-why`} className="sr-only">
                {item.disabledReason}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
