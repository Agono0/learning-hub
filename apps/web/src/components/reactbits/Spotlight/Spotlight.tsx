'use client'

/**
 * React Bits `SpotlightCard` (DavidHDev/react-bits), vendored for the settings preview card.
 *
 * What was kept: the component's own pointer-following light — the radial falloff it builds from
 * `color-mix` stops, the eased follow (`1 - exp(-dt / (0.015 + smoothing * 0.22))`), the proximity
 * falloff and the "settle then stop the rAF loop" behaviour, so the light does not run a frame loop
 * on a page nobody is touching.
 *
 * What was dropped, and why: `SpotlightCard` is a card. It wraps its children in its own element,
 * paints its own surface, border and shadow, and pads itself. That would move the preview card's
 * box, and the preview's geometry is what makes it an honest preview of the reader's page. So only
 * the light is vendored, as a layer a card can put behind its own content.
 *
 * Contract with the card that hosts it:
 * - The host is `relative isolate overflow-hidden`, so this layer (`-z-10`) paints above the host's
 *   background and below every child: no text, no border and no measurement moves.
 * - The host clips it. The light cannot leave the card.
 * - `aria-hidden` and `pointer-events-none`: it is decoration, not a control.
 *
 * Reduced motion and e-ink: `useMotionCapability()` answers `off`, and then the light rests at one
 * fixed position and follows nothing — no listeners, no frame loop.
 */

import { useEffect, useRef } from 'react'
import { useMotionCapability } from '@/motion'
import { cn } from '@/lib/utils'

/** React Bits' falloff, unchanged: a soft core with a long smooth tail. */
function falloff(color: string, softness: number): string {
  const soft = Math.min(1, Math.max(0, softness))
  const core = (1 - soft) ** 1.5 * 0.85
  const stop = (alpha: number, at: number) =>
    `color-mix(in srgb, ${color} ${(alpha * 100).toFixed(2)}%, transparent) ${(at * 100).toFixed(2)}%`
  const list = [stop(1, 0)]
  for (let i = 0; i <= 14; i++) {
    const t = core + ((1 - core) * i) / 14
    const g = (t - core) / (1 - core)
    const smooth = 1 - g * g * (3 - 2 * g)
    const glow = Math.exp(-4.6 * g * g) * (1 - g ** 6)
    list.push(stop(smooth + (glow - smooth) * soft, t))
  }
  return list.join(', ')
}

export interface SpotlightProps {
  /** The light's colour. The accent by default, so it belongs to the palette in both modes. */
  color?: string
  /** Radius in px. */
  size?: number
  /** Peak opacity. Kept low on purpose: this sits under reading text and must not move its contrast. */
  intensity?: number
  /** Where the light rests when the pointer has not been inside, as a fraction of the card. */
  rest?: { x: number; y: number }
  className?: string
}

export function Spotlight({
  color = 'var(--ac-strong)',
  size = 240,
  intensity = 0.16,
  rest = { x: 0.5, y: 0.32 },
  className,
}: SpotlightProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  const capability = useMotionCapability()

  useEffect(() => {
    const layer = layerRef.current
    const host = layer?.parentElement
    if (!layer || !host) return undefined

    const still = capability.tier === 'off'
    const stops = falloff(color, 0.7)
    const paint = (x: number, y: number, presence: number) => {
      layer.style.background = `radial-gradient(circle ${size}px at ${x}px ${y}px, ${stops})`
      layer.style.opacity = String(Math.min(1, presence * intensity))
    }

    const rect = host.getBoundingClientRect()
    paint(rect.width * rest.x, rect.height * rest.y, still ? 1 : 0)
    if (still) return undefined

    const state = { x: rect.width * rest.x, y: rect.height * rest.y, presence: 0 }
    const pointer = { x: 0, y: 0, inside: false }
    let raf = 0
    let last = 0
    let alive = true

    const tick = (now: number) => {
      raf = 0
      if (!alive) return
      const box = host.getBoundingClientRect()
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const tx = pointer.inside ? pointer.x - box.left : state.x
      const ty = pointer.inside ? pointer.y - box.top : state.y
      const target = pointer.inside ? 1 : 0
      if (state.presence < 0.02 && target > 0) {
        state.x = tx
        state.y = ty
      }
      const follow = 1 - Math.exp(-dt / (0.015 + 0.3 * 0.22))
      state.x += (tx - state.x) * follow
      state.y += (ty - state.y) * follow
      state.presence += (target - state.presence) * (1 - Math.exp(-dt / (target > state.presence ? 0.1 : 0.32)))
      if (Math.abs(target - state.presence) < 0.002) state.presence = target
      paint(state.x, state.y, state.presence)
      const moving = Math.abs(tx - state.x) > 0.1 || Math.abs(ty - state.y) > 0.1
      if (moving || state.presence !== target) raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (raf || !alive) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const onMove = (event: PointerEvent) => {
      const box = host.getBoundingClientRect()
      const inside =
        event.clientX >= box.left &&
        event.clientX <= box.right &&
        event.clientY >= box.top &&
        event.clientY <= box.bottom
      pointer.x = event.clientX
      pointer.y = event.clientY
      pointer.inside = inside
      if (inside || state.presence > 0) wake()
    }
    const onLeave = () => {
      pointer.inside = false
      wake()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [capability.tier, color, intensity, size, rest.x, rest.y])

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-testid="reading-preview-spotlight"
      className={cn('pointer-events-none absolute inset-0 -z-10 opacity-0', className)}
    />
  )
}
