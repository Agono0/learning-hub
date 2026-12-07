'use client'

/**
 * The pieces every dashboard system is built from, so all four speak one vocabulary.
 *
 * The rule that runs through this file is the owner's: anything selectable shows that it is
 * selectable without a tap. A lit surface plus a word, never colour alone: "Suggested" on the
 * first action, a visible chevron on the others, a labelled button for every edit, and a
 * "Chosen" mark on the row that is currently picked.
 */
import React from 'react'
import Link from 'next/link'
import { formatAppNumber } from '@/lib/format'
import { GlassPanel } from '@/components/ui/glass-panel'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  GripVertical,
  Pencil,
  Play,
  Repeat2,
  Timer,
  Zap,
} from 'lucide-react'
import { FOCUS_TARGET_MINUTES } from '@learning-hub/core/agenda'
import { levelFromXp } from '@learning-hub/core/xp'
import { ErrorBoundary } from '@/ui'
import { useDashCopy, type DashCopy } from '@/lib/dashboard-copy'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { BUILT_IN_WIDGETS } from '../widgets'
import { systemControlLabel, systemRule } from './copy'
import type { BlockId, DashboardSystem } from './types'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** The three things a person can start from Today, derived from the payload (never fetched). */
export type ActionId = 'action-review' | 'action-focus' | 'action-continue'

export interface ActionFacts {
  id: ActionId
  title: string
  detail: string
  meta: string
  href: string
  cta: string
  icon: React.ReactNode
}

export function actionFacts(id: ActionId, d: DashboardData, cp: DashCopy): ActionFacts | null {
  const { c, bidi } = cp
  if (id === 'action-review') {
    return {
      id,
      title: c('dash.action.review.title', `Review ${d.dueCount} cards`, { count: d.dueCount }),
      detail: c(
        'dash.action.review.detail',
        'Your queue is ready. A short session keeps them fresh.',
      ),
      meta: c('dash.action.review.meta', '{done} of {target} reviews done today', {
        done: d.reviewsToday,
        target: d.reviewTarget,
      }),
      href: '/review',
      cta: c('dash.action.review.cta', 'Start review'),
      icon: <Repeat2 className="h-4 w-4" aria-hidden />,
    }
  }
  if (id === 'action-focus') {
    const met = d.focusMinutesToday >= FOCUS_TARGET_MINUTES
    return {
      id,
      title: c('dash.action.focus.title', 'Start a focus block'),
      detail: c('dash.action.focus.detail', 'One timer, one task, no notifications.'),
      meta: met
        ? c('dash.action.focus.met', 'Goal met. {done} min today', { done: d.focusMinutesToday })
        : c('dash.action.focus.meta', '{done} of {goal} min today', {
            done: d.focusMinutesToday,
            goal: FOCUS_TARGET_MINUTES,
          }),
      href: '/focus',
      cta: c('dash.action.focus.cta', 'Start focus'),
      icon: <Timer className="h-4 w-4" aria-hidden />,
    }
  }
  const loop = d.openLoops?.[0]
  if (!loop) return null
  // How far in the learner is, from the only place the app records it: the lesson's
  // `lesson_progress.time_spent_sec`, which the dashboard now selects (#3912). Under half a minute
  // there is no honest number to print, so the card keeps the line it has always had.
  const recordedSec = loop.kind === 'lesson' ? (loop.timeSpentSec ?? 0) : 0
  const minutesIn = recordedSec >= 30 ? Math.max(1, Math.round(recordedSec / 60)) : 0
  return {
    id,
    // The heading names what is being continued and nothing else: the card's own label above it
    // already says this is waiting, and the button is the one place the action is worded. A verb
    // here also put 'كمّل' twice in three lines, and at heading size the meem under its shadda
    // reads as a second kaf.
    title: bidi(loop.title),
    detail: bidi(loop.context),
    meta:
      minutesIn > 0
        ? c('dash.action.continue.metaMinutes', '{count} min in', { count: minutesIn })
        : c('dash.action.continue.meta', 'Picked up where you stopped'),
    href: loop.href,
    cta: c('dash.action.continue.cta', 'Continue'),
    icon: <Play className="h-4 w-4" aria-hidden />,
  }
}

export function isAction(id: BlockId): id is ActionId {
  return id === 'action-review' || id === 'action-focus' || id === 'action-continue'
}

/** Which actions this payload can actually offer. */
export function availableActions(d: DashboardData): ActionId[] {
  const all: ActionId[] = ['action-review', 'action-focus', 'action-continue']
  return all.filter((id) => id !== 'action-continue' || Boolean(d.openLoops?.[0]))
}

/* ────────────────────────────── action surfaces ────────────────────────────── */

/**
 * One action, in the shape its system uses. `choice` is a row that is picked and then started;
 * `stop` is a rail stop that opens in place; `card` is the single card a deck shows.
 */
export function ActionSurface({
  facts,
  shape,
  picked,
  suggested,
  onPick,
  open,
  onToggle,
  compact,
}: {
  facts: ActionFacts
  shape: 'choice' | 'stop' | 'card'
  picked?: boolean
  suggested?: boolean
  onPick?: () => void
  open?: boolean
  onToggle?: () => void
  /** The parent already shows the title and the progress line; show the detail and the button only. */
  compact?: boolean
}) {
  const { c } = useDashCopy()
  const lit = picked || open
  if (compact) {
    return (
      <div className="ps-1">
        <p className="text-13 leading-relaxed text-secondary">{facts.detail}</p>
        <Link
          href={facts.href}
          className="btn mt-3 flex h-11 w-full items-center justify-center text-sm"
        >
          {facts.cta}
          <ArrowRight className="ms-1 h-4 w-4 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    )
  }
  const body = (
    <>
      <div className="flex items-start gap-3">
        <span
          className={cx(
            'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full',
            lit
              ? 'bg-[color-mix(in_oklab,var(--ac-mid)_22%,transparent)] text-ac-text'
              : 'bg-neutral-100 text-secondary dark:bg-(--hub-panel-2)',
          )}
        >
          {lit ? <Check className="h-4 w-4" aria-hidden /> : facts.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-15 font-semibold leading-snug text-strong">{facts.title}</span>
            {(suggested || picked) && (
              <span className="rounded-full bg-[color-mix(in_oklab,var(--ac-mid)_20%,transparent)] px-2 py-0.5 text-10 font-medium text-ac-text">
                {picked ? c('dash.mark.chosen', 'Chosen') : c('dash.mark.suggested', 'Suggested')}
              </span>
            )}
          </span>
          <span className="mt-1 block text-13 leading-relaxed text-secondary">{facts.detail}</span>
          <span className="mt-1 block text-11 text-tertiary">{facts.meta}</span>
        </span>
        {!lit && shape !== 'card' && (
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-tertiary rtl:-scale-x-100" aria-hidden />
        )}
      </div>
      {lit && (
        <div className="mt-3 ps-11">
          <Link
            href={facts.href}
            className="btn h-10 w-full text-sm [@media(pointer:coarse)]:min-h-11"
          >
            {facts.cta}
            <ArrowRight className="ms-1 h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </Link>
        </div>
      )}
    </>
  )

  if (shape === 'card') {
    return (
      <GlassPanel radius={18} className="p-4">
        {body}
        {!lit && (
          <div className="mt-3 flex items-center gap-2">
            <Link href={facts.href} className="btn h-11 flex-1 text-sm">
              {facts.cta}
              <ArrowRight className="ms-1 h-4 w-4 rtl:-scale-x-100" aria-hidden />
            </Link>
          </div>
        )}
      </GlassPanel>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={lit}
      onClick={onPick ?? onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          ;(onPick ?? onToggle)?.()
        }
      }}
      className={cx(
        'panel cursor-pointer p-3.5 transition-[transform,box-shadow,background-color] duration-(--duration-fast) ease-out',
        lit
          ? 'bg-[color-mix(in_oklab,var(--ac-mid)_11%,transparent)] ring-1 ring-[var(--ac-mid)]'
          : 'hover:-translate-y-0.5 hover:border-neutral-300 dark:hover:border-[var(--hub-border-strong)]',
      )}
    >
      {body}
      {shape === 'stop' && open && (
        <span className="mt-2 block ps-11 text-11 text-tertiary">
          <ChevronDown className="inline h-3 w-3" aria-hidden />{' '}
          {c('dash.systems.openNow', 'Open now')}
        </span>
      )}
    </div>
  )
}

/* ────────────────────────────── week strip ────────────────────────────── */

export function WeekStrip({ data }: { data: DashboardData }) {
  const { c } = useDashCopy()
  const left = Math.max(0, data.reviewTarget - data.reviewsToday)
  const stats = [
    {
      href: '/analytics',
      label: c('dash.week.streak', 'streak'),
      value: formatAppNumber(data.streak.current),
      sub: c('dash.week.best', 'best {n}', { n: data.streak.best }),
      icon: <Flame className="h-3 w-3 text-status-warning-text" aria-hidden />,
    },
    {
      href: '/analytics',
      label: c('dash.week.xp', 'XP today'),
      value: formatAppNumber(data.xpToday),
      // Level comes from total XP (the same number the header shows), never a placeholder.
      sub: c('dash.week.level', 'level {n}', { n: levelFromXp(data.xpTotal) }),
      icon: <Zap className="h-3 w-3 text-ac-text" aria-hidden />,
    },
    {
      href: '/review',
      label: c('dash.week.reviews', 'reviews'),
      value: `${formatAppNumber(data.reviewsToday)}/${formatAppNumber(data.reviewTarget)}`,
      sub:
        left === 0
          ? c('dash.week.met', 'target met')
          : c('dash.week.left', '{n} to go', { n: left }),
      icon: <Repeat2 className="h-3 w-3 text-status-info-text" aria-hidden />,
    },
  ]
  return (
    <section className="mt-5" aria-label={c('dash.week.title', 'Your week')}>
      <h2 className="px-1 text-13 font-medium text-secondary">
        {c('dash.week.title', 'Your week')}
      </h2>
      <GlassPanel radius={18} className="mt-2 flex items-stretch gap-0.5 p-1">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="flex flex-1 flex-col rounded-xl px-2.5 py-2 transition-colors hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
          >
            <span className="flex items-center gap-1 text-11 text-tertiary">
              {s.icon}
              {s.label}
            </span>
            <span className="mt-0.5 text-17 font-semibold leading-none text-strong tnum">
              {s.value}
            </span>
            <span className="mt-1 text-10 text-tertiary">{s.sub}</span>
          </Link>
        ))}
      </GlassPanel>
    </section>
  )
}

/* ────────────────────────────── widget blocks ────────────────────────────── */

/** A registered widget, rendered by the same registry the grid system uses. */
export function WidgetBlock({ id, data }: { id: BlockId; data: DashboardData }) {
  const { c } = useDashCopy()
  const def = BUILT_IN_WIDGETS.find((w) => w.id === id)
  if (!def) return null
  const Widget = def.component
  return (
    <ErrorBoundary label={widgetTitle(id, c)} resetKey={0}>
      <Widget data={data} />
    </ErrorBoundary>
  )
}

export function widgetTitle(id: BlockId, c: DashCopy['c']): string {
  const fallback = BUILT_IN_WIDGETS.find((w) => w.id === id)?.title ?? id
  return c(`dash.widget.${id}`, fallback)
}

/* ────────────────────────────── editing ────────────────────────────── */

/** The edit control, named for the system it edits. */
export function EditButton({
  system,
  onClick,
  disabled,
}: {
  system: DashboardSystem
  onClick: () => void
  disabled?: boolean
}) {
  const { c } = useDashCopy()
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="btn-ghost inline-flex h-10 items-center justify-center gap-2 px-3 text-12 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
    >
      <Pencil className="h-3.5 w-3.5" aria-hidden />
      {systemControlLabel(c, system)}
    </button>
  )
}

/** The banner that states what mode you are in and what this system allows. */
export function EditBanner({ system, onDone }: { system: DashboardSystem; onDone: () => void }) {
  const { c } = useDashCopy()
  return (
    <div
      role="status"
      className="mb-3 flex items-start gap-2 rounded-xl border border-[var(--ac-mid)] bg-[color-mix(in_oklab,var(--ac-mid)_12%,transparent)] px-3 py-2.5"
    >
      <Pencil className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ac-text" aria-hidden />
      <p className="min-w-0 flex-1 text-12 leading-relaxed text-secondary">
        {systemRule(c, system)}
      </p>
      <button
        type="button"
        onClick={onDone}
        className="btn h-8 shrink-0 px-3 text-12 [@media(pointer:coarse)]:min-h-11"
      >
        {c('dash.edit.done', 'Done')}
      </button>
    </div>
  )
}

/**
 * Per-block edit chrome: labelled controls, not bare icons, and the same words in every system.
 * The grip is decoration; "Move up", "Move down" and "Hide" are the controls.
 */
export function BlockEditRow({
  label,
  canUp,
  canDown,
  hidden,
  canHide,
  onUp,
  onDown,
  onHide,
}: {
  label: string
  canUp: boolean
  canDown: boolean
  hidden: boolean
  canHide: boolean
  onUp: () => void
  onDown: () => void
  onHide: () => void
}) {
  const { c } = useDashCopy()
  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-1.5 rounded-lg bg-neutral-100 px-2 py-1.5 dark:bg-(--hub-panel-2)">
      <GripVertical className="h-3.5 w-3.5 shrink-0 text-tertiary" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-11 text-secondary">{label}</span>
      <button
        type="button"
        onClick={onUp}
        disabled={!canUp}
        className="rounded-md px-1.5 py-1 text-11 text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel) disabled:opacity-40"
      >
        {c('dash.edit.moveUp', 'Move up')}
      </button>
      <button
        type="button"
        onClick={onDown}
        disabled={!canDown}
        className="rounded-md px-1.5 py-1 text-11 text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel) disabled:opacity-40"
      >
        {c('dash.edit.moveDown', 'Move down')}
      </button>
      {canHide && (
        <button
          type="button"
          onClick={onHide}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-11 text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel) h-6 [@media(pointer:coarse)]:min-h-11"
        >
          {hidden ? (
            <Eye className="h-3 w-3" aria-hidden />
          ) : (
            <EyeOff className="h-3 w-3" aria-hidden />
          )}
          {hidden ? c('dash.edit.show', 'Show') : c('dash.edit.hide', 'Hide')}
        </button>
      )}
    </div>
  )
}

/** A block wrapped in the chrome edit mode adds: outline, label, controls. */
export function Editable({
  edit,
  label,
  canUp,
  canDown,
  hidden,
  canHide,
  onUp,
  onDown,
  onHide,
  children,
}: {
  edit: boolean
  label: string
  canUp: boolean
  canDown: boolean
  hidden: boolean
  canHide: boolean
  onUp: () => void
  onDown: () => void
  onHide: () => void
  children: React.ReactNode
}) {
  const { c } = useDashCopy()
  if (!edit) return <>{children}</>
  return (
    <div
      className={cx(
        'rounded-xl p-1.5 ring-1 ring-dashed',
        hidden
          ? 'opacity-60 ring-neutral-300 dark:ring-(--hub-border-strong)'
          : 'ring-[var(--ac-mid)]',
      )}
    >
      <BlockEditRow
        label={label}
        canUp={canUp}
        canDown={canDown}
        hidden={hidden}
        canHide={canHide}
        onUp={onUp}
        onDown={onDown}
        onHide={onHide}
      />
      {hidden ? (
        <p className="px-1 pb-1 text-11 text-tertiary">
          {c('dash.systems.hiddenOnThisPage', 'Hidden on this page.')}
        </p>
      ) : (
        children
      )}
    </div>
  )
}
