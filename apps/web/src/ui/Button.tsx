'use client'

import React, { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cx } from './cx'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * `primary` = the one main action on screen; `secondary` = subdued fill +
   * hairline for the 2nd..nth action (DESIGN.md §6); `ghost` = text-only
   * tertiary action; `danger` = destructive; `bare` = layout-only (the
   * className supplies the colors, e.g. per-grade fills on /review).
   */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'bare'
  /** Shows a spinner and disables the button while an action runs. */
  loading?: boolean
  /**
   * `md` is the size every button had before this prop existed; `sm` is the dense-panel size - less
   * padding, smaller type, a 32px floor. Both still take the 44px touch target on a coarse pointer,
   * because a dense button that cannot be tapped on a phone is worse than a full-size one.
   */
  size?: 'sm' | 'md'
  /** Leading icon (lucide element). */
  icon?: ReactNode
}

const SIZE: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'btn-sm',
  md: 'btn-md',
}

const VARIANT: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'btn',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn bg-rose-600 hover:bg-rose-700',
  bare: 'inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] [@media(pointer:coarse)]:min-h-11 active:scale-[0.97]',
  // bare keeps its caller-supplied radius via className; clay spring only
}

/**
 * The app's button. Wraps the global `.btn` / `.btn-secondary` / `.btn-ghost`
 * styles (which grow to 44px touch targets on coarse pointers) and adds
 * loading + icon slots.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon,
  disabled,
  className,
  children,
  type,
  onClick,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type ?? 'button'}
      disabled={disabled}
      // Loading keeps the button focusable: `disabled` would drop it from the tab order and lose
      // the keyboard user's place. Clicks are ignored instead (spec 16.80 CTL-001 rule 5).
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={
        loading
          ? (event) => {
              event.preventDefault()
            }
          : onClick
      }
      className={cx(
        VARIANT[variant],
        // `bare` is layout-only: its caller supplies the spacing, so a size class would fight it.
        variant === 'bare' ? undefined : SIZE[size],
        loading && 'cursor-progress opacity-50',
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}
