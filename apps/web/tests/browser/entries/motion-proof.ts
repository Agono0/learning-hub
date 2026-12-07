/**
 * The probe behind the four entrance proofs (`motion-entrances/*.mjs`).
 *
 * Why a probe and not a screenshot: `scripts/browser-render.mjs` takes every screenshot after the
 * page stops moving, so a frame of an entrance cannot be caught from a step. The question "did the
 * entrance run" is therefore answered from a per-frame record taken inside the page, and the
 * screenshot is left to answer "is the settled layout intact".
 *
 * The entry renders a placeholder and waits for `window.__mount()`. A step calls it, the route
 * mounts inside the app's own `Providers`, and this module samples the registered surface once per
 * animation frame until `sampleMs` has passed:
 *
 * - `opacity`, `transform` and `filter` from the computed style, which is what a person sees moving;
 * - `offsetTop/offsetLeft/offsetWidth/offsetHeight` of the surface and its first child, plus the
 *   document's `scrollWidth/scrollHeight`. These are LAYOUT values: a transform does not change
 *   them, so they staying identical across every frame is the zero-CLS claim measured, not asserted;
 * - `layout-shift` entries from a PerformanceObserver installed before the mount, which is the
 *   browser's own answer to the same question.
 *
 * `window.__unmount()` puts the tree back to the placeholder so a step can mount again (a second
 * viewport, or the reduced-motion pass) without reloading.
 */
import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { markMotionReady } from '@/motion/capability'

export interface EntranceLayout {
  top: number
  left: number
  width: number
  height: number
  firstTop: number
  firstHeight: number
  scrollWidth: number
  scrollHeight: number
}

export interface EntranceFrame {
  /** Milliseconds since `__mount()` was called. */
  t: number
  /** Computed opacity of the surface; -1 when the surface is not in the document yet. */
  opacity: number
  transform: string
  filter: string
  /** Animations the browser reports as running at this frame, whole document. */
  running: number
  /** Animations attached to the surface element itself: the entrance, and nothing else. */
  surfaceAnimations: number
  layout: EntranceLayout | null
}

export interface ShiftEntry {
  value: number
  hadRecentInput: boolean
  t: number
}

export interface EntranceProof {
  surface: string
  frames: EntranceFrame[]
  shifts: ShiftEntry[]
  /** `performance.now()` at the moment `__mount()` ran; shift times are on the same clock. */
  mountedAt: number
  done: boolean
  /** Milliseconds the sampler ran for; the spec reads it to say how long the record covers. */
  sampleMs: number
}

declare global {
  interface Window {
    __motionProof?: EntranceProof
    __mount?: () => void
    __unmount?: () => void
  }
}

const shifts: ShiftEntry[] = []

if (typeof PerformanceObserver !== 'undefined') {
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value?: number
        hadRecentInput?: boolean
      })[]) {
        shifts.push({
          value: entry.value ?? 0,
          hadRecentInput: entry.hadRecentInput === true,
          t: Math.round(entry.startTime),
        })
      }
    }).observe({ type: 'layout-shift', buffered: true })
  } catch {
    // A browser without layout-shift entries leaves the array empty; the layout values above still
    // carry the claim, and the spec says which of the two it read.
  }
}

function readLayout(surface: string): EntranceLayout | null {
  const el = document.querySelector(`[data-motion="${surface}"]`) as HTMLElement | null
  if (!el) return null
  const first = el.firstElementChild as HTMLElement | null
  return {
    top: el.offsetTop,
    left: el.offsetLeft,
    width: el.offsetWidth,
    height: el.offsetHeight,
    firstTop: first?.offsetTop ?? -1,
    firstHeight: first?.offsetHeight ?? -1,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }
}

export function installEntranceProof(options: {
  surface: string
  page: React.ReactElement
  sampleMs?: number
}): void {
  const { surface, page, sampleMs = 1600 } = options
  // The harness page is a bare document with no `app/layout.tsx`, so the pre-paint step the real
  // page performs is done here: without it the surface would hide one paint late and the proof
  // would be measuring a document the app never serves.
  markMotionReady()

  const host = document.getElementById('root') as HTMLElement
  let root: Root | null = null

  const placeholder = () => {
    host.innerHTML = ''
    const div = document.createElement('div')
    div.setAttribute('data-probe', 'waiting')
    div.textContent = 'mounting is controlled by the spec'
    host.appendChild(div)
  }

  // A fresh root and container per mount. Reusing one root meant the second mount's commit could
  // land a hundred milliseconds after the sampler started, so the record began part-way through the
  // entrance and the hidden frames were simply not there (measured: lowest opacity 0.59 at 360).
  window.__unmount = () => {
    if (root) {
      root.unmount()
      root = null
    }
    placeholder()
  }

  window.__mount = () => {
    if (root) {
      root.unmount()
      root = null
    }
    host.innerHTML = ''
    const container = document.createElement('div')
    host.appendChild(container)
    root = createRoot(container)
    const start = performance.now()
    const proof: EntranceProof = {
      surface,
      frames: [],
      shifts: [],
      mountedAt: start,
      done: false,
      sampleMs,
    }
    window.__motionProof = proof
    root.render(page)
    const tick = () => {
      const el = document.querySelector(`[data-motion="${surface}"]`) as HTMLElement | null
      const style = el ? getComputedStyle(el) : null
      proof.frames.push({
        t: Math.round(performance.now() - start),
        opacity: style ? Number(style.opacity) : -1,
        transform: style?.transform ?? '',
        filter: style?.filter ?? '',
        running: document.getAnimations().filter((a) => a.playState === 'running').length,
        surfaceAnimations: el ? el.getAnimations().length : -1,
        layout: readLayout(surface),
      })
      if (performance.now() - start < sampleMs) {
        requestAnimationFrame(tick)
        return
      }
      proof.shifts = shifts.slice()
      proof.done = true
    }
    requestAnimationFrame(tick)
  }

  placeholder()
}
