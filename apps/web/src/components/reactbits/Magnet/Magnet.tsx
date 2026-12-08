'use client'

/**
 * React Bits `Magnet` (DavidHDev/react-bits), vendored for the section's Reset button.
 *
 * Kept: the component's contract — a radius (`padding`) around the child inside which the pointer
 * pulls it, a strength, and a spring back to rest. Rewritten on the repo's motion re-exports rather
 * than the source's direct framer import, because `check-motion-adoption` refuses a new file that
 * bypasses `@/motion`.
 *
 * The wrapper is `inline-flex`, so the button's own box and the header's layout do not move; only a
 * transform does. Under reduced motion the child is left exactly where it is: no listeners, no
 * spring, no lean.
 */

import React, { useRef, useState } from 'react'
import { motion, spring, useMotionCapability } from '@/motion'

export interface MagnetProps {
  children: React.ReactNode
  /** How far outside the child's box the pointer still pulls, in px. */
  padding?: number
  /** How much of the pointer's offset the child takes, 0-1. */
  strength?: number
  className?: string
}

export function Magnet({ children, padding = 40, strength = 0.28, className }: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const capability = useMotionCapability()
  const still = capability.tier === 'off'

  const onMove = (event: React.PointerEvent) => {
    const el = ref.current
    if (!el || still) return
    const rect = el.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)
    const within = Math.hypot(dx, dy) <= Math.max(rect.width, rect.height) / 2 + padding
    setOffset(within ? { x: dx * strength, y: dy * strength } : { x: 0, y: 0 })
  }

  return (
    <div
      ref={ref}
      className={['inline-flex', className].filter(Boolean).join(' ')}
      onPointerMove={onMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
    >
      <motion.div
        animate={{ x: still ? 0 : offset.x, y: still ? 0 : offset.y }}
        transition={spring.calm}
      >
        {children}
      </motion.div>
    </div>
  )
}
