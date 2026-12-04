'use client'

/**
 * A horizontal scroller that says it scrolls.
 *
 * `.scroll-x` already lets wide content scroll inside itself; the missing part was the sign. A table
 * wider than a phone card shows a column cut at the edge, which reads as broken, so the scroller
 * fades that edge while there is more content past it and clears once there is none. The mask sits on
 * the scroller rather than an overlay, so it works on every surface and in both directions.
 */
import { useRef, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from './cx'
import { useScrollEdges } from './scroll-edges'

export interface ScrollFadeProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function ScrollFade({ children, className, style, ...rest }: ScrollFadeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const mask = useScrollEdges(ref)
  return (
    <div
      ref={ref}
      style={mask ? { ...style, maskImage: mask, WebkitMaskImage: mask } : style}
      className={cx('scroll-x', className)}
      {...rest}
    >
      {children}
    </div>
  )
}
