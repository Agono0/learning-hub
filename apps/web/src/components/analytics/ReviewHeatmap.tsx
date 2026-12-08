'use client'

/**
 * ReviewHeatmap (RH-001) — one cell per day of real review activity, with the
 * three ranges a learner asks for:
 *
 * - **Year**: GitHub's contribution shape — 53 week columns, weekdays as rows,
 *   month labels along the top, Mon/Wed/Fri down the side.
 * - **Month**: the same grid read as a calendar, so a month looks like a month.
 * - **Week**: seven cells, wide enough to print the counts.
 *
 * Data comes from `GET /api/review/heatmap`, which reads the revlog for the
 * range's day window. Nothing here invents activity: a day with no reviews is a
 * level-0 cell and a day after today is a placeholder, so an empty history draws
 * an empty grid rather than a plausible shape.
 *
 * Direction: DOM order is chronological and the layout follows the document's
 * direction. In Arabic the oldest week sits at the right, reading right-to-left
 * runs forward in time, and the weekday axis and month labels move with it —
 * nothing is mirrored by hand, so the grid cannot flip into nonsense.
 *
 * Phone width: the month and week grids fit any phone. The year grid cannot —
 * 53 legible columns need ~630px — so it scrolls inside `.scroll-x` and opens
 * scrolled to the newest week, the end a person looks at.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAppFormatters } from '@/lib/format'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { cx, Skeleton } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { LoadFailure } from '@/ui/LoadFailure'
import {
  buildReviewHeatmap,
  reviewHeatmapRangeSchema,
  type ReviewHeatmapCell,
  type ReviewHeatmapRange,
} from '@learning-hub/core/metrics'
import {
  newestScrollLeft,
  stripEdges,
  stripFadeSides,
  stripMask,
  type StripScrollMode,
} from './review-heatmap-strip'

/** Where the chosen range is remembered between visits. */
const RANGE_STORAGE_KEY = 'lh-review-heatmap-range'

/** Cell size and gap in the year grid, in px. 10px stays legible for four shades. */
const CELL = 10
const GAP = 2
const PITCH = CELL + GAP

/** Month-label row above the year grid, in px (keeps the weekday axis aligned). */
const MONTH_AXIS = 16

/** How much accent each shade carries. Level 0 is the panel's own sunken surface. */
const LEVEL_MIX: Record<1 | 2 | 3 | 4, number> = { 1: 25, 2: 45, 3: 65, 4: 88 }

/** Response of GET /api/review/heatmap. */
interface ReviewHeatmapResponse {
  range: ReviewHeatmapRange
  today: string
  from: string
  to: string
  days: { day: string; count: number }[]
  summary: {
    total: number
    activeDays: number
    longestRun: number
    currentStreak: number
    busiestDay: { day: string; count: number } | null
  }
  history: { firstDay: string | null; daysWithReviews: number }
}

/** The shade one cell carries: a tint of the palette accent, or the sunken surface. */
function shadeStyle(level: ReviewHeatmapCell['level']): { backgroundColor: string } | undefined {
  if (level === 0) return undefined
  return {
    backgroundColor: `color-mix(in oklab, var(--ac-strong) ${LEVEL_MIX[level]}%, transparent)`,
  }
}

/**
 * Finds which sign convention this engine uses for scrollLeft in an RTL box. Setting a negative
 * value and reading it back tells the two apart: a modern engine keeps it, an older one clamps it
 * to 0. Called only when the strip is opened, never on scroll, so it never moves what the member
 * is looking at.
 */
function probeRtlMode(el: HTMLElement, max: number): StripScrollMode {
  if (max <= 0) return 'rtl-negative'
  el.scrollLeft = -max
  return el.scrollLeft < 0 ? 'rtl-negative' : 'rtl-positive'
}

export function ReviewHeatmap() {
  const { t, locale } = useAppTranslator()
  // Digits are a preference, not a locale: the counts inside `t()` already follow it because they
  // are passed as numbers, and these two grids print a day number by hand.
  const fmt = useAppFormatters()
  const [range, setRange] = useState<ReviewHeatmapRange>('year')
  const [restored, setRestored] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  // The stored range is read once, after mount: the server cannot see localStorage,
  // so the first client paint has to match its markup. No query runs before then.
  useEffect(() => {
    try {
      const parsed = reviewHeatmapRangeSchema.safeParse(
        window.localStorage.getItem(RANGE_STORAGE_KEY),
      )
      if (parsed.success) setRange(parsed.data)
    } catch {
      // Storage blocked (private mode, quota): the choice stays for this visit only.
    }
    setRestored(true)
  }, [])

  const chooseRange = (next: ReviewHeatmapRange) => {
    setRange(next)
    try {
      window.localStorage.setItem(RANGE_STORAGE_KEY, next)
    } catch {
      // Same as above: a lost preference is not a broken page.
    }
  }

  const q = useQuery({
    queryKey: ['review-heatmap', range],
    queryFn: () => apiGet<ReviewHeatmapResponse>('/api/review/heatmap', { range }),
    enabled: restored,
  })

  const grid = useMemo(() => {
    const data = q.data
    if (!data) return null
    return buildReviewHeatmap(
      data.days.map((d) => ({ day: d.day, value: d.count })),
      data.range,
      data.today,
    )
  }, [q.data])

  const weekdayFmt = useMemo(() => new Intl.DateTimeFormat(locale, { weekday: 'short' }), [locale])
  const monthFmt = useMemo(() => new Intl.DateTimeFormat(locale, { month: 'short' }), [locale])

  /** Weekday name for a Monday-based row (2026-01-05 is a Monday). */
  const weekdayName = (row: number) => weekdayFmt.format(new Date(Date.UTC(2026, 0, 5 + row)))
  const monthName = (month: number) => monthFmt.format(new Date(Date.UTC(2026, month - 1, 1)))
  const dayOfMonth = (day: string) => day.slice(8)

  /**
   * A day key as a person reads it: the reader's date pattern, in the reader's calendar and digits.
   * The key is ISO because that is how the server and the grid name a day, and that is the only
   * place it should appear: a raw `2026-07-18` in the middle of an Arabic sentence is a database
   * field read out loud, not a date.
   *
   * Built from the parts rather than from the string: `new Date('2026-07-18')` is UTC midnight and
   * prints the day before for anyone west of Greenwich.
   */
  const shapeDay = (day: string) => {
    const [year, month, date] = day.split('-').map(Number)
    return fmt.date(new Date(year, month - 1, date), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  // Which edges of the year strip still hide columns. The fade and the hint read this, so a phone
  // at 390px shows that there is more to scroll to, on the side that has it.
  const [strip, setStrip] = useState<{ left: boolean; right: boolean; hint: boolean }>({
    left: false,
    right: false,
    hint: false,
  })
  // The engine's sign convention for scrollLeft, found once per open (see probeRtlMode).
  const stripMode = useRef<StripScrollMode>('ltr')

  const syncStrip = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const rtl = getComputedStyle(el).direction === 'rtl'
    const edges = stripEdges(stripMode.current, el.scrollLeft, el.scrollWidth - el.clientWidth)
    const sides = stripFadeSides(rtl, edges)
    const hint = edges.hiddenOlder || edges.hiddenNewer
    // A scroll event fires every frame; keep the same object when nothing changed so the panel
    // does not re-render while the member scrolls.
    setStrip((prev) =>
      prev.left === sides.left && prev.right === sides.right && prev.hint === hint
        ? prev
        : { left: sides.left, right: sides.right, hint },
    )
  }, [])

  /**
   * What a screen reader hears for one day in the month and week grids: the date and the count.
   * A future day has no count yet, so it is read as its date alone.
   */
  const cellLabel = (cell: ReviewHeatmapCell) =>
    cell.future
      ? shapeDay(cell.day)
      : t('s4.el.rh.cell', { date: shapeDay(cell.day), count: cell.value })

  // Open the year grid at its newest end, whichever side that is in this direction. Scrolled all
  // the way, not just until the newest cell is visible: the last month's label is centred on that
  // column and overflows it, and `scrollIntoView` stopped half a label short of it. It runs after
  // the frame is laid out, so the width it reads already includes the month labels.
  useEffect(() => {
    const el = scroller.current
    if (!el || grid?.range !== 'year') return
    const frame = requestAnimationFrame(() => {
      const rtl = getComputedStyle(el).direction === 'rtl'
      const max = el.scrollWidth - el.clientWidth
      stripMode.current = rtl ? probeRtlMode(el, max) : 'ltr'
      el.scrollLeft = newestScrollLeft(stripMode.current, max)
      syncStrip()
    })
    return () => cancelAnimationFrame(frame)
  }, [grid, syncStrip])

  // Keeps the fade honest while the member scrolls, and when the box changes width (rotation,
  // the side panel opening). The scroll position itself is never moved here.
  useEffect(() => {
    const el = scroller.current
    if (!el || grid?.range !== 'year') return
    el.addEventListener('scroll', syncStrip, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncStrip)
    observer?.observe(el)
    return () => {
      el.removeEventListener('scroll', syncStrip)
      observer?.disconnect()
    }
  }, [grid, syncStrip])

  const summary = q.data?.summary
  const ariaKey =
    range === 'year'
      ? 's4.el.rh.aria.year'
      : range === 'month'
        ? 's4.el.rh.aria.month'
        : 's4.el.rh.aria.week'

  // One block per range. The year grid is a fixed 53 columns, so the card hugs its graph and the
  // legend lands on the grid's right edge rather than the far edge of a wide card. Month and week
  // are seven fluid columns, so they take a ceiling instead of a hug — a hug would size them by
  // the digits inside the cells.
  const widthClass =
    range === 'year'
      ? 'w-fit max-w-full'
      : range === 'month'
        ? 'w-full max-w-sm'
        : 'w-full max-w-xl'
  // The width of the year graph itself: 53 columns, the weekday axis, the gap between them and the
  // room the last month's label needs. The card hugs its graph, so the cap goes on the stats line
  // instead. Unclamped, that line is wider than the graph, it stretches the card, and the legend
  // ends up at the far edge of the panel instead of under the grid it explains. Capping it also
  // keeps the card off the scroll path, so the first column keeps its month label.
  const graphWidth =
    grid?.range === 'year' ? grid.columns * PITCH - GAP + 32 + 6 + MONTH_AXIS : undefined

  return (
    <section
      className={cx('panel space-y-3', widthClass)}
      aria-label={t('s4.el.rh.title')}
      data-testid="review-heatmap"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="label">{t('s4.el.rh.title')}</p>
          <p className="text-xs text-tertiary">{t('s4.el.rh.subtitle')}</p>
        </div>
        <Tabs<ReviewHeatmapRange>
          items={[
            { key: 'year', label: t('s4.el.rh.range.year') },
            { key: 'month', label: t('s4.el.rh.range.month') },
            { key: 'week', label: t('s4.el.rh.range.week') },
          ]}
          value={range}
          onChange={chooseRange}
          label={t('s4.el.rh.range.label')}
        />
      </div>

      {q.isError ? (
        <LoadFailure error={q.error} what={t('s4.el.rh.title')} onRetry={() => void q.refetch()} />
      ) : !grid || !summary || !q.data ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <>
          {/* The year grid is one picture. Month and week hold a real list of days, so they are a
              group whose cells stay reachable to assistive technology. */}
          <div
            role={range === 'year' ? 'img' : 'group'}
            aria-label={t(ariaKey, {
              from: shapeDay(q.data.from),
              to: shapeDay(q.data.to),
              // The year grid's column count is the number of weeks the picture covers. It goes in as
              // a number so the plural block picks the form and writes the reader's digits.
              ...(grid.range === 'year' ? { count: grid.columns } : {}),
            })}
          >
            {grid.range === 'year' ? (
              <div className="flex items-start gap-1.5">
                <div className="flex w-8 shrink-0 flex-col" style={{ paddingTop: MONTH_AXIS }}>
                  {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                    <span
                      key={row}
                      className="flex items-center justify-end text-xs leading-none text-tertiary"
                      style={{ height: CELL, marginBottom: GAP }}
                    >
                      {row === 0 || row === 2 || row === 4 ? weekdayName(row) : ''}
                    </span>
                  ))}
                </div>
                <div
                  className="scroll-x min-w-0 flex-1"
                  ref={scroller}
                  data-testid="review-heatmap-strip"
                  style={{
                    maskImage: stripMask(strip),
                    WebkitMaskImage: stripMask(strip),
                  }}
                >
                  {/* The trailing room is for the last month's label: it is centred on its column and
                      overflows the grid, and a scroll container clips what it does not measure. */}
                  <div style={{ width: grid.columns * PITCH - GAP, paddingInlineEnd: MONTH_AXIS }}>
                    <div className="relative" style={{ height: MONTH_AXIS }}>
                      {grid.monthStarts.map((mark) => (
                        <span
                          key={`${mark.year}-${mark.month}`}
                          className="absolute top-0 text-xs leading-none text-tertiary"
                          style={{ insetInlineStart: mark.column * PITCH }}
                        >
                          {monthName(mark.month)}
                        </span>
                      ))}
                    </div>
                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns: `repeat(${grid.columns}, ${CELL}px)`,
                        gridTemplateRows: `repeat(7, ${CELL}px)`,
                        gridAutoFlow: 'column',
                        gap: GAP,
                      }}
                    >
                      {grid.cells.map((cell) => (
                        <div
                          key={cell.day}
                          data-day={cell.day}
                          data-newest={cell.day === q.data.today ? '1' : undefined}
                          title={
                            cell.future
                              ? undefined
                              : t('s4.el.rh.cell', { date: shapeDay(cell.day), count: cell.value })
                          }
                          className={cx(
                            'rounded-[2px]',
                            cell.level === 0 &&
                              !cell.future &&
                              'bg-neutral-200/80 dark:bg-(--hub-panel-2)',
                            cell.future &&
                              'border border-dashed border-neutral-300 dark:border-(--hub-border)',
                          )}
                          style={{
                            gridColumn: cell.column + 1,
                            gridRow: cell.row + 1,
                            ...shadeStyle(cell.level),
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {grid.range === 'month' ? (
              <div>
                <div className="grid grid-cols-7 gap-1 pb-1">
                  {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                    <span
                      key={row}
                      className="text-center text-xs leading-none text-tertiary"
                      aria-hidden
                    >
                      {weekdayName(row)}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: grid.leadingBlanks }, (_, i) => (
                    <span key={`blank-${i}`} aria-hidden />
                  ))}
                  {grid.cells.map((cell) => (
                    <div
                      key={cell.day}
                      data-day={cell.day}
                      title={
                        cell.future
                          ? undefined
                          : t('s4.el.rh.cell', { date: shapeDay(cell.day), count: cell.value })
                      }
                      className={cx(
                        'flex aspect-square items-center justify-center rounded-md text-xs tabular-nums',
                        cell.future
                          ? 'border border-dashed border-neutral-300 text-faint dark:border-(--hub-border)'
                          : cell.level === 0
                            ? 'bg-neutral-100 text-tertiary dark:bg-(--hub-panel-2)'
                            : 'text-body',
                      )}
                      style={shadeStyle(cell.level)}
                    >
                      <span aria-hidden>
                        {fmt.number(Number(dayOfMonth(cell.day)), {
                          minimumIntegerDigits: 2,
                          useGrouping: false,
                        })}
                      </span>
                      <span className="sr-only">{cellLabel(cell)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {grid.range === 'week' ? (
              <div className="grid grid-cols-7 gap-1">
                {grid.cells.map((cell) => (
                  <div
                    key={cell.day}
                    data-day={cell.day}
                    title={
                      cell.future
                        ? undefined
                        : t('s4.el.rh.cell', { date: shapeDay(cell.day), count: cell.value })
                    }
                    className={cx(
                      'flex flex-col items-center gap-0.5 rounded-md px-0.5 py-1.5',
                      cell.future
                        ? 'border border-dashed border-neutral-300 dark:border-(--hub-border)'
                        : cell.level === 0
                          ? 'bg-neutral-100 dark:bg-(--hub-panel-2)'
                          : '',
                    )}
                    style={shadeStyle(cell.level)}
                  >
                    <span aria-hidden className="flex flex-col items-center gap-0.5">
                      <span className="text-xs leading-none text-tertiary">
                        {weekdayName(cell.row)}
                      </span>
                      <span className="text-xs leading-none text-tertiary tabular-nums">
                        {fmt.number(Number(dayOfMonth(cell.day)), {
                          minimumIntegerDigits: 2,
                          useGrouping: false,
                        })}
                      </span>
                      <span className="text-sm font-semibold leading-tight text-strong tabular-nums">
                        {cell.future ? '·' : t('s4.el.rh.count', { count: cell.value })}
                      </span>
                    </span>
                    <span className="sr-only">{cellLabel(cell)}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {grid.range === 'year' && strip.hint ? (
            <p className="text-xs text-tertiary" data-testid="review-heatmap-hint">
              {t('s4.el.rh.scrollHint')}
            </p>
          ) : null}

          <div
            className="flex flex-wrap items-center justify-between gap-2"
            style={graphWidth ? { maxWidth: graphWidth } : undefined}
          >
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
              <li>{t('s4.el.rh.summary.total', { count: summary.total })}</li>
              <li>{t('s4.el.rh.summary.activeDays', { count: summary.activeDays })}</li>
              <li>{t('s4.el.rh.summary.longestRun', { count: summary.longestRun })}</li>
              <li>
                {summary.busiestDay
                  ? t('s4.el.rh.summary.busiest', {
                      date: shapeDay(summary.busiestDay.day),
                      count: summary.busiestDay.count,
                    })
                  : t('s4.el.rh.summary.busiestNone')}
              </li>
            </ul>
            <div className="flex items-center gap-1 text-xs text-tertiary">
              <span>{t('s4.el.rh.legend.less')}</span>
              {([0, 1, 2, 3, 4] as const).map((level) => (
                <span
                  key={level}
                  aria-hidden
                  className={cx(
                    'h-2.5 w-2.5 rounded-[2px]',
                    level === 0 && 'bg-neutral-200/80 dark:bg-(--hub-panel-2)',
                  )}
                  style={shadeStyle(level)}
                />
              ))}
              <span>{t('s4.el.rh.legend.more')}</span>
            </div>
          </div>

          {summary.total === 0 ? (
            <p className="text-xs text-tertiary">{t('s4.el.rh.empty')}</p>
          ) : null}
        </>
      )}
    </section>
  )
}
