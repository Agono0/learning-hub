'use client'

/**
 * Branched navigation — the app's main menu (desktop sidebar and the phone "All sections"
 * sheet).
 *
 * Adapted from React Bits' BranchedMenu (https://reactbits.dev/micro/branched-menu,
 * © 2026 David Haz, MIT + Commons Clause v1.0: use inside a product is permitted, the
 * component itself may not be sold or redistributed as a component). Adapted, not
 * vendored: this renders `nav.ts` through Next `<Link>` (navigation stays link-reachable
 * and the existing Playwright specs keep clicking real anchors), takes its labels from the
 * i18n catalog, mirrors itself in RTL, and takes every duration, easing and colour from the
 * project's tokens instead of the original's inline hex palette and Hugeicons dependency.
 *
 * Why a branch drawing instead of a plain list: the sidebar carries 5 groups and ~80
 * destinations, and the group is the thing a learner navigates by. A trunk with one branch
 * per destination makes the group boundary visible without a boxed accordion, and the accent
 * "reach" stroke draws from the trunk to the page you are on, so the active item is legible
 * at a glance in both themes.
 *
 * Motion (docs/ui-design-signature.md §5, and the calm motion system):
 *  - Only `stroke-dashoffset` (the reach draw) and `top`/`opacity` (the group marker glide)
 *    are animated. Neither changes layout while it moves, so CLS stays 0.
 *  - Durations come from the CSS tokens (`--duration-base`, `--duration-fast`) and easing
 *    from `--ease-enter`; no magic numbers.
 *  - `prefers-reduced-motion` and e-ink both fall back to an instant draw with no glide
 *    (`useReducedMotion` + the global kill switch), never to a hidden state: with motion off
 *    the reach simply sits at its final offset.
 *  - Expansion itself is instant, like the disclosure it replaces: a fold that animates its
 *    own height is a layout animation on a navigation surface, which the motion law bans.
 *
 * SSR/hydration: the server and the first client render agree — `collapsed` arrives from the
 * caller (whose initial state matches the server constant), and nothing here reads
 * `matchMedia`, storage or `window` during render (the touch row pitch is applied in a
 * layout effect, before paint).
 */

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronRight } from 'lucide-react'
import {
  NAV,
  isActive,
  navGroupLabel,
  navItemLabel,
  type NavGroup,
  type NavItem,
  type NavTranslate,
} from '@/components/nav'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { MotionSurface } from '@/motion'
import './nav-lane-catalogs'

/** Geometry of the branch drawing, in CSS pixels. Constant so the SVG can be laid out
 * without measuring: the panel height follows from the row count, not from the DOM. */
const PAD = 6
/** Row pitch on a fine pointer, and on a coarse one (the 44px touch target). The drawing and
 * the rows must share one pitch: the rows carry `min-h-11` on touch, so a drawing laid out for
 * 34px drifts 10px per row against them. */
export const ROW_FINE = 34
export const ROW_COARSE = 44
const COARSE_QUERY = '(pointer: coarse)'
const TRUNK = 10
const INDENT = 28
const RADIUS = 9
const LINE_W = 1.25
const MARK_H = 16

/** The daily core of the Learn group. Its long tail folds into one disclosure, so the first
 * view of the sidebar stays calm. Same list the sidebar used before this component. */
const DAILY_LEARN_HREFS = ['/', '/review', '/courses', '/decks', '/reading', '/planner', '/metrics']

/**
 * Isomorphic layout effect: `useLayoutEffect` on the client, `useEffect` on the server, so
 * the `renderToString` integration tests do not log React's server-side layout-effect
 * warning. On the client it still runs before paint, so the marker never flashes at a stale
 * offset.
 */
const useIsoLayoutEffect: typeof useLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

const rowY = (k: number, row: number) => PAD + k * row + row / 2

/** Horizontal branch from the trunk to one destination row. */
const branchPath = (k: number, row: number) =>
  `M ${TRUNK} ${rowY(k, row) - RADIUS} A ${RADIUS} ${RADIUS} 0 0 0 ${TRUNK + RADIUS} ${rowY(k, row)} H ${INDENT - 2}`

/** Trunk from the top of the panel down to the last branch. */
const trunkPath = (n: number, row: number) => `M ${TRUNK} 0 V ${rowY(n - 1, row) - RADIUS}`

/** Trunk down to one row, then along its branch: the "you are here" stroke. */
const reachPath = (k: number, row: number) =>
  `M ${TRUNK} 0 V ${rowY(k, row) - RADIUS} A ${RADIUS} ${RADIUS} 0 0 0 ${TRUNK + RADIUS} ${rowY(k, row)} H ${INDENT - 2}`

/** Path length of {@link reachPath}, for the dash-array that draws it. */
const reachLength = (k: number, row: number) =>
  rowY(k, row) - RADIUS + (Math.PI * RADIUS) / 2 + (INDENT - 2 - TRUNK - RADIUS)

/**
 * The row pitch for the current pointer. The first render is always the fine pitch, so the
 * server and the first client render agree; the layout effect switches to the coarse pitch
 * before paint and follows later changes (a tablet docked to a keyboard).
 */
function useRowPitch(): number {
  const [row, setRow] = useState(ROW_FINE)
  useIsoLayoutEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(COARSE_QUERY)
    const sync = () => setRow(mq.matches ? ROW_COARSE : ROW_FINE)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])
  return row
}

export interface BranchedNavProps {
  /** Current route, for `aria-current` and the auto-expanded group. */
  pathname: string | null
  /**
   * Group ids currently collapsed. The caller owns the state (it persists to settings and
   * localStorage); this component only reports toggles.
   */
  collapsed?: string[]
  /** Called with the group id when its disclosure is toggled. */
  onToggleGroup?: (group: string) => void
  /**
   * `sidebar` keeps the Learn split with the "More ways to learn" fold; `sheet` shows every
   * destination of every group (the phone menu is the whole map, and it scrolls).
   */
  variant?: 'sidebar' | 'sheet'
  /** Called after a destination is chosen (the phone sheet closes itself). */
  onNavigate?: () => void
  /** Translator in the shape `createTranslator(locale).t` returns. */
  t: NavTranslate
  className?: string
}

interface DestinationRow {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const toRow = (item: NavItem, t: NavTranslate): DestinationRow => ({
  href: item.href,
  label: navItemLabel(item, t),
  icon: item.icon,
})

/** One group's branch drawing plus its destination rows. */
function BranchGroup({
  id,
  rows,
  activeRow,
  pathname,
  reduced,
  t,
  onNavigate,
  fold,
}: {
  id: string
  rows: DestinationRow[]
  /** Index of the current page inside `rows`, or -1. */
  activeRow: number
  pathname: string | null
  reduced: boolean
  t: NavTranslate
  onNavigate?: () => void
  /** The optional disclosure holding the group's long tail (sidebar, Learn only). */
  fold?: { items: DestinationRow[] }
}) {
  const pitch = useRowPitch()
  const height = PAD * 2 + rows.length * pitch
  const draw = reduced ? '0ms' : 'var(--duration-base)'

  return (
    <div id={id}>
      <div className="relative" style={{ height }}>
        <span
          aria-hidden="true"
          data-nav-drawing=""
          className="pointer-events-none absolute inset-y-0 start-0 rtl:-scale-x-100"
          style={{ width: INDENT }}
        >
          <svg width={INDENT} height={height} className="overflow-visible" aria-hidden="true">
            <path
              d={trunkPath(rows.length, pitch)}
              fill="none"
              stroke="var(--hub-border-strong)"
              strokeWidth={LINE_W}
              strokeLinecap="round"
            />
            {rows.map((row, k) => (
              <path
                key={`branch-${row.href}`}
                d={branchPath(k, pitch)}
                fill="none"
                stroke="var(--hub-border-strong)"
                strokeWidth={LINE_W}
                strokeLinecap="round"
              />
            ))}
            {rows.map((row, k) => (
              <path
                key={`reach-${row.href}`}
                d={reachPath(k, pitch)}
                fill="none"
                stroke="var(--ac-mid)"
                strokeWidth={LINE_W}
                strokeLinecap="round"
                strokeDasharray={reachLength(k, pitch)}
                strokeDashoffset={k === activeRow ? 0 : reachLength(k, pitch)}
                style={{ transition: `stroke-dashoffset ${draw} var(--ease-enter)` }}
              />
            ))}
          </svg>
        </span>

        {rows.map((row, k) => {
          const active = k === activeRow
          const Icon = row.icon
          return (
            <Link
              key={row.href}
              href={row.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              title={row.label}
              className={`[@media(pointer:coarse)]:min-h-11 flex items-center gap-2 rounded-lg pe-2 text-sm transition-colors ${
                active
                  ? 'font-medium text-ac-text dark:text-indigo-300'
                  : 'text-tertiary hover:bg-neutral-100 dark:text-faint dark:hover:bg-(--hub-panel-2)'
              }`}
              style={{ height: pitch, paddingInlineStart: INDENT }}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{row.label}</span>
            </Link>
          )
        })}
      </div>

      {fold ? (
        <details
          className="group/more mt-0.5"
          open={fold.items.some((r) => isActive(pathname, r.href))}
        >
          <summary className="[@media(pointer:coarse)]:min-h-11 mb-0.5 flex cursor-pointer list-none items-center justify-between rounded-lg px-2 py-1.5 text-sm text-tertiary transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2) [&::-webkit-details-marker]:hidden">
            <span>{t('shell.learn.more')}</span>
            <span className="flex items-center gap-1">
              <span className="rounded-full bg-neutral-200/70 px-1.5 text-9 tabular-nums dark:bg-(--hub-border)">
                {fold.items.length}
              </span>
              <ChevronDown className="h-3 w-3 transition-transform group-open/more:rotate-180" />
            </span>
          </summary>
          {fold.items.map((row) => {
            const active = isActive(pathname, row.href)
            const Icon = row.icon
            return (
              <Link
                key={row.href}
                href={row.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                title={row.label}
                className={`[@media(pointer:coarse)]:min-h-11 mb-0.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                  active
                    ? 'font-medium text-ac-text dark:text-indigo-300'
                    : 'text-tertiary hover:bg-neutral-100 dark:text-faint dark:hover:bg-(--hub-panel-2)'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{row.label}</span>
              </Link>
            )
          })}
        </details>
      ) : null}
    </div>
  )
}

/**
 * The main menu. Renders every `nav.ts` group as a trunk with one branch per destination,
 * a gliding accent marker that shows which group holds the current page, and an accent reach
 * stroke drawn to the current destination.
 */
export function BranchedNav({
  pathname,
  collapsed = [],
  onToggleGroup,
  variant = 'sidebar',
  onNavigate,
  t,
  className = '',
}: BranchedNavProps) {
  const reduced = useReducedMotion()
  const baseId = useId()
  const heads = useRef<(HTMLButtonElement | null)[]>([])
  const marker = useRef<HTMLSpanElement>(null)

  const groupOpen = (section: NavGroup) => {
    if (variant === 'sheet') return true
    const hasActive = section.items.some((i) => isActive(pathname, i.href))
    return !collapsed.includes(section.group) || hasActive
  }

  const activeSection = NAV.findIndex((s) => s.items.some((i) => isActive(pathname, i.href)))

  // Glide the group marker to the group that holds the current page. Layout effect so the
  // marker never paints at a stale offset; `top` is the only animated property and the
  // element is out of flow, so this cannot shift the page.
  useIsoLayoutEffect(() => {
    const el = marker.current
    if (!el) return
    const head = activeSection >= 0 ? heads.current[activeSection] : null
    const open = activeSection >= 0 && groupOpen(NAV[activeSection])
    if (!head || !open) {
      el.style.opacity = '0'
      return
    }
    el.style.top = `${head.offsetTop + (head.offsetHeight - MARK_H) / 2}px`
    el.style.opacity = '1'
  })

  return (
    <MotionSurface
      id={variant === 'sheet' ? 'nav.sheet' : 'nav.sidebar'}
      className={`relative ${className}`}
    >
      <span
        ref={marker}
        aria-hidden="true"
        className="absolute start-0 z-[1] w-0.5 rounded-[1px] opacity-0"
        style={{
          height: MARK_H,
          background: 'var(--ac-mid)',
          transition: reduced
            ? 'opacity var(--duration-fast) linear'
            : 'top var(--duration-base) var(--ease-enter), opacity var(--duration-fast) linear',
        }}
      />

      {NAV.map((section, index) => {
        const open = groupOpen(section)
        const split = variant === 'sidebar' && section.group === 'Learn'
        const all = section.items.map((item) => toRow(item, t))
        const rows = split ? all.filter((r) => DAILY_LEARN_HREFS.includes(r.href)) : all
        const rest = split ? all.filter((r) => !DAILY_LEARN_HREFS.includes(r.href)) : []
        const activeRow = rows.findIndex((r) => isActive(pathname, r.href))
        const panelId = `${baseId}-${index}`

        return (
          <div key={section.group} className="flex flex-col">
            {variant === 'sheet' ? (
              <div className="pt-2 pb-1 text-11 font-semibold uppercase tracking-widest text-faint rtl:tracking-normal">
                {navGroupLabel(section.group, t)}
              </div>
            ) : (
              <button
                ref={(el) => {
                  heads.current[index] = el
                }}
                type="button"
                onClick={() => onToggleGroup?.(section.group)}
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                className="[@media(pointer:coarse)]:min-h-11 flex w-full items-center justify-between rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-widest text-faint transition-colors hover:bg-neutral-100 hover:text-neutral-600 rtl:tracking-normal dark:hover:bg-(--hub-panel-2) dark:hover:text-secondary"
              >
                <span>{navGroupLabel(section.group, t)}</span>
                <span className="flex items-center gap-1">
                  {!open && (
                    <span className="rounded-full bg-neutral-200/70 px-1.5 text-9 tabular-nums text-tertiary dark:bg-(--hub-border)">
                      {section.items.length}
                    </span>
                  )}
                  {open ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3 rtl:-scale-x-100" />
                  )}
                </span>
              </button>
            )}

            {open ? (
              <BranchGroup
                id={panelId}
                rows={rows}
                activeRow={activeRow}
                pathname={pathname}
                reduced={reduced}
                t={t}
                onNavigate={onNavigate}
                fold={rest.length > 0 ? { items: rest } : undefined}
              />
            ) : null}
          </div>
        )
      })}
    </MotionSurface>
  )
}
