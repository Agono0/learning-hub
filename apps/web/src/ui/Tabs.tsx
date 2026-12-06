'use client'

import React, { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cx } from './cx'
import { motionOK } from '@/lib/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { duration, ease, motion } from '@/motion'
import { tabDomId, tabPanelDomId } from '@/lib/control-a11y'
import { compositeKeyIndex, reconcileCompositeIndex } from '@/lib/composite-navigation'
import { STRIP_EDGE, useScrollState } from './scroll-edges'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/** The tab-pill morph: one axis, `duration.micro` / `ease.move` (blueprint §3). */
const pillEase: [number, number, number, number] = [...ease.move]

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
 * morphs between tabs as one shared-layout element (`kit.tabs` in the motion
 * registry) instead of hard-swapping backgrounds — ui-design-signature §5
 * signature opportunity 5. Reduced motion swaps it instantly (MotionConfig).
 */
export function Tabs<K extends string>({ items, value, onChange, label, idPrefix }: TabsProps<K>) {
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
  // Shared-layout identity for this list's pill; unique per tablist instance.
  const listId = useId()

  useEffect(() => {
    // Centred, not nearest: nearest stops as soon as the tab clears the edge, so on a phone the
    // selected tab ends up flush against it and the strip looks like it starts there. Centring
    // keeps the fade visible on whichever side still has tabs behind it. At the ends of the list
    // the browser clamps, and the fade is then the only cue - which is why it is a wide one.
    refs.current[activeIndex]?.scrollIntoView?.({
      block: 'nearest',
      inline: 'center',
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

  // A strip wider than its parent scrolls, and nothing said so: on a phone the tabs past the edge
  // simply vanished. The fade is the signal every wide scroller in the app shows (`useScrollEdges`),
  // a mask on the scroller rather than an overlay, so it needs no colour of its own - but on a 32px
  // pill a fade alone reads as a clipped label, so each hidden edge also gets a button that scrolls
  // the strip. The band is `STRIP_EDGE`, wider than the default, so the arrow sits on faded-out
  // space rather than on top of the next tab's first letter. The buttons are overlaid, never laid
  // out: a laid-out one would shrink the scroller, flip the measurement that shows it, and flicker
  // against its own ResizeObserver.
  const { t } = useAppTranslator()
  const edges = useScrollState(container, STRIP_EDGE)
  const fade = edges.mask
  const nudge = (direction: -1 | 1) => {
    const el = container.current
    if (!el) return
    // A script-driven scroll ignores the CSS reduced-motion rule, so the guard is at the call:
    // a learner who asked for stillness gets the jump without the animation.
    el.scrollBy({
      left: direction * Math.round(el.clientWidth * 0.8),
      behavior: motionOK() ? 'smooth' : 'auto',
    })
  }

  // w-fit: the strip is the width of its tabs. Full width, the inset panel reads as an empty field
  // rather than a control at desktop widths, and every page that uses it inherits that.
  const edgeButton = (side: 'start' | 'end') => (
    <button
      type="button"
      aria-label={side === 'start' ? t('ui.tabs.scrollStart') : t('ui.tabs.scrollEnd')}
      onClick={() => nudge(side === 'start' ? -1 : 1)}
      className={cx(
        'absolute inset-y-1 z-20 grid w-7 place-items-center rounded-md text-neutral-500',
        'hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:outline-none',
        'dark:text-neutral-400 dark:hover:text-neutral-100',
        '[@media(pointer:coarse)]:w-11',
        side === 'start' ? 'start-0' : 'end-0',
      )}
    >
      {side === 'start' ? (
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
      ) : (
        <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
      )}
    </button>
  )

  return (
    <div className="panel-inset relative w-fit max-w-full p-1">
      {edges.start && edgeButton('start')}
      {edges.end && edgeButton('end')}
      <div
        ref={container}
        role="tablist"
        aria-label={label}
        style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
        className="scroll-x relative flex max-w-full scroll-px-6 gap-1"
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
              disabled={Boolean(item.disabled) && !unavailable(item)}
              aria-disabled={unavailable(item) ? true : undefined}
              aria-describedby={unavailable(item) ? `${listId}-${item.key}-why` : undefined}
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
              {unavailable(item) && (
                <span id={`${listId}-${item.key}-why`} className="sr-only">
                  {item.disabledReason}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
