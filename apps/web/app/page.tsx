'use client'

/**
 * Today — the dashboard. Renders from the widget registry
 * (components/dashboard/widgets.tsx): first-party and plugin widgets appear by
 * registering there, and the learner reorders everything (persisted locally).
 * The page leads with the header (title + the one primary action), then the
 * quick-review strip — the header-first order is the audit's L3 fix (the
 * dashboard no longer opens with an unlabeled strip of controls). On mount the
 * content blocks (header, quick review, banners, widget rows) rise + fade in
 * once, in sequence (Entrance → ClayIn; transform/opacity only, stagger capped
 * <300ms — the loading skeletons and error callout stay instant).
 */
import React, { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, LayoutGrid, Sparkles, Sprout } from 'lucide-react'
import { levelFromXp } from '@learning-hub/core/xp'
import { nextFreshStart, streakBrokeWithinDays } from '@learning-hub/core/freshStart'
import { apiGet } from '@/lib/transport'
import { BentoGrid, Button, Callout, IconButton, PageHeader, Skeleton } from '@/ui'
import { TodayHeroTile, TodayStatTiles } from '@/components/dashboard/TodayHero'
import { DEFAULT_ORDER, useDashboardWidgets } from '@/components/dashboard/widgets'
import { DashboardGrid, useBreakpoint } from '@/components/dashboard/layout/DashboardGrid'
import { DashboardCustomizer } from '@/components/dashboard/layout/DashboardCustomizer'
import { LayoutSwitcher } from '@/components/dashboard/layout/LayoutSwitcher'
import { useDashboardLayout } from '@/lib/dashboard-layout'
import { useStoredSetting } from '@/lib/settings-store'
import { ErrorBoundary } from '@/ui'
import { InstallAffordance } from '@/ui/InstallAffordance'
import { classifyRequestError } from '@/lib/use-api-error'
import { QuickReviewWidget } from '@/components/QuickReviewWidget'
import { ProfileTunedBanner } from '@/components/dashboard/ProfileTunedBanner'
import { FirstRunChecklist } from '@/components/FirstRunChecklist'
import { NextUpCard } from '@/components/dashboard/NextUpCard'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { queryKeys } from '@/lib/query-keys'
import { useDashCopy } from '@/lib/dashboard-copy'
import { formatDate } from '@learning-hub/core/i18n/index'
import { formatCalendarDay } from '@/lib/app-locale'
import { staggerDelay } from '@/lib/motion'
import {
  dashboardView,
  dataAgeLabel,
  groupWidgetRows,
  rowClassName,
  rowKey,
} from '@/components/dashboard/layout'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'

/**
 * Fixed sequence slots for the dashboard's mount choreography. Each animated
 * block takes one slot; the motion foundation staggers slots 40ms apart and
 * caps the delay at 260ms (`staggerDelay`), keeping the whole entrance under
 * the 300ms motion-law budget. Slots are absolute (not sequential) so a
 * conditional banner that is absent never shifts the delays of later blocks.
 */
const ENTRANCE_SLOT = {
  header: 0,
  quickReview: 1,
  freshBanner: 2,
  nudge: 3,
  rowsBase: 4,
} as const

interface EntranceProps {
  /** Sequence slot for this block (`ENTRANCE_SLOT`). */
  step: number
  /** Content to reveal. */
  children: React.ReactNode
  /** Optional className forwarded to the rendered element (panel/grid classes live here). */
  className?: string
  /** Rendered tag. Defaults to `'div'`; widget rows use `'section'` to keep the DOM shape. */
  as?: 'div' | 'section'
}

/**
 * Dashboard entrance block: rises + fades in once, on mount, at its sequence
 * slot (`staggerDelay(step)` on the clay spring) — one-time list choreography
 * per the motion law (first render only).
 *
 * Why a wrapper instead of a bare `ClayIn`: the slot is captured on FIRST mount
 * (`useRef`), so later re-renders — the 30s dashboard poll, or widget reorders
 * that change a row's position — keep the same delay and never re-trigger the
 * rise (ClayIn re-animates when its `delayS` prop changes). SSR-safe: ClayIn
 * renders the final state server-side and animates client-side only when motion
 * is allowed (`motionOK`).
 */
function Entrance({ step, children, className, as = 'div' }: EntranceProps) {
  const stepRef = useRef(step)
  return (
    <MotionSurface
      id="dashboard.today"
      as={as}
      className={className}
      delayS={staggerDelay(stepRef.current)}
    >
      {children}
    </MotionSurface>
  )
}

/** Which landmark a fresh-start label names (the core labels are English prose). */
function freshReason(label: string): 'new-year' | 'new-month' | 'new-week' {
  if (label.startsWith('January')) return 'new-year'
  if (label.startsWith('the 1st')) return 'new-month'
  return 'new-week'
}

export default function DashboardPage() {
  const {
    data: d,
    isError,
    refetch,
    error: queryError,
    dataUpdatedAt,
  } = useQuery<DashboardData>({
    queryKey: queryKeys.dashboard,
    queryFn: () => apiGet<DashboardData>('/api/dashboard'),
    // Live dashboard: poll every 30s while the tab is visible (the callback
    // only runs client-side), pause in background tabs, and refresh when the
    // learner comes back. Per-key override — the global default stays off.
    refetchInterval: () =>
      typeof document !== 'undefined' && document.visibilityState === 'visible' ? 30_000 : false,
    refetchOnWindowFocus: true,
  })

  const { widgets, order, setOrder } = useDashboardWidgets()
  const locale = useStoredSetting<string>('language.locale')
  const { t: tr, dir: textDir } = useAppTranslator(locale)
  const cp = useDashCopy()
  const { c } = cp
  const bp = useBreakpoint()
  const layout = useDashboardLayout(widgets, order)
  const [customizing, setCustomizing] = React.useState(false)

  // A dashboard switch is a change of document: the editor edits the one it opened with, so it
  // closes rather than letting the next save land on whichever dashboard just became active
  // (#2996). The draft stays with its own dashboard and is offered when that one is reopened.
  React.useEffect(() => {
    // The active id is the trigger, not a value this effect reads: the editor closes because the
    // dashboard changed, and the id is what changed. Naming it in the body is how the dependency
    // says so out loud, instead of reading as an extra dependency nobody uses (check:hooks).
    void layout.activeId
    setCustomizing(false)
  }, [layout.activeId])

  function move(id: string, dir: -1 | 1) {
    const idx = order.indexOf(id)
    const next = idx + dir
    if (idx < 0 || next < 0 || next >= order.length) return
    const copy = [...order]
    ;[copy[idx], copy[next]] = [copy[next]!, copy[idx]!]
    setOrder(copy)
  }

  const view = dashboardView({ hasData: Boolean(d), isError })

  if (view === 'error') {
    // One voice for every failure: the shared taxonomy decides the copy and
    // whether "Try again" can plausibly work.
    const err = classifyRequestError(queryError)
    return (
      <Callout tone="danger" title={c('dash.page.loadError', "Couldn't load today's dashboard")}>
        <div className="mt-1 space-y-2">
          <p>
            <span className="font-medium">{err.title}.</span> {err.recovery}
          </p>
          {err.canRetry && (
            <Button variant="secondary" onClick={() => void refetch()}>
              {c('dash.page.tryAgain', 'Try again')}
            </Button>
          )}
        </div>
      </Callout>
    )
  }

  if (!d) {
    return (
      <div
        className="space-y-5"
        aria-busy="true"
        aria-label={c('dash.page.loading', 'Loading dashboard')}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-11 w-11" />
        </div>
        {/* Same bento geometry as the loaded page (hero + stat stack, focus + quick review,
            review loop), so data arriving does not reflow the layout. */}
        <BentoGrid>
          <Skeleton className="bento-lg bento-tall min-h-[16rem]" />
          <Skeleton className="bento-stat min-h-[7.5rem]" />
          <Skeleton className="bento-stat min-h-[7.5rem]" />
          <Skeleton className="bento-stat min-h-[10rem]" />
          <Skeleton className="bento-lg min-h-[10rem]" />
        </BentoGrid>
        <Skeleton className="h-24" />
        <Skeleton className="h-48" />
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }

  const level = levelFromXp(d.xpTotal)
  // The digits follow the reader's `language.numerals`, which `formatDate` takes as its fourth
  // argument; without it the banner printed Latin digits inside an Arabic sentence (#3189).
  const freshDate = (loc: string, numerals: string = cp.numerals) =>
    formatDate(
      new Date(),
      loc,
      { weekday: 'long', month: 'long', day: 'numeric', year: undefined },
      numerals,
    )

  // Fresh-start nudge (Dai, Milkman & Riis 2014): after a streak breaks, the
  // next temporal landmark is a good reset day — but only while the break is
  // fresh (≤ 7 days). Skipped on landmark days, where the banner above already
  // delivers the fresh-start framing.
  const nudge =
    !d.freshStart && streakBrokeWithinDays(d.streak.lastActiveDate, new Date())
      ? nextFreshStart(new Date())
      : null

  // Half-width widgets pair up in reading order (two per row on md+).
  const rows = groupWidgetRows(widgets).map((row) =>
    row.map((w) => {
      const Widget = w.component
      const title = c(`dash.widget.${w.id}`, w.title)
      return {
        id: w.id,
        span: w.span,
        node: (
          <ErrorBoundary key={w.id} label={title} resetKey={dataUpdatedAt}>
            <Widget data={d} />
          </ErrorBoundary>
        ),
        chrome: Boolean(w.chrome),
        title,
      }
    }),
  )

  /** One widget body, rendered the same way in reading mode and in customize mode. */
  const renderWidget = (widgetId: string) => {
    const w = widgets.find((x) => x.id === widgetId)
    if (!w) return null
    const Widget = w.component
    return (
      <ErrorBoundary key={w.id} label={c(`dash.widget.${w.id}`, w.title)} resetKey={dataUpdatedAt}>
        <Widget data={d} />
      </ErrorBoundary>
    )
  }

  return (
    <div className="space-y-5">
      {/* The install offer: this page is the only place it appears, so it is
          mounted here rather than in the shell and hidden there. */}
      <InstallAffordance />
      {/* Header first (audit L3): the page opens with its title and the one
          primary action, then the quick-review strip. */}
      <Entrance step={ENTRANCE_SLOT.header}>
        <PageHeader
          title={tr('dashboard.header.title')}
          subtitle={tr('dashboard.header.subtitle', {
            // `dateKey` is a calendar day (`YYYY-MM-DD`), not a sentence: it was printed as the
            // stored string. A day is read in UTC and written in the reader's language and digits
            // (#3189).
            date: formatCalendarDay(d.dateKey, locale, cp.numerals),
            level,
            xp: d.xpToday,
          })}
          actions={
            // The two controls take their own row on a phone: side by side in one row at 390 the
            // switcher's label truncated to "Shipped dashbo...", and that label is the whole point
            // of the control (#2240).
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
              <button
                type="button"
                className="btn-ghost inline-flex min-h-[44px] items-center justify-center gap-1.5"
                aria-pressed={customizing}
                disabled={layout.loading}
                onClick={() => setCustomizing((v) => !v)}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden /> {tr('designer.layout.customize')}
              </button>
              <LayoutSwitcher
                layouts={layout.layouts}
                activeId={layout.activeId}
                t={tr}
                disabled={layout.loading}
                error={layout.error}
                onSwitch={(id) => void layout.switchTo(id)}
                onTemplate={(templateId, name) => void layout.applyTemplate(templateId, name)}
                onDuplicate={(name) => void layout.duplicate(name)}
                onRename={(name) => void layout.rename(name)}
                onDelete={() => void layout.remove()}
                onReset={() => {
                  setOrder(DEFAULT_ORDER)
                  void layout.reset()
                }}
              />
            </div>
          }
        />
      </Entrance>

      {/* First-run welcome list. Self-gating and deliberately outside the entrance choreography:
          it renders null for every account past its first week (and while the counts load), so
          wrapping it would leave a permanent empty div and shift the slots below it. */}
      {!customizing && <FirstRunChecklist />}

      {view === 'ready-stale' && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
          <span>
            {c(
              'dash.page.stale',
              `Could not refresh, showing data from ${dataAgeLabel(dataUpdatedAt, Date.now())}.`,
              { age: dataAgeLabel(dataUpdatedAt, Date.now(), c) },
            )}
          </span>
          <button type="button" className="btn-ghost text-xs" onClick={() => void refetch()}>
            {c('dash.page.tryAgain', 'Try again')}
          </button>
        </div>
      )}

      {/* Customize mode is the page: the fixed hero, the banners and the next-up card would push
          the editor below the fold, where a tap on Customize looks like it did nothing. */}
      {!customizing && (
        <>
          <Entrance step={ENTRANCE_SLOT.quickReview}>
            <BentoGrid>
              <TodayHeroTile data={d} />
              <TodayStatTiles data={d} />
              <QuickReviewWidget className="bento-lg" />
            </BentoGrid>
          </Entrance>

          {d.freshStart && (
            <Entrance
              step={ENTRANCE_SLOT.freshBanner}
              className="panel border-indigo-400/40 bg-indigo-600/10"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-300">
                <Sparkles className="h-4 w-4" />
                {c(
                  'dash.page.freshStart',
                  `Fresh start — ${freshDate('en-US', 'latn')}. Today is a perfect day to begin again.`,
                  { date: freshDate(cp.locale) },
                )}
              </div>
            </Entrance>
          )}

          {nudge && (
            <Entrance step={ENTRANCE_SLOT.nudge} className="panel">
              <div className="flex items-center gap-2 text-sm text-neutral-600 dark:text-secondary">
                <Sprout className="h-4 w-4 shrink-0 text-status-success-text" />
                <span>
                  {c('dash.page.nudge', `Fresh start: ${nudge.label}`, {
                    label: c(`dash.fresh.${freshReason(nudge.label)}`, nudge.label),
                  })}
                </span>
              </div>
            </Entrance>
          )}

          {/* Learner-profile undo banner — self-gating (renders nothing without a
              pending "lh-profile-applied" record); shown only once the page data
              has loaded, above the widget grid. Deliberately left out of the
              entrance choreography: it renders null on first render (localStorage
              is read after mount), so wrapping it would add a permanent empty div
              that shifts the space-y-5 rhythm. */}
          <ProfileTunedBanner />

          <NextUpCard data={d} />
        </>
      )}

      {/* Customize opens on the shipped dashboard too: the editor starts from the document the
          learner is looking at, saved or not (see `editingDoc`). Keying this on a saved document
          made the button do nothing until a layout existed, which is every first use. */}
      {customizing ? (
        <DashboardCustomizer
          initial={layout.editable}
          widgets={widgets.map((w) => ({
            id: w.id,
            title: c(`dash.widget.${w.id}`, w.title),
            span: w.span,
          }))}
          bp={bp}
          rtl={textDir === 'rtl'}
          t={tr}
          renderPreview={renderWidget}
          onSave={async (next) => {
            await layout.save(next)
          }}
          onClose={() => setCustomizing(false)}
        />
      ) : layout.persisted && layout.doc ? (
        <DashboardGrid
          doc={layout.doc}
          bp={bp}
          unsupportedLabel={tr('designer.layout.unsupported')}
          direction={textDir === 'rtl' ? 'rtl' : 'ltr'}
          titles={Object.fromEntries(widgets.map((w) => [w.id, c(`dash.widget.${w.id}`, w.title)]))}
          render={renderWidget}
        />
      ) : (
        <>
          {rows.map((row, rowIdx) => (
            <Entrance
              key={rowKey(rowIdx)}
              as="section"
              step={ENTRANCE_SLOT.rowsBase + rowIdx}
              className={rowClassName(row)}
            >
              {row.map((cell) => (
                <div key={cell.id} className="group/widget relative">
                  {cell.chrome && (
                    <div className="absolute -top-2 end-2 z-10 hidden gap-1 group-hover/widget:flex [@media(pointer:coarse)]:flex">
                      <IconButton
                        label={c('dash.page.moveEarlier', `Move ${cell.title} earlier`, {
                          title: cell.title,
                        })}
                        disabled={rowIdx === 0 && cell.id === order[0]}
                        onClick={() => move(cell.id, -1)}
                        className="rounded-md border border-neutral-200 bg-white p-1.5 text-faint shadow-xs hover:text-neutral-700 dark:border-(--hub-border) dark:bg-(--hub-panel) dark:hover:text-neutral-200"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </IconButton>
                      <IconButton
                        label={c('dash.page.moveLater', `Move ${cell.title} later`, {
                          title: cell.title,
                        })}
                        disabled={cell.id === order[order.length - 1]}
                        onClick={() => move(cell.id, 1)}
                        className="rounded-md border border-neutral-200 bg-white p-1.5 text-faint shadow-xs hover:text-neutral-700 dark:border-(--hub-border) dark:bg-(--hub-panel) dark:hover:text-neutral-200"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </IconButton>
                    </div>
                  )}
                  {cell.node}
                </div>
              ))}
            </Entrance>
          ))}
        </>
      )}
    </div>
  )
}
