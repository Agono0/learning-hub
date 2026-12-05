import React, { type HTMLAttributes, type ReactNode } from 'react'
import { cx } from './cx'

export interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Optional heading rendered at the top of the panel. */
  title?: ReactNode
  /** A line under the title, for a panel that has to say what it is before its controls. */
  description?: ReactNode
  /** A mark before the title, for a panel that names a feature. */
  icon?: ReactNode
  /** Right-aligned controls next to the title (buttons, badges). */
  actions?: ReactNode
  /** Render as a <section> (default) or a plain <div>. */
  as?: 'section' | 'div'
}

/** A card surface (the global `.panel` style) with an optional title row. */
export function Panel({
  title,
  description,
  icon,
  actions,
  as = 'section',
  className,
  children,
  ...rest
}: PanelProps) {
  const Tag = as
  return (
    <Tag className={cx('panel space-y-3', className)} {...rest}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title && (
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              {icon}
              {title}
            </h2>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {description && <p className="text-sm text-secondary">{description}</p>}
      {children}
    </Tag>
  )
}
