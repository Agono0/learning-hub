import React, { type ReactNode } from 'react'
import { cx } from './cx'

/** A friendly "nothing here yet" block that always offers a next step. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  description,
  body,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  /** The muted line under the title. `body` is the same thing under the name the T5 report uses. */
  description?: ReactNode
  body?: ReactNode
  className?: string
}) {
  const detail = description ?? body
  return (
    <div
      className={cx(
        'flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-neutral-300 bg-neutral-50/60 px-4 py-12 text-center dark:border-(--hub-border) dark:bg-(--hub-panel)/40',
        className,
      )}
    >
      {icon && <div className="text-faint">{icon}</div>}
      <div className="font-medium">{title}</div>
      {detail && <div className="max-w-sm text-sm text-tertiary">{detail}</div>}
      {children && <div className="max-w-sm text-sm text-tertiary">{children}</div>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  )
}

const BADGE_TONE = {
  neutral: 'bg-neutral-100 text-neutral-700 dark:bg-(--hub-panel-2) dark:text-secondary',
  accent: 'bg-indigo-600/15 text-ac-text dark:text-indigo-300',
  success: 'bg-emerald-600/15 text-status-success-text dark:text-status-success-text',
  warning: 'bg-amber-500/15 text-status-warning-text dark:text-status-warning-text',
  /* Measured as painted: the danger pair is 4.86:1 in light (text #be123c on the composited
     fill rgb(249,219,224)) and 5.63:1 in dark. Both clear AA for normal text, and the light
     margin is thin: any change to this fill or to --danger-text needs a re-measure, not a look. */
  danger: 'bg-rose-600/15 text-danger-text dark:text-danger-text',
  violet: 'bg-indigo-600/15 text-ac-text dark:text-indigo-300',
  cyan: 'bg-sky-600/15 text-sky-800 dark:text-status-info-text',
  /** An informational callout: the same status-info token as cyan, named for
   * the intent call sites actually ask for. */
  info: 'bg-sky-600/15 text-sky-800 dark:text-status-info-text',
} as const

const BADGE_DOT = {
  neutral: 'bg-neutral-400 dark:bg-neutral-500',
  accent: 'bg-indigo-500',
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  violet: 'bg-indigo-500',
  cyan: 'bg-sky-500',
  info: 'bg-sky-500',
} as const

/** Small status pill with optional dot indicator and pulse animation. */
export function Badge({
  tone = 'neutral',
  dot = false,
  pulse = false,
  icon,
  children,
  className,
  ...rest
}: {
  tone?: keyof typeof BADGE_TONE
  dot?: boolean
  pulse?: boolean
  icon?: ReactNode
  children: ReactNode
  className?: string
  'data-testid'?: string
}) {
  return (
    <span
      data-testid={rest['data-testid']}
      className={cx(
        // A badge holds values this component did not write - a tag, a slug, a term pulled out of a
        // learner's own sentence - so it can be longer than the row it sits in. `anywhere` is the one
        // overflow value that also shrinks the item's min-content width, which is what lets a badge
        // break inside a flex row instead of pushing past the panel edge and over its neighbours.
        'inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium [overflow-wrap:anywhere]',
        BADGE_TONE[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={cx('h-1.5 w-1.5 rounded-full', BADGE_DOT[tone], pulse && 'animate-glow-pulse')}
        />
      )}
      {icon}
      {children}
    </span>
  )
}

/**
 * A value whose direction is not known at build time (a service error, a learner's title, an
 * imported document name) inside a sentence or block that has its own direction. `bdi` isolates it
 * from the surrounding text and `dir="auto"` gives it the direction of its own first strong letter,
 * so an English clause in an Arabic block keeps its full stop at its own end. Never force `ltr`
 * or `rtl` on such a value; use `LtrBlock` for text that is always English.
 */
export function Bidi({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <bdi dir="auto" className={className}>
      {children}
    </bdi>
  )
}

/**
 * Text that is always English (engine output, a fixed advisory) inside a page that can be RTL. The
 * block carries `dir="ltr"` and an start alignment so its punctuation and its edge stay put.
 */
export function LtrBlock({
  children,
  className,
  as: Tag = 'div',
}: {
  children?: ReactNode
  className?: string
  as?: 'div' | 'p' | 'span'
}) {
  return (
    <Tag dir="ltr" className={cx('text-start', className)}>
      {children}
    </Tag>
  )
}

/** Inline alert for errors / warnings / confirmations. */
export function Callout({
  tone = 'neutral',
  title,
  children,
  className,
  role,
}: {
  tone?: keyof typeof BADGE_TONE
  title?: ReactNode
  children?: ReactNode
  className?: string
  /** Overrides the role the tone implies, for a callout that is a named landmark or an alert. */
  role?: string
}) {
  return (
    <div
      role={role ?? (tone === 'danger' ? 'alert' : 'status')}
      className={cx('rounded-[16px] px-3 py-2 text-sm', BADGE_TONE[tone], className)}
    >
      {title && <div className="font-medium">{title}</div>}
      {children}
    </div>
  )
}

/**
 * The words beside skeletons (WCAG 2.2 SC 4.1.3). A screen made only of `Skeleton` blocks says
 * nothing to a screen reader, because the blocks are `aria-hidden`; this line is the sentence that
 * tells the reader the screen is loading rather than empty, and it is announced when it appears.
 */
export function LoadingStatus({ label = 'Loading…' }: { label?: string }) {
  return (
    <span role="status" className="sr-only">
      {label}
    </span>
  )
}

/** Calm loading placeholder block (replaces blank `return null` states). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cx(
        'animate-pulse rounded-xl bg-neutral-200/80 dark:bg-(--hub-panel-2)',
        className,
      )}
    />
  )
}
