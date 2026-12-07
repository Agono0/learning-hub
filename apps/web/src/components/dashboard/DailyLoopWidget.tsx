'use client'

/**
 * Review loop: two progress rings, the due queue and reviews logged today
 * against a soft target. Focus minutes, level and streak live in the Today hero
 * stat tiles (TodayStatTiles), so this widget no longer repeats them: each
 * number on Today now has exactly one home.
 *
 * Pure display: everything comes from the dashboard payload (no fetches), so
 * it refreshes whenever `queryKeys.dashboard` invalidates — including focus
 * completion (use-global-timer) — and the live-focus badge rides along.
 * Display-only by design law: no CTAs here, the page's primary action stays
 * in the header.
 */
import React, { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import Link from 'next/link'
import { useMotionValueEvent, useSpring, MotionSurface, MotionItem } from '@/motion'
import { Badge, ProgressRing } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { motionOK } from '@/lib/motion'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import type { WidgetProps } from './widgets'
import { countLabel, focusBadgeLabel, reviewTargetOf } from './momentum-model'
import { useDashCopy } from '@/lib/dashboard-copy'
import { GlassPanel } from '@/components/ui/glass-panel'

/** Due-queue size the "due now" ring saturates at — any real queue reads as "ready". */
const DUE_SATURATION = 20

/**
 * Spring tuning for the ring fills — the same physics as the shared `claySpring`
 * transition (stiffness 400, damping 28), expressed as `useSpring` options.
 */
const RING_SPRING = { stiffness: 400, damping: 28 }

/** One ring tile of the strip. */
interface LoopTile {
  key: string
  /** the big raw number under the ring */
  value: number
  /** soft target shown after the value ("/ 20") — omitted when absolute */
  target: number | null
  label: string
  /** ring fill 0..1 */
  fraction: number
  ringLabel: string
}

/**
 * One ring tile, extracted from the `.map` in {@link DailyLoopWidget} so per-tile hooks
 * are legal (hooks cannot be called inside a `.map` callback). Layout, pastel and labels
 * are untouched; two motion layers ride on top, both motion-law compliant and
 * hydration-safe:
 *
 * - Count-up: the big number tweens to its value via {@link useGsapCountUp} — SSR (and
 *   the renderToString integration tests) still see the final number, because the hook
 *   only rewrites `textContent` client-side and only when `motionOK()`.
 * - Ring fill: instead of the kit's CSS dash-offset lerp, the fill springs to the latest
 *   `tile.fraction` (`RING_SPRING`), so dashboard refreshes (reviews logged, focus
 *   minutes) glide instead of stepping. `ringValue` state initializes to `tile.fraction`,
 *   so SSR and the first client render pass the identical number to
 *   {@link ProgressRing}; the spring is driven and subscribed only when `motionOK()`, and
 *   the render falls back to `tile.fraction` when motion is off, so reduced-motion and
 *   e-ink stay exact and never go stale.
 *
 * Entrance is owned by the parent `Stagger`/`StaggerItem` pair (40ms per child via
 * `STAGGER_STEP_S`, totals kept <300ms — the same rhythm the old `animate-fade-in-up` +
 * `animationDelay` mechanism provided).
 */
function LoopTileView({ tile }: { tile: LoopTile }): ReactElement {
  const countRef = useGsapCountUp(tile.value)
  const [ringValue, setRingValue] = useState(tile.fraction)
  const ringSpring = useSpring(tile.fraction, RING_SPRING)

  useEffect(() => {
    if (!motionOK()) {
      // Reduced motion / e-ink: pin the spring value to the real fraction with no
      // animation, so it can never drift from the truth if motion is re-enabled later.
      ringSpring.jump(tile.fraction)
      return
    }
    // framer-motion 14's number source for useSpring is initial-only, so drive the
    // target explicitly; `set` animates via the follow interceptor and steers any
    // in-flight animation instead of restarting it.
    ringSpring.set(tile.fraction)
  }, [ringSpring, tile.fraction])

  useMotionValueEvent(ringSpring, 'change', (v) => {
    if (!motionOK()) return
    setRingValue(v)
  })

  return (
    <>
      <ProgressRing
        value={motionOK() ? ringValue : tile.fraction}
        size={64}
        label={tile.ringLabel}
      />
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        <span ref={countRef}>{tile.value}</span>
        {tile.target != null && (
          <span className="text-sm font-normal text-tertiary"> / {tile.target}</span>
        )}
      </p>
      <p className="text-xs text-tertiary">{tile.label}</p>
    </>
  )
}

export function DailyLoopWidget({ data: d }: WidgetProps) {
  const { c } = useDashCopy()
  const dueFraction =
    d.dueCount > 0 ? Math.min(1, d.dueCount / Math.max(d.dueCount, DUE_SATURATION)) : 0
  const target = reviewTargetOf(d.reviewTarget)
  const reviewFraction = Math.min(1, d.reviewsToday / target)

  const tiles: LoopTile[] = [
    {
      key: 'due',
      value: d.dueCount,
      target: null,
      label:
        d.dueCount > 0 ? c('dash.loop.dueNow', 'Due now') : c('dash.loop.allClear', 'all clear'),
      fraction: dueFraction,
      ringLabel:
        d.dueCount > 0
          ? c('dash.loop.cardsDue', countLabel(d.dueCount, 'card due', 'cards due'), {
              count: d.dueCount,
            })
          : c('dash.loop.allClearRing', 'All clear — no cards due right now'),
    },
    {
      key: 'reviews',
      value: d.reviewsToday,
      // Past the target the number stands alone: "60 / 20" reads as a ratio over one.
      target: d.reviewsToday > target ? null : target,
      label: c('dash.loop.reviewsToday', 'Reviews today'),
      fraction: reviewFraction,
      ringLabel:
        d.reviewsToday > target
          ? c(
              'dash.loop.pastTarget',
              `${d.reviewsToday} reviews today, past the target of ${target}`,
              { count: d.reviewsToday, target },
            )
          : c('dash.loop.ofTarget', `${d.reviewsToday} of ${target} reviews today`, {
              count: d.reviewsToday,
              target,
            }),
    },
  ]

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="p-4"
      aria-label={c('dash.loop.title', 'Review loop')}
    >
      {/* Kit SectionHeader (audit L5); the live-focus badge rides the action
          slot and keeps its 44px touch target. */}
      <SectionHeader
        title={c('dash.loop.title', 'Review loop')}
        action={
          d.runningFocus ? (
            <Link
              href="/focus"
              className="inline-flex min-h-[44px] items-center rounded-full hover:opacity-80"
            >
              <Badge tone="accent" dot pulse>
                {focusBadgeLabel(
                  d.runningFocus.startedAt,
                  d.runningFocus.plannedMinutes,
                  new Date(),
                  c,
                )}
              </Badge>
            </Link>
          ) : undefined
        }
      />
      <MotionSurface id="dashboard.daily-loop-widget.list" className="mt-3 grid grid-cols-2 gap-3">
        {tiles.map((t, i) => (
          <MotionItem key={t.key} index={i} className="panel-inset p-3">
            <LoopTileView tile={t} />
          </MotionItem>
        ))}
      </MotionSurface>
    </GlassPanel>
  )
}
