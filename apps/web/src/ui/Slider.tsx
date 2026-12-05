'use client'

import React, { useId } from 'react'
import { cx } from './cx'
import { nextSliderValue } from '@/lib/slider-value'

/**
 * Labelled range input for numeric settings — replaces the 29 raw
 * `type="range"` inputs. Value + unit render in the label row so the current
 * setting is always readable while dragging.
 */
export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format,
  disabled,
  className,
  allowTyping,
  numberLabel,
  ...rest
}: {
  label: React.ReactNode
  value: number
  /** Called with the next numeric value. */
  onChange: (next: number) => void
  min: number
  max: number
  step?: number
  /** Renders the current value in the label row (e.g. `v => \`${v} min\``). */
  format?: (value: number) => React.ReactNode
  disabled?: boolean
  className?: string
  /**
   * Shows a number field beside the track so a value can be typed exactly, for anyone who cannot
   * drag precisely. Both controls read the same value; a typed value is clamped and snapped to the
   * step, and text that cannot be read leaves the setting as it was (see lib/slider-value.ts).
   */
  allowTyping?: boolean
  /** Accessible name for the number field; pass a translated string. */
  numberLabel?: string
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'min' | 'max' | 'step' | 'value' | 'onChange'
>) {
  const id = useId()
  return (
    <div className={cx('space-y-1', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <span className="flex items-center gap-2">
          {allowTyping ? (
            <input
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              step={step}
              value={value}
              disabled={disabled}
              aria-label={numberLabel}
              onChange={(e) => onChange(nextSliderValue(e.target.value, value, { min, max, step }))}
              className={cx(
                'w-20 rounded-md border border-neutral-300 bg-transparent px-2 py-1 text-sm tabular-nums text-secondary',
                'focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:outline-none',
                'disabled:opacity-50 dark:border-neutral-700',
              )}
            />
          ) : (
            <span className="text-sm font-semibold tabular-nums text-secondary">
              {format ? format(value) : value}
            </span>
          )}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={format ? String(format(value)) : String(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cx(
          'w-full accent-indigo-600 disabled:opacity-50',
          'focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none',
          '[@media(pointer:coarse)]:h-11',
        )}
        {...rest}
      />
    </div>
  )
}
