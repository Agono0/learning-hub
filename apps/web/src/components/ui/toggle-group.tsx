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

/** The segmented row. `type="single"` is the only shape this kit ships. */
export function SegmentedControl({
  className,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      className={cn(
        'flex w-full items-stretch gap-1 rounded-lg border border-(--glass-border) p-1',
        className,
      )}
      {...props}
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
        'relative inline-flex min-h-8 min-w-0 flex-1 items-center justify-center rounded-md px-1.5 py-1 sm:px-2',
        'text-11 font-medium text-secondary transition-colors duration-(--duration-fast) sm:text-xs',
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
export function SegmentedPill({ id }: { id: string }) {
  return (
    <motion.span
      aria-hidden="true"
      layoutId={id}
      className="absolute inset-0 rounded-md bg-hub-accent/20 shadow-sm ring-1 ring-(--ac-strong)"
      transition={{ duration: duration.micro / 1000, ease: ease.move }}
    />
  )
}
