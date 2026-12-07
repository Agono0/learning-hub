'use client'

/**
 * Motion Primitives `Sliding Number`, adapted for this tree.
 *
 * Source: motion-primitives.com/docs/sliding-number (ibelick/motion-primitives,
 * `components/core/sliding-number.tsx`). It is a column of digits per place, and the column rolls to
 * the digit the new value needs, so a number that changes says so without a jump.
 *
 * What changed, and why:
 * - `react-use-measure` is not a dependency of this app, so a digit is exactly `1em` tall and the
 *   column travels in multiples of the font size. No measurement library, no extra package, and the
 *   roll does not depend on a layout pass.
 * - `useSpring` / `useTransform` / `motionValue` are not on `@/motion`'s surface, so each digit is a
 *   `motion.span` whose `y` is animated declaratively. Same spring, no new export.
 * - The transition is `duration.micro` / `ease.move` from the motion tokens instead of the source's
 *   hard-coded spring, so the readout obeys the app's motion law and rests instantly under
 *   `MotionConfig` when the person asked for less motion.
 *
 * The digits are `aria-hidden` and the value is announced once as text, so a screen reader reads
 * "68" rather than ten digits.
 */

import React from 'react'
import { motion, duration, ease } from '@/motion'
import { cn } from '@/components/ui/lib'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** One place of the number: a 1em window over a column of 0-9. */
function Digit({ value, place }: { value: number; place: number }) {
  const target = Math.floor(value / place) % 10
  return (
    <span
      className="relative inline-block overflow-hidden align-baseline"
      style={{ width: '1ch', height: '1em' }}
    >
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col items-center leading-none tabular-nums"
        animate={{ y: `-${target}em` }}
        initial={false}
        transition={{ duration: duration.micro / 1000, ease: ease.move }}
      >
        {DIGITS.map((digit) => (
          <span key={digit} className="leading-none">
            {digit}
          </span>
        ))}
      </motion.span>
    </span>
  )
}

export interface SlidingNumberProps {
  /** A whole number. The readout has no fractional part, so none is drawn. */
  value: number
  className?: string
}

export function SlidingNumber({ value, className }: SlidingNumberProps) {
  const whole = Math.max(0, Math.round(Number.isFinite(value) ? value : 0))
  const digits = String(whole).split('')
  const places = digits.map((_, index) => Math.pow(10, digits.length - index - 1))
  return (
    <span className={cn('inline-flex items-center tabular-nums', className)}>
      <span className="sr-only">{whole}</span>
      <span aria-hidden="true" className="inline-flex items-center">
        {digits.map((_, index) => (
          <Digit key={places[index]} value={whole} place={places[index]} />
        ))}
      </span>
    </span>
  )
}
