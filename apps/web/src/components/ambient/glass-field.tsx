'use client'

/**
 * GlassField: the floor the glass sits on.
 *
 * A glass surface can only be glass if there is something behind it to bend. A flat fill gives it
 * nothing, so every pane reads as a grey card no matter how good the filter is. This layer is that
 * "something": one slow colour field in the app's own palette, plus a fine grain so the gradients
 * never band on a wide screen.
 *
 * Two-way, which is the point:
 *
 * 1. The field answers input. A soft pool of `--aura-2` follows the pointer, eased at ~4.5% per
 *    frame, so it reads as light moving across a surface rather than a cursor trail. The three
 *    washes behind it drift on their own on long, unequal cycles, so the field is never still.
 * 2. The glass answers the field. LiquidGlass samples whatever is behind it, so a pane over the
 *    cool wash and a pane over the warm one do not look the same, and moving or hovering a pane
 *    changes what it picks up. Nothing here animates the panes; they only refract what this layer
 *    is doing.
 *
 * Restraint and accessibility are part of the spec, not a nicety:
 *
 * - Colours come from `--aura-1/2/3` (palette accent + the two status hues), the same tokens the
 *   static `AmbientAura` uses, at the same or lower alpha, so the worst case a pane has to stay
 *   legible over is unchanged (apps/web/tests/glass-contrast.test.ts measures it).
 * - Decoration only: `aria-hidden`, `pointer-events: none`, no text, never a stacking context above
 *   content (z-index -1, the slot `AmbientAura` already uses).
 * - `prefers-reduced-motion: reduce` freezes the drift AND drops the pointer response (the listener
 *   is never attached), leaving one still wash. That is the same picture a reader gets who never
 *   moves the mouse.
 */
import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

export interface GlassFieldProps {
  className?: string
}

/** How far one frame moves the pool toward the pointer. Low is the point: it is light, not a trail. */
const EASE = 0.045
/** Below this distance the pool has arrived and the loop stops until the pointer moves again. */
const SETTLED = 0.0004

export function GlassField({ className }: GlassFieldProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Reduced motion: no drift (the stylesheet freezes it) and no pointer response at all.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let targetX = window.innerWidth * 0.5
    let targetY = window.innerHeight * 0.38
    let x = targetX
    let y = targetY
    let frame = 0
    let running = false

    const paint = () => {
      el.style.setProperty('--field-x', `${x.toFixed(1)}px`)
      el.style.setProperty('--field-y', `${y.toFixed(1)}px`)
    }

    const tick = () => {
      const dx = targetX - x
      const dy = targetY - y
      x += dx * EASE
      y += dy * EASE
      paint()
      if (
        Math.abs(dx) < SETTLED * window.innerWidth &&
        Math.abs(dy) < SETTLED * window.innerHeight
      ) {
        running = false
        return
      }
      frame = requestAnimationFrame(tick)
    }

    const onPointer = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      if (!running) {
        running = true
        frame = requestAnimationFrame(tick)
      }
    }

    paint()
    window.addEventListener('pointermove', onPointer, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointer)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden className={cn('glass-field', className)}>
      <span className="glass-field__wash glass-field__wash--1" />
      <span className="glass-field__wash glass-field__wash--2" />
      <span className="glass-field__wash glass-field__wash--3" />
      <span className="glass-field__pool" />
      <span className="glass-field__grain" />
    </div>
  )
}
