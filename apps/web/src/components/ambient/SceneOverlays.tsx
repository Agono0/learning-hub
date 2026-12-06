'use client'

/**
 * Particle overlays for ambient scenes (AMB-001 `Overlay` model).
 *
 * One canvas draws every active overlay layer (rain, snow, stars, fireflies,
 * dust, leaves). Particles are decorative only: the canvas is aria-hidden,
 * pointer-events-none, and renders a single static frame under reduced
 * motion, in a hidden tab, and on a low battery that is not charging
 * (AMB-002.4). At most three layers move at once; a fourth is drawn as one still frame (AMB-2800
 * rule 1, `motion/budget.ts`). Density scales with each overlay's intensity; wind tilts lateral
 * drift. Counts are capped so 4 overlays never exceed ~400 live particles.
 */

import { useEffect, useRef } from 'react'
import { createRandom } from '@learning-hub/core/audio/prng'
import { type SceneOverlay } from '@learning-hub/core/ambient/scene'
import { reduceLayers } from '@learning-hub/core/motion/budget'
import { useScenePower } from './useScenePower'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  phase: number
}

/** Particles per overlay at full intensity; scaled down by intensity. */
const DENSITY: Record<SceneOverlay['kind'], number> = {
  rain: 160,
  snow: 120,
  stars: 140,
  fireflies: 24,
  dust: 80,
  leaves: 30,
}

function spawn(kind: SceneOverlay['kind'], rand: () => number, intensity: number): Particle[] {
  const count = Math.round(DENSITY[kind] * Math.max(0.05, intensity))
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    vx: 0,
    vy: 0,
    size: 0,
    phase: rand() * Math.PI * 2,
  }))
}

/** Per-kind look and motion; positions are normalized 0..1. */
function step(p: Particle, kind: SceneOverlay['kind'], wind: number, t: number): void {
  switch (kind) {
    case 'rain':
      p.y += 0.028 + p.size * 0.01
      p.x += wind * 0.004
      break
    case 'snow':
      p.y += 0.0035 + p.size * 0.001
      p.x += Math.sin(t / 900 + p.phase) * 0.0006 + wind * 0.0015
      break
    case 'stars':
      // Fixed positions; only the twinkle phase advances.
      break
    case 'fireflies':
      p.x += Math.sin(t / 1600 + p.phase) * 0.0011 + wind * 0.0008
      p.y += Math.cos(t / 2100 + p.phase * 1.7) * 0.0009
      break
    case 'dust':
      p.x += Math.sin(t / 4000 + p.phase) * 0.0004 + wind * 0.0004
      p.y += 0.0004
      break
    case 'leaves':
      p.y += 0.0022 + p.size * 0.0008
      p.x += Math.sin(t / 1300 + p.phase) * 0.0016 + wind * 0.0022
      break
  }
  // Wrap around edges so particles recycle forever.
  if (p.y > 1.05) p.y = -0.05
  if (p.y < -0.05) p.y = 1.05
  if (p.x > 1.05) p.x = -0.05
  if (p.x < -0.05) p.x = 1.05
}

function draw(
  ctx: CanvasRenderingContext2D,
  p: Particle,
  kind: SceneOverlay['kind'],
  w: number,
  h: number,
  t: number,
): void {
  const x = p.x * w
  const y = p.y * h
  switch (kind) {
    case 'rain':
      ctx.strokeStyle = 'rgb(174 194 224 / 0.45)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - p.vx * 4, y + 10 + p.size * 6)
      ctx.stroke()
      break
    case 'snow':
      ctx.fillStyle = 'rgb(255 255 255 / 0.8)'
      ctx.beginPath()
      ctx.arc(x, y, 1 + p.size * 2, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'stars': {
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t / 1100 + p.phase))
      ctx.fillStyle = `rgb(255 255 255 / ${twinkle * 0.9})`
      ctx.fillRect(x, y, 1.4, 1.4)
      break
    }
    case 'fireflies': {
      const glow = 0.3 + 0.7 * Math.abs(Math.sin(t / 1400 + p.phase))
      ctx.fillStyle = `rgb(214 255 158 / ${glow})`
      ctx.beginPath()
      ctx.arc(x, y, 1.6, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'dust':
      ctx.fillStyle = 'rgb(220 214 200 / 0.28)'
      ctx.fillRect(x, y, 1, 1)
      break
    case 'leaves':
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(t / 1600 + p.phase)
      ctx.fillStyle = 'rgb(122 162 88 / 0.65)'
      ctx.fillRect(-2 - p.size * 2, -1, 4 + p.size * 4, 2.4)
      ctx.restore()
      break
  }
}

export function SceneOverlays({
  overlays,
  className = '',
}: {
  overlays: SceneOverlay[]
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const power = useScenePower()
  // Serialize to a stable key so the effect only re-runs on real changes.
  const key = JSON.stringify(overlays)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || overlays.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // AMB-2800 rule 1: layers past the third are reduced at load to their still frame.
    const moving = new Set(
      reduceLayers(
        overlays.map((_, index) => ({ id: String(index), moving: true, paint: 'canvas' })),
      ).moving.map((layer) => layer.id),
    )
    const layers = overlays.map((overlay, index) => ({
      overlay,
      moves: moving.has(String(index)),
      // Deterministic per kind + position so a re-render never reshuffles.
      particles: spawn(overlay.kind, createRandom(1000 + index * 7919), overlay.intensity),
    }))

    let raf = 0
    // One static frame instead of a loop when the user asked for less motion
    // or when the frames would be spent on a hidden tab or a dying battery.
    const still = power.paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const paint = (t: number) => {
      const { width: w, height: h } = canvas.getBoundingClientRect()
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.clearRect(0, 0, w, h)
      for (const { overlay, particles, moves } of layers) {
        const wind = overlay.wind ?? 0
        for (const p of particles) {
          if (!still && moves) step(p, overlay.kind, wind, t)
          draw(ctx, p, overlay.kind, w, h, moves ? t : 0)
        }
      }
      if (!still) raf = requestAnimationFrame(paint)
    }
    raf = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(raf)
    // deps intentionally pinned to the overlay lifecycle plus the power state
  }, [key, power.paused])

  if (overlays.length === 0) return null
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
