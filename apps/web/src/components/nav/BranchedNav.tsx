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
 * `matchMedia`, storage or `window` during render.
 */

import React, { useEffect, useId, useLayoutEffect, useRef } from 'react'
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

/** Geometry of the branch drawing, in CSS pixels.
 *
 * The row pitch is NOT a constant here. It is the CSS variable `--nav-row`, set once on the nav
 * root: 34px for a fine pointer, 44px for a coarse one (the touch target). The panel height,
 * the trunk, every branch and the row's own height all read that one variable, so they cannot
 * disagree. (They used to: rows were `min-h-11` on touch while the drawing assumed 34px, and one
 * group's rows painted over the next.) Only horizontal geometry and the corner radius are
 * numbers, because those do not depend on the row. */
const PAD = 6
const TRUNK = 10
const INDENT = 28
const RADIUS = 9
const LINE_W = 1.25
const MARK_H = 16

/** The row pitch variable and the pointer rule that sets it. */
const ROW = 'var(--nav-row)'
const ROW_VARS = '[--nav-row:34px] [@media(pointer:coarse)]:[--nav-row:44px]'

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

/** Centre of row k from the top of its group, as a CSS length. */
const rowCentre = (k: number) => `calc(${PAD}px + ${k} * ${ROW} + ${ROW} / 2)`

/** Branch from the trunk to a row, drawn about the row's centre line (y = 0). The svg is 2px
 * tall and its content shifted 1px, because browsers do not paint a zero-height svg. */
const BRANCH = `M ${TRUNK} ${-RADIUS} A ${RADIUS} ${RADIUS} 0 0 0 ${TRUNK + RADIUS} 0 H ${INDENT - 2}`

/** Length of {@link BRANCH}, for the dash-array that draws the accent copy of it. */
const BRANCH_LENGTH = (Math.PI * RADIUS) / 2 + (INDENT - 2 - TRUNK - RADIUS)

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
  /**
   * The sections to render. Defaults to the whole list; the caller passes the visible list so a
   * viewer-dependent entry is decided once, in one place.
   */
  sections?: NavGroup[]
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
  const height = `calc(${PAD * 2}px + ${rows.length} * ${ROW})`
  const draw = reduced ? '0ms' : 'var(--duration-base)'
  const stroke = { width: LINE_W, left: TRUNK - LINE_W / 2 }

  return (
    <div id={id}>
      <div className="relative" style={{ height }}>
        <span
          aria-hidden="true"
          data-nav-drawing=""
          className="pointer-events-none absolute inset-y-0 start-0 rtl:-scale-x-100"
          style={{ width: INDENT }}
        >
          <span
            className="absolute top-0 rounded-full"
            style={{
              ...stroke,
              height: `calc(${rowCentre(rows.length - 1)} - ${RADIUS}px)`,
              background: 'var(--hub-border-strong)',
            }}
          />
          {rows.map((row, k) => (
            <React.Fragment key={`branch-${row.href}`}>
              <span
                className="absolute top-0 origin-top rounded-full"
                style={{
                  ...stroke,
                  height: `calc(${rowCentre(k)} - ${RADIUS}px)`,
                  background: 'var(--ac-mid)',
                  transform: `scaleY(${k === activeRow ? 1 : 0})`,
                  transition: `transform ${draw} var(--ease-enter)`,
                }}
              />
              <svg
                width={INDENT}
                height={2}
                className="absolute start-0 overflow-visible"
                style={{ top: `calc(${rowCentre(k)} - 1px)` }}
                aria-hidden="true"
              >
                <g transform="translate(0 1)">
                  <path
                    d={BRANCH}
                    fill="none"
                    stroke="var(--hub-border-strong)"
                    strokeWidth={LINE_W}
                    strokeLinecap="round"
                  />
                  <path
                    d={BRANCH}
                    fill="none"
                    stroke="var(--ac-mid)"
                    strokeWidth={LINE_W}
                    strokeLinecap="round"
                    strokeDasharray={BRANCH_LENGTH}
                    strokeDashoffset={k === activeRow ? 0 : BRANCH_LENGTH}
                    style={{ transition: `stroke-dashoffset ${draw} var(--ease-enter)` }}
                  />
                </g>
              </svg>
            </React.Fragment>
          ))}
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
              className={`flex items-center gap-2 rounded-lg pe-2 text-sm transition-colors ${
                active
                  ? 'font-medium text-ac-text dark:text-indigo-300'
                  : 'text-tertiary hover:bg-neutral-100 dark:text-faint dark:hover:bg-(--hub-panel-2)'
              }`}
              style={{ height: ROW, paddingInlineStart: INDENT }}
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
  sections = NAV,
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

  const activeSection = sections.findIndex((s) => s.items.some((i) => isActive(pathname, i.href)))

  // Glide the group marker to the group that holds the current page. Layout effect so the
  // marker never paints at a stale offset; `top` is the only animated property and the
  // element is out of flow, so this cannot shift the page.
  useIsoLayoutEffect(() => {
    const el = marker.current
    if (!el) return
    const head = activeSection >= 0 ? heads.current[activeSection] : null
    const open = activeSection >= 0 && groupOpen(sections[activeSection])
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
      className={`relative ${ROW_VARS} ${className}`}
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

      {sections.map((section, index) => {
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
                className="[@media(pointer:coarse)]:min-h-11 flex w-full items-center justify-between rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-widest text-faint transition-colors hover:bg-neutral-100 hover:text-neutral-600 rtl:tracking-normal dark:hover:bg-(--hub-panel-2) dark:hover:text-secondary h-6 [@media(pointer:coarse)]:min-h-11"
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
