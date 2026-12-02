import React from 'react'
import { cx } from './cx'

const clampFraction = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))
const clampPercent = (v: number) => Math.min(100, Math.max(0, Number.isFinite(v) ? v : 0))

/**
 * Horizontal progress bar (spec 16, BRP-001).
 *
 * `value` is a fraction 0..1 and `percent` is 0..100; pass one of them, never a
 * percent into `value`. Five call sites did exactly that and every one of them
 * rendered a full bar while the number beside it read 40%, so a percent passed
 * to `value` now warns outside production instead of failing silently.
 */
export function ProgressBar({
  value,
  percent,
  label,
  className,
}: {
  value?: number
  percent?: number
  label?: string
  className?: string
}) {
  const raw = value ?? 0
  if (percent === undefined && raw > 1 && process.env.NODE_ENV !== 'production') {
    console.warn(
      `ProgressBar: value is a fraction 0..1, received ${raw}; pass percent for a 0..100 scale.`,
    )
  }
  const pct =
    percent === undefined ? Math.round(clampFraction(raw) * 100) : Math.round(clampPercent(percent))
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={cx(
        'h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-border)',
        className,
      )}
    >
      <div
        className="h-full rounded-full bg-indigo-500 transition-[width] duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

/**
 * Circular progress (course cards); `value` is 0..1, percentage shown inside.
 *
 * The ring is a progressbar with a value, not a picture with a fixed sentence
 * (spec 16, BRP-002): a screen reader reads the value and its changes instead of
 * the label text only. The drawn percent is hidden from the tree so it is not
 * read twice, the size never drops below 40 so the 11px text stays legible, and
 * at exactly 0 nothing is drawn, because the round cap left a dot.
 */
export function ProgressRing({
  value,
  size = 48,
  label,
}: {
  value: number
  size?: number
  label?: string
}) {
  const fraction = clampFraction(value)
  const pct = Math.round(fraction * 100)
  const dim = Math.max(40, size)
  const stroke = 5
  const r = (dim - stroke) / 2
  const circumference = 2 * Math.PI * r
  return (
    <div
      className="relative grid shrink-0 place-items-center"
      style={{ width: dim, height: dim }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label ?? `${pct}% complete`}
    >
      <svg width={dim} height={dim} className="-rotate-90" aria-hidden="true">
        <circle
          cx={dim / 2}
          cy={dim / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-neutral-200 dark:stroke-(--hub-border)"
        />
        {fraction > 0 && (
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - fraction)}
            className="stroke-indigo-500 transition-[stroke-dashoffset] duration-500"
          />
        )}
      </svg>
      <span
        aria-hidden="true"
        className="absolute text-[11px] font-semibold tabular-nums"
      >{`${pct}%`}</span>
    </div>
  )
}
