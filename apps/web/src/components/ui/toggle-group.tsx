'use client'

/**
 * Segmented control for the page layer (`src/components/ui`) — Radix `ToggleGroup` wearing the
 * panel surfaces. It exists because the settings page needs a choose-one row that is a row of
 * choices rather than a select: the same shape `ChipPicker` draws, with roving focus and
 * arrow-key navigation instead of Tab-through-every-chip.
 *
 * Semantics: Radix's single group is a `radiogroup` of `radio` items, so a screen reader reads the
 * chosen value and arrow keys move between choices. Deselecting is not a state a setting has, so
 * the caller ignores the empty value Radix sends when the active item is pressed again.
 *
 * Motion law — transform/opacity only, tokens only: the selected pill is a `layoutId` element the
 * caller animates with `duration.micro` / `ease.move`, and the item itself only changes colour
 * (CSS `transition-colors`). Reduced motion is framer's `MotionConfig` at the Providers root.
 */

import React from 'react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { duration, ease, motion } from '@/motion'
import { cn } from './lib'

type RootProps = React.ComponentProps<typeof ToggleGroupPrimitive.Root>
/** The single-choice half of Radix's union; `type` is not the caller's to set. */
type SingleProps = Omit<Extract<RootProps, { type: 'single' }>, 'type'>

/** The segmented row. `type="single"` is the only shape this kit ships. */
export function SegmentedControl({ className, ...props }: SingleProps) {
  return (
    <ToggleGroupPrimitive.Root
      {...props}
      type="single"
      className={cn(
        // Two columns below `sm`, one row above it. The columns are the rule that keeps a segment's
        // text on one line at 390: at that width four choices in one row leave each of them about
        // 68px, and "Full width" (or Arabic "عرض كامل") wraps inside its own pill, which makes that
        // pill taller than its siblings and breaks the row. In two columns each segment has half
        // the row, whatever the locale or the label.
        'grid w-full grid-cols-2 items-stretch gap-1 rounded-lg border border-(--glass-border) p-1 sm:flex',
        className,
      )}
    />
  )
}

/** One choice in the row. The caller draws the selected pill inside it. */
export function SegmentedItem({
  className,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        'relative inline-flex min-h-8 min-w-0 w-full items-center justify-center rounded-md px-1.5 py-1 sm:w-auto sm:flex-1 sm:px-2',
        'whitespace-nowrap text-11 font-medium text-secondary transition-colors duration-(--duration-fast) sm:text-xs',
        'hover:text-ac-text data-[state=on]:text-ac-text',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-(--ac-strong)',
        'focus-visible:ring-offset-1 focus-visible:ring-offset-(--hub-bg)',
        '[@media(pointer:coarse)]:min-h-11',
        className,
      )}
      {...props}
    />
  )
}

/**
 * The selected pill. It is a `layoutId` element so it morphs from the choice it was on to the one
 * it lands on instead of hard-swapping a background; `duration.micro` / `ease.move` are the
 * blueprint's tokens for a control changing state, and framer's `MotionConfig` at the Providers
 * root swaps it instantly under reduced motion. `id` must be unique per control.
 */
export function SegmentedPill({ id, star = false }: { id: string; star?: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      layoutId={id}
      className="absolute inset-0 rounded-md bg-hub-accent/20 shadow-sm ring-1 ring-(--ac-strong)"
      transition={{ duration: duration.micro / 1000, ease: ease.move }}
    >
      {/* React Bits `StarBorder` on the chosen pill only: one light travelling round its edge. It is
          a masked ring, not a canvas, so the pill's box does not change. */}
      {star ? <span className="lh-star-border" /> : null}
    </motion.span>
  )
}
