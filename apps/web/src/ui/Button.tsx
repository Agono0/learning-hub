'use client'

import React, { type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react'
import Link, { type LinkProps } from 'next/link'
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
  danger: 'btn-danger',
  // `bare` carries no family class, so the family's disabled rule never reached it: a disabled bare
  // button kept its label colour, its pointer events and its hover. The utilities here give it the
  // affordance the other variants get from `@layer components`.
  bare: 'inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] [@media(pointer:coarse)]:min-h-11 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed',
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

export interface ButtonLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Route to navigate to (a plain URL string or a `next/link` href object). */
  href: LinkProps['href']
  /** Same ladder as `Button`: `primary` is the one main action on screen. */
  variant?: NonNullable<ButtonProps['variant']>
  /** `md` everywhere unless the surface is a dense panel. */
  size?: NonNullable<ButtonProps['size']>
  /** Leading icon (lucide element). */
  icon?: ReactNode
}

/**
 * A navigation control that looks exactly like `Button`. Routes that need a link-shaped action were
 * hand-building `className="btn-ghost min-h-[44px] px-3 leading-[44px]"`; this is the kit answer, so
 * the variant ladder and the coarse-pointer touch target come from the same place as every button.
 */
export function ButtonLink({
  href,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={cx(VARIANT[variant], variant === 'bare' ? undefined : SIZE[size], className)}
      {...rest}
    >
      {icon}
      {children}
    </Link>
  )
}
