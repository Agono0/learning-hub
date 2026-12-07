'use client'

/**
 * Dashboard widget registry — the "Today" page renders from this list, so new
 * widgets (first-party or plugin-contributed) appear by registering here, and
 * the learner can reorder everything (order persisted in localStorage).
 *
 * Plugin widgets are DECLARATIVE (title + optional link + optional dataHref
 * returning `{ items: [{ title, detail? }] }`) — they fetch and render plain
 * text; untrusted plugin content never renders as HTML.
 *
 * Motion (all transform/opacity, per the motion law): half-width tiles lift 2px
 * on hover ({@link HoverLiftSection}, reduced-motion aware), list-y widgets
 * stagger their rows in via the committed `Stagger`/`StaggerItem` foundation,
 * and the big numbers count up with `useGsapCountUp` (static final number when
 * motion is not allowed). The activity timeline and insights body reveal on
 * scroll with the `useGsapReveal` foundation instead (one mechanism per
 * container — those two containers carry no `Stagger`). Entrances stay
 * SSR-safe — the HTML always shows the final state; animation is client-side
 * only.
 */
import { DASHBOARD_ORDER_KEY, mergeWidgetOrder, parseSavedOrder } from './widget-order'
import { formatAppNumber } from '@/lib/format'
import React from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion, useReducedMotion, MotionSurface, MotionItem } from '@/motion'
import type { TargetAndTransition } from '@/motion'
import { levelFromXp, levelProgress } from '@learning-hub/core/xp'
import {
  Activity,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CirclePlay,
  Coins,
  ExternalLink,
  Eye,
  FileText,
  Flame,
  Pickaxe,
  Quote as QuoteIcon,
  Repeat2,
  ShieldAlert,
  Shapes,
  Snowflake,
  Sparkles,
  Sprout,
  Telescope,
  Timer,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { claySpring } from '@/lib/motion'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { Badge, Callout, EmptyState, Skeleton, StatCard, useToast } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { CardMinerSheet } from '@/components/CardMinerSheet'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { queryKeys } from '@/lib/query-keys'
import { loopDetail, useDashCopy, type DashCopy } from '@/lib/dashboard-copy'
import { GlassLayer, GlassPanel } from '@/components/ui/glass-panel'
import { cn } from '@/lib/utils'
import { DailyLoopWidget } from './DailyLoopWidget'
import { AnalyticsGlimpseWidget } from './AnalyticsGlimpseWidget'
import { RecentPinnedWidget } from './RecentPinnedWidget'

export interface WidgetProps {
  data: DashboardData
}

export interface WidgetDef {
  id: string
  title: string
  /** full-width row or half-width card (paired on md+ screens) */
  span: 'full' | 'half'
  component: React.ComponentType<WidgetProps>
  /** hide the reorder chrome (stats row keeps its clean look) */
  chrome?: boolean
}

interface PluginWidgetDef {
  id: string
  title: string
  description?: string
  href?: string
  dataHref?: string
}

/* ── built-in widgets ─────────────────────────────────────────────────────── */

/**
 * Hover target for the half-width dashboard tiles: a 2px lift on the clay
 * spring. `transition` lives INSIDE the `whileHover` target because framer's
 * whileHover animation overrides the element-level `transition` prop. Transform
 * only — the tile's shadow growth stays in CSS (`.panel-elevated:hover`), per
 * the motion law (never animate box-shadow).
 */
const TILE_LIFT: TargetAndTransition = { y: -2, transition: claySpring }

/** How many days the timeline widget asks for and names in its empty message. */
const TIMELINE_DAYS = 7

/**
 * Root `<section>` for the half-width dashboard tiles with a shared hover
 * micro-interaction: a 2px lift on the clay spring ({@link TILE_LIFT}).
 *
 * Reduced-motion gating (deliberate design) — this uses framer's REACTIVE
 * `useReducedMotion` hook, not the synchronous `motionOK()` gate from
 * `@/lib/motion`, because hover is a user-driven interaction rather than a
 * mount entrance, and a prop flip after hydration is harmless here: SSR and the
 * first client render always emit the same `whileHover` target (framer writes
 * no styles for `whileHover` until the user actually hovers, so the SSR HTML is
 * final-state and there is no hydration mismatch). When the hook later reports
 * `prefers-reduced-motion: reduce`, the target flips to `undefined` and the
 * tile simply stops lifting — only hover behavior changes, never the rendered
 * markup or styles.
 */
export function HoverLiftSection({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const reduced = useReducedMotion()
  return (
    // The section is the card, so the glass is mounted inside it rather than around it: a wrapper
    // would add a box between the grid item and its content, and a motion prop would have to travel
    // through GlassPanel's types to get the lift back.
    <motion.section
      whileHover={reduced ? undefined : TILE_LIFT}
      className={cn('isolate relative', className)}
    >
      <GlassLayer radius={18} />
      {children}
    </motion.section>
  )
}

/**
 * Count-up figure for the "Total XP" StatCard. StatCard's `value` prop accepts
 * a ReactNode, so the number renders inside this span and the tween is driven
 * by the committed `useGsapCountUp` foundation (used, never reimplemented
 * here): SSR and the Node-env integration tests see the React-rendered final
 * number, while the gsap tween rewrites the span's textContent client-side —
 * and only when `motionOK()` inside the hook, so reduced-motion and e-ink
 * users simply keep the static figure. React keeps rendering the
 * locale-formatted string the card always showed; the tween's landing text is
 * the foundation's documented non-negative-integer display contract.
 */
function CountUpValue({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return <span ref={ref}>{formatAppNumber(value)}</span>
}

function StatsWidget({ data: d }: WidgetProps) {
  const { c } = useDashCopy()
  const level = levelFromXp(d.xpTotal)
  const progress = levelProgress(d.xpTotal)
  const questDone = d.quest?.completed ?? false
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard
        label={c('dash.loop.dueNow', 'Due now')}
        value={formatAppNumber(d.dueCount)}
        icon={<Repeat2 className="h-4 w-4" />}
        accent={d.dueCount > 0 ? 'indigo' : 'emerald'}
        variant="elevated"
        badge={
          d.dueCount > 0 ? (
            <Badge tone="accent" dot pulse>
              {c('dash.stats.ready', 'Ready')}
            </Badge>
          ) : (
            <Badge tone="success" dot>
              {c('dash.stats.clean', 'Clean')}
            </Badge>
          )
        }
        hint={
          d.dueCount > 0
            ? c('dash.stats.hintDue', 'Cards scheduled for review')
            : c('dash.stats.hintClear', 'All caught up for now')
        }
      />
      <StatCard
        label={c('dash.stat.streak', 'Streak')}
        value={
          <span className="flex items-baseline gap-1.5">
            {formatAppNumber(d.streak.current)}
            <span className="text-sm font-normal text-tertiary">
              {c('dash.stats.bestOf', `/ ${d.streak.best}d`, { days: d.streak.best })}
            </span>
          </span>
        }
        icon={<Flame className="h-4 w-4" />}
        accent="amber"
        variant="elevated"
        badge={
          d.streak.current > 0 ? (
            <Badge tone="warning" dot pulse>
              {c('dash.stats.active', 'Active')}
            </Badge>
          ) : undefined
        }
        hint={
          /* Lucide icons instead of raw emoji (audit G5): the snowflake marks
             streak freezes, the eye the weekend amulet — sized to the hint's
             text (text-xs ⇒ 14px icons), meaning carried by the words. */
          <span className="flex flex-wrap items-center gap-1">
            <Snowflake className="h-3.5 w-3.5" aria-hidden />
            <span>
              {c('dash.stats.freezeCount', `${d.streak.freezes} freezes`, {
                count: d.streak.freezes,
              })}
            </span>
            {d.streak.weekendAmulet && (
              <>
                <span aria-hidden="true">·</span>
                <Eye className="h-3.5 w-3.5" aria-hidden />
                <span>{c('dash.stats.amulet', 'amulet')}</span>
              </>
            )}
          </span>
        }
      />
      <StatCard
        label={c('dash.stats.totalXp', 'Total XP')}
        value={<CountUpValue value={d.xpTotal} />}
        icon={<Zap className="h-4 w-4" />}
        accent="indigo"
        variant="elevated"
        progress={{
          value: progress,
          max: 1,
          label: c('dash.stats.levelArrow', `Level ${level} → ${level + 1}`, {
            from: level,
            to: level + 1,
          }),
        }}
      />
      <StatCard
        label={c('dash.stats.dailyQuest', 'Daily quest')}
        value={
          questDone ? (
            <span className="text-status-success-text dark:text-status-success-text">
              {c('dash.stats.done', 'Done')}
            </span>
          ) : d.quest ? (
            c('dash.stats.inProgress', 'In progress')
          ) : (
            c('dash.stats.notStarted', 'Not started')
          )
        }
        icon={<Timer className="h-4 w-4" />}
        accent={questDone ? 'emerald' : 'neutral'}
        variant="elevated"
        badge={
          questDone ? (
            <Badge tone="success" dot>
              {c('dash.stats.done', 'Done')}
            </Badge>
          ) : d.quest ? (
            <Badge tone="accent" dot pulse>
              {c('dash.stats.live', 'Live')}
            </Badge>
          ) : undefined
        }
        hint={
          <Link
            href="/motivation"
            className="text-xs text-ac-text hover:underline dark:text-indigo-400"
          >
            {c('dash.stats.viewQuests', 'view quests →')}
          </Link>
        }
      />
    </section>
  )
}

function OpenLoopsWidget({ data: d }: WidgetProps) {
  const cp = useDashCopy()
  const { c } = cp
  return (
    <GlassPanel as="section" radius={18} className="p-4">
      <SectionHeader
        title={c('dash.openLoops.title', 'Pick up where you left off')}
        count={d.openLoops.length}
      />
      {/* Empty state instead of `return null` (audit S4): a vanished widget
          shifted the whole dashboard column when the last loop was finished.
          The kit EmptyState is compacted via child overrides — the kit itself
          is untouched. Rows rise + fade in staggered (SSR-safe: Stagger
          renders the final state and animates client-side only when
          motionOK). */}
      {d.openLoops.length === 0 ? (
        <div className="mt-3 [&>div]:px-3 [&>div]:py-5">
          <EmptyState
            icon={<CirclePlay className="h-6 w-6" aria-hidden />}
            title={c('dash.openLoops.empty', 'Nothing open')}
          >
            {c(
              'dash.openLoops.emptyHint',
              'Lessons and exams you start will wait here until you finish them.',
            )}
          </EmptyState>
        </div>
      ) : (
        <MotionSurface id="dashboard.widget-row">
          <ul className="mt-3 space-y-2">
            {d.openLoops.map((loop, i) => (
              <li key={loop.kind + loop.href}>
                <MotionItem index={i}>
                  <Link
                    prefetch={false}
                    href={loop.href}
                    className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                  >
                    {loop.kind === 'lesson' ? (
                      <CirclePlay className="h-4 w-4 shrink-0 text-indigo-400" />
                    ) : (
                      <CalendarClock className="h-4 w-4 shrink-0 text-status-warning-text" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      <bdi>{loop.title}</bdi>
                      {/* Two facts on one line, separated by space and colour rather than by a
                          neutral character: under RTL the bidi algorithm moves a lone dot and drags
                          the full stop of the first sentence with it (#3433). */}
                      <span className="text-tertiary ms-1.5">
                        <bdi>{loopDetail(loop, cp)}</bdi>
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-indigo-400">
                      {c('dash.openLoops.continue', 'continue →')}
                    </span>
                  </Link>
                </MotionItem>
              </li>
            ))}
          </ul>
        </MotionSurface>
      )}
    </GlassPanel>
  )
}

function QuoteWidget({ data: d }: WidgetProps) {
  const { c } = useDashCopy()
  const qc = useQueryClient()
  const { toast } = useToast()
  const seed = useMutation({
    mutationFn: () => apiSend('/api/starter', 'POST', { seedCore: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
      toast({
        title: c('dash.quote.seeded', 'Curated quotes and memory-system mnemonics loaded'),
        tone: 'success',
      })
    },
    onError: (e: Error) => toast({ title: e.message, tone: 'danger' }),
  })
  return (
    <HoverLiftSection className="h-full">
      <SectionHeader icon={QuoteIcon} title={c('dash.quote.title', 'Daily quote')} />
      {d.quote ? (
        <blockquote className="mt-3">
          <p className="text-base italic leading-relaxed">
            “<bdi>{d.quote.text}</bdi>”
          </p>
          <footer className="mt-2 text-xs text-tertiary">
            — <bdi>{d.quote.author}</bdi>
            {/* The author and the context are two facts on one line: separated by space, not by a
                neutral character that RTL reorders (#3433). */}
            {d.quote.context ? (
              <span className="ms-1.5">
                <bdi>{d.quote.context}</bdi>
              </span>
            ) : null}
          </footer>
        </blockquote>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-tertiary">
          <span>{c('dash.quote.none', 'No quotes seeded yet on this device.')}</span>
          <button
            className="btn-ghost text-xs"
            disabled={seed.isPending}
            onClick={() => seed.mutate()}
          >
            {seed.isPending
              ? c('dash.quote.loading', 'Loading…')
              : c('dash.quote.load', 'Load starter quotes & mnemonics')}
          </button>
        </div>
      )}
    </HoverLiftSection>
  )
}

function AgendaWidget({ data: d }: WidgetProps) {
  const { c, tUser } = useDashCopy()
  return (
    <HoverLiftSection className="h-full">
      <SectionHeader
        title={c('dash.agenda.title', "Today's agenda")}
        count={d.agenda.length > 0 ? d.agenda.length : undefined}
      />
      {d.agenda.length > 0 ? (
        <MotionSurface id="dashboard.widget-row">
          <ol className="mt-3 space-y-1.5 text-sm text-faint">
            {d.agenda.map((item, i) => (
              <li key={item.kind + item.href}>
                <MotionItem index={i}>
                  <Link
                    prefetch={false}
                    href={item.href}
                    className="flex items-baseline gap-2 rounded px-1 py-0.5 hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                  >
                    <span className="text-neutral-600 dark:text-tertiary">{i + 1} ·</span>
                    <span className="min-w-0 flex-1">
                      <bdi>
                        {item.titleKey ? tUser(item.titleKey, item.titleParams) : item.title}
                      </bdi>
                      {(item.detailKey || item.detail) && (
                        // Two sentences, separated by space and colour rather than by a neutral
                        // character: under RTL the bidi algorithm moves a lone dot and drags the
                        // full stop of the first sentence with it (#3433).
                        <span className="text-tertiary ms-1.5">
                          <bdi>
                            {item.detailKey
                              ? tUser(item.detailKey, item.detailParams)
                              : item.detail}
                          </bdi>
                        </span>
                      )}
                    </span>
                  </Link>
                </MotionItem>
              </li>
            ))}
          </ol>
        </MotionSurface>
      ) : (
        <p className="mt-3 text-sm text-tertiary">
          {c('dash.agenda.done', 'Everything done for today — rest consolidates it.')}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <Link href="/review" className="btn-ghost">
          <Repeat2 className="h-4 w-4" /> {c('dash.agenda.review', 'Review')}
        </Link>
        <Link href="/focus" className="btn-ghost">
          <Timer className="h-4 w-4" /> {c('dash.agenda.focus', 'Focus')}
        </Link>
        <Link href="/journal" className="btn-ghost">
          <Sparkles className="h-4 w-4" /> {c('dash.agenda.journal', 'Journal')}
        </Link>
      </div>
    </HoverLiftSection>
  )
}

interface TimelineEntry {
  at: string
  kind: string
  title: string
  detail: string | null
}

/**
 * Per-kind icon + status color — sanctioned tokens only (status success /
 * warning / info text and the hub accent), never raw hex. Colors follow the
 * event's emotional valence: accent = productive loop (reviews, XP,
 * achievements), success = focus & growth, warning = friction, info = neutral
 * ledger events.
 */
const TIMELINE_KIND_META: Record<string, { icon: LucideIcon; className: string }> = {
  review: { icon: Repeat2, className: 'text-ac-text' },
  xp: { icon: Zap, className: 'text-ac-text' },
  achievement: { icon: Sparkles, className: 'text-ac-text' },
  focus: { icon: Timer, className: 'text-status-success-text' },
  tree: { icon: Sprout, className: 'text-status-success-text' },
  habit: { icon: CheckCircle2, className: 'text-status-success-text' },
  friction: { icon: ShieldAlert, className: 'text-status-warning-text' },
  coin: { icon: Coins, className: 'text-status-info-text' },
  goal: { icon: CalendarClock, className: 'text-status-info-text' },
}

/** Fallback for unknown kinds so plugin-side kinds can never crash a row. */
const TIMELINE_FALLBACK_META = { icon: Activity as LucideIcon, className: 'text-tertiary' }

/** Rows shown before the inline "Show all N" expansion. */
const TIMELINE_COLLAPSED_ROWS = 12

/** Compact relative stamp: "just now" → "5m ago" → "2h ago" → weekday ("Tue"). */
function relativeStamp(at: string, cp: DashCopy): string {
  const { c } = cp
  const ms = Date.now() - new Date(at).getTime()
  if (ms < 60_000) return c('dash.time.justNow', 'just now')
  if (ms < 3_600_000) {
    const n = Math.floor(ms / 60_000)
    return c('dash.time.minAgo', `${n}m ago`, { count: n })
  }
  if (ms < 86_400_000) {
    const n = Math.floor(ms / 3_600_000)
    return c('dash.time.hourAgo', `${n}h ago`, { count: n })
  }
  return new Date(at).toLocaleDateString(cp.locale, { weekday: 'short' })
}

/**
 * The timeline rows, in their own component so the `useGsapReveal` ref always
 * attaches to a mounted `<ul>` that already has its children: this component
 * mounts only once entries exist, so the hook's mount effect finds its targets
 * (an async list can't rely on a parent-level effect that ran before the data
 * arrived). One mechanism per container (audit: GSAP mandate) — the rows
 * reveal on scroll with the GSAP foundation, NOT `Stagger`. SSR-safe: the
 * hook renders the final state and only animates client-side when motionOK;
 * stagger stays under the 300ms motion-law cap (per-child delays clamp at
 * 260ms inside the hook).
 */
function TimelineRows({ entries }: { entries: TimelineEntry[] }) {
  const cp = useDashCopy()
  const revealRef = useGsapReveal<HTMLUListElement>({ y: 12, stagger: 0.05 })
  return (
    <ul ref={revealRef} className="mt-3 space-y-1.5 text-sm">
      {entries.map((e, i) => {
        const meta = TIMELINE_KIND_META[e.kind] ?? TIMELINE_FALLBACK_META
        const Icon = meta.icon
        return (
          <li key={`${e.at}-${i}`} className="flex items-baseline gap-2">
            <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.className}`} aria-hidden />
            <span className="w-14 shrink-0 text-xs text-faint">{relativeStamp(e.at, cp)}</span>
            <span className="min-w-0 flex-1 truncate">
              <bdi>{e.title}</bdi>
            </span>
            {e.detail && (
              <span className="shrink-0 text-xs text-tertiary">
                <bdi>{e.detail}</bdi>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function ActivityTimelineWidget(_props: WidgetProps) {
  const { c } = useDashCopy()
  const [expanded, setExpanded] = React.useState(false)
  const { data, isLoading, isError, error } = useQuery<{ entries: TimelineEntry[] }>({
    queryKey: ['timeline', 7],
    queryFn: () => apiGet(`/api/timeline?days=${TIMELINE_DAYS}`),
    staleTime: 30_000,
  })
  const entries = data?.entries ?? []
  const visible = expanded ? entries : entries.slice(0, TIMELINE_COLLAPSED_ROWS)
  return (
    <HoverLiftSection className="h-full">
      <SectionHeader
        icon={Activity}
        title={c('dash.timeline.title', 'Activity')}
        action={
          <Link href="/analytics" className="text-xs text-indigo-400 hover:underline">
            {c('dash.timeline.analytics', 'analytics →')}
          </Link>
        }
      />
      {/* Skeleton while loading; an honest failure branch (audit S3) so a dead
          query can't masquerade as "you did nothing this week" — the same
          Callout pattern as the categorization widget. */}
      {isLoading ? (
        <div className="mt-3 space-y-1.5" aria-hidden>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : isError ? (
        <div className="mt-3">
          <Callout tone="danger">
            {c('dash.timeline.error', "Couldn't load your activity — {reason}", {
              reason:
                error instanceof Error
                  ? error.message
                  : c('dash.common.tryAgainLower', 'try again'),
            })}
          </Callout>
        </div>
      ) : entries.length === 0 ? (
        <p className="mt-3 text-sm text-tertiary">
          {c(
            'dash.timeline.empty',
            `Nothing logged in the last ${TIMELINE_DAYS} days — your reviews, focus sessions and planted trees will appear here.`,
            { days: TIMELINE_DAYS },
          )}
        </p>
      ) : (
        <>
          <TimelineRows entries={visible} />
          {entries.length > TIMELINE_COLLAPSED_ROWS && (
            <button
              type="button"
              className="btn-ghost mt-2 text-xs"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded
                ? c('dash.timeline.showLess', 'Show less')
                : c('dash.timeline.showAll', `Show all ${entries.length}`, {
                    count: entries.length,
                  })}
            </button>
          )}
        </>
      )}
    </HoverLiftSection>
  )
}

/**
 * The insights body in its own component so the `useGsapReveal` ref attaches
 * only once the query resolved (see {@link TimelineRows} for why async lists
 * need a mount-late component). One mechanism per container — GSAP reveal, no
 * `Stagger` here; a single child rises once on scroll.
 */
function InsightsBody({ top }: { top: { statement: string } | null }) {
  const { c } = useDashCopy()
  const revealRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <div ref={revealRef} className="mt-3">
      {top ? (
        <p className="text-sm leading-relaxed">
          <bdi>{top.statement}</bdi>
        </p>
      ) : (
        <p className="text-sm text-tertiary">
          {c(
            'dash.insights.empty',
            'Keep logging sleep, exercise and mood — correlations with your retention will surface here.',
          )}
        </p>
      )}
    </div>
  )
}

function InsightsWidget(_props: WidgetProps) {
  const { c } = useDashCopy()
  const { data, isLoading, isError, error } = useQuery<{
    insights: Array<{ id: string; r: number | null; statement: string }>
  }>({
    queryKey: ['insights'],
    queryFn: () => apiGet('/api/insights'),
    staleTime: 5 * 60_000,
  })
  const top = (data?.insights ?? []).find((i) => i.r != null && Math.abs(i.r) >= 0.3)
  return (
    <HoverLiftSection className="h-full">
      <SectionHeader
        icon={Telescope}
        title={c('dash.insights.title', 'What helps you')}
        action={
          <Link href="/analytics" className="text-xs text-indigo-400 hover:underline">
            {c('dash.insights.all', 'all insights →')}
          </Link>
        }
      />
      {/* Skeleton while loading; an honest failure branch (audit S3) so a dead
          insights query can't read as "keep logging to see insights" — Callout,
          same as the categorization widget. */}
      {isLoading ? (
        <div className="mt-3" aria-hidden>
          <Skeleton className="h-4 w-full" />
        </div>
      ) : isError ? (
        <div className="mt-3">
          <Callout tone="danger">
            {c('dash.insights.error', "Couldn't load your insights — {reason}", {
              reason:
                error instanceof Error
                  ? error.message
                  : c('dash.common.tryAgainLower', 'try again'),
            })}
          </Callout>
        </div>
      ) : (
        <InsightsBody top={top ?? null} />
      )}
    </HoverLiftSection>
  )
}

/** One row of GET /api/insights/untested (mirrors core's untestedMaterialItemSchema). */
interface UntestedItem {
  kind: 'source' | 'note'
  id: number
  title: string
  lastOpenedAt: string | null
  excerpt: string
  href: string
}

/** Rows shown before the quiet "+N more" footer (the API already caps at 20). */
const UNTESTED_MAX_ROWS = 5

/**
 * "Read but never tested" — the fluency-illusion guard (Roediger & Karpicke
 * 2006: retrieval, not rereading, changes memory). Lists sources/notes with
 * content but zero linked cards, most-recently-opened first; each row opens
 * the material or pre-fills the card miner from its excerpt.
 */
function UntestedMaterialWidget(_props: WidgetProps) {
  const { c, locale } = useDashCopy()
  const [mineText, setMineText] = React.useState<string | null>(null)
  const { data, isLoading } = useQuery<{ items: UntestedItem[]; notesExcluded?: boolean }>({
    queryKey: ['insights-untested'],
    queryFn: () => apiGet('/api/insights/untested'),
    staleTime: 60_000,
  })
  const items = data?.items ?? []
  return (
    <HoverLiftSection className="h-full">
      <SectionHeader
        icon={BookOpen}
        title={c('dash.untested.title', 'Read but never tested')}
        count={items.length > 0 ? items.length : undefined}
      />
      {isLoading ? (
        <p className="mt-3 text-sm text-tertiary">
          {c('dash.untested.loading', 'Checking what you never tested…')}
        </p>
      ) : items.length === 0 ? (
        <p className="mt-3 text-sm text-tertiary">
          {c(
            'dash.untested.empty',
            "Everything you've read has at least one card — no fluency illusions here.",
          )}
        </p>
      ) : (
        <>
          <ul className="mt-3 space-y-2">
            {items.slice(0, UNTESTED_MAX_ROWS).map((it) => (
              <li key={`${it.kind}-${it.id}`} className="rounded-lg px-1 py-1">
                <div className="flex min-w-0 items-center gap-2">
                  {it.kind === 'source' ? (
                    <BookOpen className="h-4 w-4 shrink-0 text-indigo-400" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-status-warning-text" />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <bdi>{it.title}</bdi>
                  </span>
                  {it.lastOpenedAt && (
                    <span className="shrink-0 text-xs text-faint">
                      {c(
                        'dash.untested.opened',
                        `opened ${new Date(it.lastOpenedAt).toLocaleDateString(locale, {
                          month: 'short',
                          day: 'numeric',
                        })}`,
                        {
                          date: new Date(it.lastOpenedAt).toLocaleDateString(locale, {
                            month: 'short',
                            day: 'numeric',
                          }),
                        },
                      )}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Link href={it.href} className="btn-ghost text-xs">
                    <ExternalLink className="h-3 w-3" /> {c('dash.untested.open', 'Open')}
                  </Link>
                  <button
                    type="button"
                    className="btn-ghost text-xs"
                    onClick={() => setMineText(it.excerpt)}
                  >
                    <Pickaxe className="h-3 w-3" /> {c('dash.untested.mine', 'Mine cards')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {items.length > UNTESTED_MAX_ROWS && (
            <p className="mt-2 text-xs text-tertiary">
              {c(
                'dash.untested.more',
                `and ${items.length - UNTESTED_MAX_ROWS} more read-but-untested items.`,
                { count: items.length - UNTESTED_MAX_ROWS },
              )}
            </p>
          )}
        </>
      )}
      {data?.notesExcluded && (
        <p className="mt-2 text-xs text-tertiary">
          {c(
            'dash.untested.notesExcluded',
            'Sources only: notes are not part of a workspace view yet.',
          )}
        </p>
      )}
      <CardMinerSheet
        open={mineText !== null}
        initialText={mineText ?? ''}
        onClose={() => setMineText(null)}
      />
    </HoverLiftSection>
  )
}

/** One row of GET /api/prototype-exemplar — the extended GET carries history. */
interface PrototypeExemplarGetResponse {
  ok: boolean
  lastSession: {
    id: number
    setId: string
    createdAt: string
    metrics: { cri: number; overallAccuracy: number; maturityBand: string }
    accuracy: number
  } | null
  totalSessions: number
}

const CATEGORIZATION_BAND_LABELS: Record<string, string> = {
  featural_guesser: 'Featural guesser',
  typicality_sensate: 'Typicality sensate',
  boundary_tracer: 'Boundary tracer',
  dual_model_theorist: 'Dual-model theorist',
}

/**
 * The categorization accuracy figure with the committed `useGsapCountUp`
 * count-up. Extracted into its own component so the hook call satisfies the
 * rules of hooks (unconditional, top level) even though the number only
 * renders when a session exists. SSR and the Node-env integration tests see
 * the React-rendered final number; the gsap tween rewrites the span's
 * textContent client-side — and only when `motionOK()` inside the hook, so
 * reduced-motion and e-ink users keep the static figure. The span renders ONLY
 * the number (the hook's contract): the `% accuracy · last session` suffix is
 * a static sibling and never animates.
 */
function AccuracyCountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return (
    <span ref={ref} className="text-3xl font-semibold tabular-nums">
      {formatAppNumber(value)}
    </span>
  )
}

/**
 * Categorization studio widget — the last completed categorization session
 * (accuracy + maturity band) with a deep link into the studio. Honest on every
 * state: skeleton while loading, Callout on failure, an EmptyState that says
 * what a session IS when none exists yet. A session is a completed event, so
 * the only action offered is "Continue training" (never "resume").
 */
function PrototypeExemplarWidget(_props: WidgetProps) {
  const { c, locale } = useDashCopy()
  const { data, isLoading, isError, error } = useQuery<PrototypeExemplarGetResponse>({
    queryKey: ['prototype-exemplar', 'widget'],
    queryFn: () => apiGet('/api/prototype-exemplar'),
    staleTime: 60_000,
  })
  const last = data?.lastSession ?? null

  return (
    <HoverLiftSection className="h-full">
      <SectionHeader
        icon={Shapes}
        title={c('dash.cat.title', 'Categorization')}
        action={
          <Link href="/prototype-exemplar" className="text-xs text-ac-text hover:underline">
            {c('dash.cat.studio', 'studio →')}
          </Link>
        }
      />
      {isLoading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : isError ? (
        <Callout tone="danger">
          {c('dash.cat.error', "Couldn't load your categorization history — {reason}", {
            reason:
              error instanceof Error ? error.message : c('dash.common.tryAgainLower', 'try again'),
          })}
        </Callout>
      ) : last ? (
        <>
          <p className="mt-3 flex items-baseline gap-1.5">
            <AccuracyCountUp value={last.accuracy} />
            <span className="text-sm text-tertiary">
              {c('dash.cat.accuracy', '% accuracy · last session')}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">
              {c('dash.cat.cri', `CRI ${last.metrics.cri}`, { value: last.metrics.cri })}
            </Badge>
            <Badge tone="neutral">
              {c(
                `dash.cat.band.${last.metrics.maturityBand}`,
                CATEGORIZATION_BAND_LABELS[last.metrics.maturityBand] ?? last.metrics.maturityBand,
              )}
            </Badge>
            <span className="text-xs text-faint">
              {new Date(last.createdAt).toLocaleDateString(locale, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
          <div className="mt-4">
            <Link href="/prototype-exemplar" className="btn-ghost text-xs">
              {c('dash.cat.continue', 'Continue training →')}
            </Link>
          </div>
        </>
      ) : (
        <>
          <EmptyState title={c('dash.cat.none', 'No categorization sessions yet')}>
            {c(
              'dash.cat.noneHint',
              'Study exemplars, rate typicality and classify never-seen items — the engine fits both formal models to your responses.',
            )}
          </EmptyState>
          <div className="mt-4">
            <Link href="/prototype-exemplar" className="btn-ghost text-xs">
              {c('dash.cat.continue', 'Continue training →')}
            </Link>
          </div>
        </>
      )}
    </HoverLiftSection>
  )
}

/* ── registry ─────────────────────────────────────────────────────────────── */

import { timerWidgetDef } from './TimerWidget'

export const BUILT_IN_WIDGETS: WidgetDef[] = [
  { id: 'daily-loop', title: 'Review loop', span: 'full', component: DailyLoopWidget },
  { id: 'stats', title: 'Stats', span: 'full', component: StatsWidget },
  timerWidgetDef,
  { id: 'open-loops', title: 'Open loops', span: 'full', component: OpenLoopsWidget },
  { id: 'quote', title: 'Daily quote', span: 'half', component: QuoteWidget },
  { id: 'recent-pinned', title: 'Recent and pinned', span: 'half', component: RecentPinnedWidget },
  { id: 'agenda', title: "Today's agenda", span: 'half', component: AgendaWidget },
  { id: 'timeline', title: 'Activity', span: 'half', component: ActivityTimelineWidget },
  { id: 'insights', title: 'Insights', span: 'half', component: InsightsWidget },
  {
    id: 'analytics-glimpse',
    title: 'Momentum',
    span: 'half',
    component: AnalyticsGlimpseWidget,
  },
  {
    id: 'untested',
    title: 'Read but never tested',
    span: 'half',
    component: UntestedMaterialWidget,
  },
  {
    id: 'prototype-exemplar',
    title: 'Categorization',
    span: 'half',
    component: PrototypeExemplarWidget,
  },
]

export const DEFAULT_ORDER = BUILT_IN_WIDGETS.map((w) => w.id)

/** Generic renderer for declarative plugin widgets (text-only, zod-checked). */
function PluginWidget({ def }: { def: PluginWidgetDef }) {
  const { c } = useDashCopy()
  const { data } = useQuery<{ items?: Array<{ title: string; detail?: string }> }>({
    queryKey: ['plugin-widget', def.id],
    queryFn: () => apiGet(def.dataHref!),
    enabled: Boolean(def.dataHref),
    staleTime: 60_000,
  })
  const items = (data?.items ?? []).slice(0, 6)
  const body = def.dataHref ? (
    items.length > 0 ? (
      <ul className="mt-3 space-y-1.5 text-sm">
        {items.map((it, i) => (
          <li key={i} className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate">
              <bdi>{it.title}</bdi>
            </span>
            {it.detail && (
              <span className="shrink-0 text-xs text-tertiary">
                <bdi>{it.detail}</bdi>
              </span>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-3 text-sm text-tertiary">
        {c('dash.plugin.empty', 'Nothing from the plugin yet.')}
      </p>
    )
  ) : (
    def.description && <p className="mt-3 text-sm text-tertiary">{def.description}</p>
  )

  const inner = (
    <GlassPanel as="section" radius={18} className="p-4 h-full">
      <SectionHeader title={def.title} />
      {body}
    </GlassPanel>
  )
  return def.href ? (
    <Link href={def.href} className="block">
      {inner}
    </Link>
  ) : (
    inner
  )
}

/** Merge built-ins with plugin contributions, preserving the saved order. */
export function useDashboardWidgets(): {
  widgets: WidgetDef[]
  order: string[]
  setOrder: (ids: string[]) => void
} {
  const [order, setOrderState] = React.useState<string[]>(DEFAULT_ORDER)
  const { data: contrib } = useQuery<{
    dashboardWidgets: PluginWidgetDef[]
  }>({
    queryKey: ['plugin-contributions'],
    queryFn: () => apiGet('/api/plugins/contributions'),
    staleTime: 60_000,
  })

  React.useEffect(() => {
    try {
      const saved = parseSavedOrder(window.localStorage.getItem(DASHBOARD_ORDER_KEY))
      if (saved) setOrderState(saved)
    } catch {
      /* fresh install */
    }
  }, [])

  const pluginWidgets: WidgetDef[] = (contrib?.dashboardWidgets ?? []).map((def) => ({
    id: def.id,
    title: def.title,
    span: 'half' as const,
    chrome: true,
    component: function PluginWidgetWrapper() {
      return <PluginWidget def={def} />
    },
  }))

  const all = [...BUILT_IN_WIDGETS, ...pluginWidgets]
  const ordered = mergeWidgetOrder(order, all)

  const setOrder = (ids: string[]) => {
    setOrderState(ids)
    try {
      window.localStorage.setItem(DASHBOARD_ORDER_KEY, JSON.stringify(ids))
    } catch {
      /* private mode */
    }
  }

  return { widgets: ordered, order: ordered.map((w) => w.id), setOrder }
}
