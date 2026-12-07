import React, { type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { GlassPanel } from '@/components/ui/glass-panel'
import { cx } from './cx'
import { AuraSvg, type AuraShape } from '@/components/ui/card-aura'

export interface StatCardProps {
  /** Metric label (e.g. "Due now", "Daily Streak") */
  label: ReactNode
  /** Primary metric value (e.g. 42, "14 days", "Level 5") */
  value: ReactNode
  /** Icon displayed in the header */
  icon?: ReactNode
  /** Optional trend or delta metric */
  trend?: {
    value: string | number
    direction?: 'up' | 'down' | 'neutral'
    label?: string
    /**
     * Which direction is the good one for this metric. Default `'up'`, because most numbers here
     * (streak, XP, mastery) are better higher. Set `'down'` for a count where falling is the win,
     * such as overdue cards, so the tile does not paint a good week red.
     */
    goodDirection?: 'up' | 'down'
  }
  /** Optional badge displayed in the top right */
  badge?: ReactNode
  /** Optional progress bar (0 to 1, or absolute with max) */
  progress?: {
    value: number
    max?: number
    label?: string
  }
  /** Contextual hint or detail beneath the value */
  hint?: ReactNode
  /** Visual variant */
  variant?: 'glass' | 'elevated' | 'standard'
  /** Accent color tint for the icon container */
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'neutral'
  /** Additional container classes */
  className?: string
  /**
   * Decorative shape behind the pane. `'none'` opts out; every other value draws one of the
   * glassmorphism shapes from components/ui/card-aura.tsx (aria-hidden, palette-coloured).
   */
  aura?: AuraShape | 'none'
  /** Click action */
  onClick?: () => void
}

const ACCENT_STYLES = {
  indigo: 'bg-indigo-500/10 text-ac-text dark:text-indigo-400 border-indigo-500/20',
  emerald:
    'bg-emerald-500/10 text-status-success-text dark:text-status-success-text border-emerald-500/20',
  amber:
    'bg-amber-500/10 text-status-warning-text dark:text-status-warning-text border-amber-500/20',
  rose: 'bg-rose-500/10 text-danger-text dark:text-danger-text border-rose-500/20',
  neutral: 'bg-neutral-500/10 text-neutral-600 dark:text-faint border-neutral-500/20',
} as const

/**
 * Which corner the aura hangs from. `corner` is the top end, which is also where the badge and the
 * trend pill sit, so a tile that has one of them puts the aura at the bottom end instead and the
 * shape never sits behind the badge text. A tile with neither keeps the original corner.
 */
export function auraPlacement(hasHeaderBadge: boolean): 'corner' | 'br' {
  return hasHeaderBadge ? 'br' : 'corner'
}

/** The percentage a bar shows, with a guard for a max that cannot be divided by. */
export function progressPercent(value: number, max: number | undefined): number {
  const safeMax = max === undefined ? 1 : max
  const safeValue = Number.isFinite(value) ? value : 0
  if (!Number.isFinite(safeMax) || safeMax <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((safeValue / safeMax) * 100)))
}

/** What a screen reader hears for a trend, so the arrow and the tint are not the only signal. */
export function trendMeaning(
  direction: 'up' | 'down' | 'neutral',
  goodDirection: 'up' | 'down',
): string {
  if (direction === 'neutral') return 'no change'
  return direction === goodDirection ? 'moving the right way' : 'moving the wrong way'
}

/**
 * The variants differ by the spotlight and nothing else: all three are the glass material now.
 * `panel` used to be here and it was the CSS pane - translucent and blurred, but flat, with no
 * refraction - so a metric tile was the one surface on the dashboard that never bent the field.
 */
const VARIANT_STYLES = {
  glass: 'bento-tile p-4',
  elevated: 'p-4',
  standard: 'p-4',
} as const

/**
  High-aesthetic metric tile adhering to getdesign.md standards.
  Calm, accessible, dark-mode aware, with optional micro-progress bars and trend indicators.
 */
export function StatCard({
  label,
  value,
  icon,
  trend,
  badge,
  progress,
  hint,
  variant = 'glass',
  accent = 'indigo',
  className,
  aura = 'liquid',
  onClick,
}: StatCardProps) {
  const isInteractive = Boolean(onClick)
  const pct = progress ? progressPercent(progress.value, progress.max) : null
  const goodDirection = trend?.goodDirection ?? 'up'
  const trendDirection = trend?.direction ?? 'neutral'
  const trendTone =
    trendDirection === 'neutral'
      ? 'bg-neutral-500/10 text-neutral-600 dark:text-faint'
      : trendDirection === goodDirection
        ? 'bg-emerald-500/10 text-status-success-text dark:text-status-success-text'
        : 'bg-rose-500/10 text-danger-text dark:text-danger-text'
  // The bar has no text of its own, so its accessible name comes from the label, then the tile.
  const barName =
    progress?.label ?? (typeof label === 'string' && label.length > 0 ? label : 'Progress')

  // A clickable tile is a real <button> (not a div with role="button") so it
  // gets keyboard activation, focus and screen-reader semantics for free.
  const Tag = (isInteractive ? 'button' : 'div') as 'button' | 'div'

  return (
    <GlassPanel
      as={Tag}
      radius={18}
      {...(isInteractive ? { type: 'button' as const, onClick } : {})}
      className={cx(
        VARIANT_STYLES[variant],
        'block w-full text-start',
        isInteractive && 'cursor-pointer',
        className,
      )}
    >
      {aura !== 'none' && (
        <span
          className={`card-aura card-aura--${auraPlacement(Boolean(badge) || Boolean(trend))}`}
          aria-hidden="true"
        >
          <AuraSvg shape={aura} />
        </span>
      )}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon && (
            <div
              className={cx(
                'flex h-7 w-7 items-center justify-center rounded-lg border text-xs',
                ACCENT_STYLES[accent],
              )}
            >
              {icon}
            </div>
          )}
          <span className="text-xs font-medium text-tertiary dark:text-faint">{label}</span>
        </div>

        {badge && <div>{badge}</div>}

        {trend && (
          <div
            className={cx(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-11 font-medium',
              trendTone,
            )}
          >
            {trendDirection === 'up' && <ArrowUp className="h-3 w-3" aria-hidden="true" />}
            {trendDirection === 'down' && <ArrowDown className="h-3 w-3" aria-hidden="true" />}
            {trendDirection === 'neutral' && <Minus className="h-3 w-3" aria-hidden="true" />}
            <span className="sr-only">{trendMeaning(trendDirection, goodDirection)}: </span>
            <span>{trend.value}</span>
            {trend.label && <span className="ms-0.5 text-10 opacity-70">{trend.label}</span>}
          </div>
        )}
      </div>

      <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-100">
        {value}
      </div>

      {progress && pct !== null && (
        <div className="mt-2 space-y-1">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct}%`}
            aria-label={barName}
            className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200/70 dark:bg-(--hub-border)"
          >
            <div
              className="h-full rounded-full bg-indigo-500 transition-[width] duration-(--duration-slow)"
              style={{ width: `${pct}%` }}
            />
          </div>
          {progress.label && (
            <div className="flex justify-between text-10 text-tertiary dark:text-faint">
              <span>{progress.label}</span>
              <span>{pct}%</span>
            </div>
          )}
        </div>
      )}

      {hint && <div className="mt-1 text-xs text-tertiary dark:text-faint">{hint}</div>}
    </GlassPanel>
  )
}
