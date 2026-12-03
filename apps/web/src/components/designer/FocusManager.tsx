'use client'

/**
 * The designer focus manager (DSG-300): the React side of `packages/core/src/a11y/focus-order.ts`.
 *
 * The rule module decides and this file only wires the decisions to the DOM. Before it existed the
 * rules were unreachable: `focus-order.ts` named this file in its own docblock, the file was never
 * written, and nothing in the app could consult a single one of its functions. Every rule now has a
 * DOM consequence here:
 *
 * - rule 1 (tab order): the cells render in `focusOrder()`, so DOM order is reading order in LTR
 *   and RTL, whatever order the caller passed the widgets in.
 * - rule 2 (one stop per widget): a widget with more than `FOCUS_COLLAPSE_THRESHOLD` interactive
 *   children is measured in the DOM after mount, collapsed by `tabStops()`, and navigated with the
 *   arrow keys (mirrored in RTL).
 * - rule 3 (skip links): `skipLinks()` names the first widget; the second link is the shell's
 *   existing `SkipToNavigation`, so it returns to whichever navigation landmark is visible.
 * - rule 6 (error cards): an errored widget keeps its retry button as a stop because the collapse
 *   only ever hides children past the first, and `errorCardTabStops()` is what marks them.
 * - rule 7 (focus after a layout change): `focusAfterLayoutChange()` keeps the focused widget,
 *   moves to the nearest survivor when it is gone, and announces the move.
 *
 * Rule 4 (never focus an unmounted widget) and rule 5 (no traps outside dialogs) hold by
 * construction: only widgets the caller passes are rendered, and nothing here contains focus.
 */

import React, { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import {
  FOCUS_GRID_COLUMNS,
  errorCardTabStops,
  focusAfterLayoutChange,
  focusOrder,
  skipLinks,
  tabStops,
  type FocusablePlacement,
  type SurfaceDirection,
} from '@learning-hub/core/a11y/focus-order'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useAnnounce } from '@/ui/LiveAnnouncer'
import { SkipToNavigation } from '@/components/SkipToNavigation'

/**
 * What can take a tab stop inside a widget, whether or not it carries a `tabindex` right now. The
 * collapse writes `tabindex` onto these elements, so the selector must not depend on it.
 */
const FOCUSABLE_SELECTOR =
  'a[href],button,input,select,textarea,[contenteditable="true"],[tabindex]'

function focusablesIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  )
}

export interface FocusManagerItem {
  /** Placement id. The cell exposes it as `data-focus-widget`. */
  id: string
  /** Read out when focus is moved onto this widget after a layout change. */
  title: string
  /** Logical grid position from the resolved slot, counted from the inline start edge. */
  x: number
  y: number
  w?: number
  /** Grid placement for the cell (`gridColumn` / `gridRow`). */
  style?: React.CSSProperties
  /** True while the widget is showing its error card. */
  errored?: boolean
  node: ReactNode
}

export interface FocusManagerProps {
  items: readonly FocusManagerItem[]
  direction?: SurfaceDirection
  columns?: number
  className?: string
  style?: React.CSSProperties
  /** Locale override; defaults to the stored `language.locale` setting. */
  locale?: string
  /** Fires with the event the spec names for tests (`designer.focus.moved`). */
  onFocusMoved?: (event: { from: string; to: string }) => void
  /** Test hook for the surface element; the dashboard keeps its `dashboard-grid` id. */
  testId?: string
}

/** The DOM id a skip link and a focus move both target. */
export function focusCellId(id: string): string {
  return `focus-widget-${id}`
}

export function FocusManager({
  items,
  direction = 'ltr',
  columns = FOCUS_GRID_COLUMNS,
  className,
  style,
  locale,
  onFocusMoved,
  testId,
}: FocusManagerProps) {
  const storedLocale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale ?? storedLocale), [locale, storedLocale])
  const announce = useAnnounce()
  const surface = useRef<HTMLDivElement | null>(null)
  const previousOrder = useRef<string[]>([])
  const focused = useRef<string | null>(null)

  const placements: FocusablePlacement[] = useMemo(
    () => items.map(({ id, x, y, w, errored }) => ({ id, x, y, w, errored })),
    [items],
  )
  const order = useMemo(
    () => focusOrder(placements, { direction, columns }),
    [placements, direction, columns],
  )
  const skip = useMemo(
    () => skipLinks(placements, { direction, columns }),
    [placements, direction, columns],
  )
  const orderKey = order.join('|')
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])

  const cells = useCallback((): Map<string, HTMLElement> => {
    const found = new Map<string, HTMLElement>()
    const root = surface.current
    if (!root) return found
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('[data-focus-widget]'))) {
      found.set(el.dataset.focusWidget ?? '', el)
    }
    return found
  }, [])

  /**
   * Rule 2 and rule 6. The interactive-child count is measured here because the DOM is the only
   * place it is true; the threshold, the collapse decision and the errored-widget stops all come
   * from the rule module.
   */
  useEffect(() => {
    const found = cells()
    const measured = placements.map((placement) => ({
      ...placement,
      interactiveChildren: (found.get(placement.id)
        ? focusablesIn(found.get(placement.id)!)
        : []
      ).length,
    }))
    const stops = new Map(
      tabStops(measured, { direction, columns }).map((stop) => [stop.id, stop.collapsed]),
    )
    for (const id of errorCardTabStops(measured)) stops.set(id, false)
    for (const [id, collapsed] of stops) {
      const cell = found.get(id)
      if (!cell) continue
      const children = focusablesIn(cell)
      if (collapsed) {
        children.forEach((child, index) => {
          if (child.dataset.focusTabindex === undefined) {
            child.dataset.focusTabindex = child.getAttribute('tabindex') ?? ''
          }
          child.tabIndex = index === 0 ? 0 : -1
        })
        cell.dataset.focusCollapsed = 'true'
      } else {
        children.forEach((child) => {
          const before = child.dataset.focusTabindex
          if (before === undefined) return
          if (before) child.setAttribute('tabindex', before)
          else child.removeAttribute('tabindex')
          delete child.dataset.focusTabindex
        })
        delete cell.dataset.focusCollapsed
      }
    }
  }, [placements, direction, columns, orderKey, cells])

  /** Remember which widget holds focus, so a layout change can move it deliberately. */
  useEffect(() => {
    const root = surface.current
    if (!root) return
    const remember = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      focused.current = target.closest<HTMLElement>('[data-focus-widget]')?.dataset.focusWidget ?? null
    }
    root.addEventListener('focusin', remember)
    return () => root.removeEventListener('focusin', remember)
  }, [])

  /** Rule 7: keep the focused widget, or move to the nearest survivor and say so. */
  useEffect(() => {
    const before = focused.current
    const previous = previousOrder.current
    previousOrder.current = order
    if (!before || order.includes(before)) return
    const move = focusAfterLayoutChange(previous, before, placements, { direction, columns })
    if (!move.id) return
    const cell = cells().get(move.id)
    cell?.focus()
    if (!move.announce) return
    announce(t('designer.focus.moved', { title: byId.get(move.id)?.title ?? move.id }))
    onFocusMoved?.({ from: before, to: move.id })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the order is the layout change.
  }, [orderKey])

  /** Rule 2: inside a collapsed widget the arrow keys walk its children, mirrored in RTL. */
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      const cell = target.closest<HTMLElement>('[data-focus-collapsed="true"]')
      if (!cell) return
      const children = focusablesIn(cell)
      const index = children.indexOf(target)
      if (children.length < 2 || index < 0) return
      const forward = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      let next: number | null = null
      if (event.key === forward || event.key === 'ArrowDown') next = index + 1
      else if (event.key === back || event.key === 'ArrowUp') next = index - 1
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = children.length - 1
      if (next === null) return
      const clamped = Math.min(children.length - 1, Math.max(0, next))
      if (clamped === index) return
      event.preventDefault()
      children[clamped]?.focus()
    },
    [direction],
  )

  return (
    <>
      {skip.toWidgets && (
        <a
          href={`#${focusCellId(skip.toWidgets)}`}
          className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-lg focus-visible:bg-indigo-600 focus-visible:px-3 focus-visible:py-2.5 focus-visible:text-sm focus-visible:font-medium focus-visible:text-white focus-visible:shadow-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
        >
          {t('designer.focus.skipToWidgets')}
        </a>
      )}
      <div
        ref={surface}
        onKeyDown={onKeyDown}
        className={className}
        style={style}
        data-focus-surface=""
        data-testid={testId}
      >
        {order.map((id) => {
          const item = byId.get(id)
          if (!item) return null
          return (
            <div
              key={id}
              id={focusCellId(id)}
              data-focus-widget={id}
              tabIndex={-1}
              className="min-w-0 outline-none"
              style={item.style}
            >
              {item.node}
            </div>
          )
        })}
      </div>
      <SkipToNavigation label={t('shell.skipNav')} />
    </>
  )
}
