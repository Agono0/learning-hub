'use client'

/**
 * Cursor-reactive primitives. Both are `high`-tier only: they need a fine pointer and a wide
 * viewport, so touch devices and small screens never see them (blueprint §4).
 *
 * Neither animates layout: the magnetic wrapper translates its child by at most
 * `magnetic.pullMax` pixels, and both reset instantly when the pointer leaves or the tier
 * drops. Reduced motion disables them outright rather than fading them.
 */

import { motion, useMotionValue, useSpring } from 'framer-motion'
import React, { useRef, type ReactElement, type ReactNode } from 'react'
import { richMotionAllowed, useMotionCapability } from './capability'
import { magnetic, spring } from './tokens'

export interface MagneticPressProps {
  children: ReactNode
  className?: string
}

/**
 * A primary CTA that leans toward the cursor by up to 6px (10px ceiling) and presses to
 * 0.98. Disabled entirely on touch, on `std`/`low`/`off` tiers, and under reduced motion.
 */
export function MagneticPress({ children, className }: MagneticPressProps): ReactElement {
  const capability = useMotionCapability()
  const enabled = richMotionAllowed(capability)
  const ref = useRef<HTMLSpanElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, spring.calm)
  const springY = useSpring(y, spring.calm)

  const onMove = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (!enabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    const limit = magnetic.pullMax
    x.set(Math.max(-limit, Math.min(limit, dx * 0.15)))
    y.set(Math.max(-limit, Math.min(limit, dy * 0.15)))
  }

  const reset = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.span
      ref={ref}
      className={className}
      style={enabled ? { x: springX, y: springY } : undefined}
      whileTap={enabled ? { scale: 0.98 } : undefined}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onBlur={reset}
      data-magnetic={enabled ? 'on' : 'off'}
    >
      {children}
    </motion.span>
  )
}
