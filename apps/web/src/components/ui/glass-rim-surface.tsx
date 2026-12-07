'use client'

/**
 * The app's panel optics: a backdrop-filter built from glass-rim-map.ts, mounted as a layer behind a
 * panel's content exactly where GlassLayer mounts the library's LiquidGlass.
 *
 * Why a second surface instead of a prop on theirs: LiquidGlass generates its map for a capsule, and
 * on a rounded card it leaves the straight edges straight (bench: render-preview/glass-refract-entry.tsx).
 * A panel needs the rounded-rect map. Capsules keep theirs, so the two share one vocabulary -
 * radius, band, gain, tint, frost - and each shape gets the map it needs.
 *
 * Same contract as LiquidGlass where it matters: the element carries `backdrop-filter`, so it must be
 * a sibling layer behind the content (`.glass-panel > :not(.glass-surface)` raises the content above
 * it), never a wrapper around it. `data-refract` says whether the map is attached, which is what the
 * frames and the checks read.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { buildRimFilterSvg, buildRimMapDataUrl } from './glass-rim-map'

export type GlassRimSurfaceProps = {
  radius: number
  tint?: number
  band?: number
  gain?: number
  frost?: number
  className?: string
}

function prefersReducedTransparency() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

function supportsUrlBackdropFilter() {
  if (typeof CSS === 'undefined' || !CSS.supports) return false
  return CSS.supports('backdrop-filter', 'url(#x)') || CSS.supports('-webkit-backdrop-filter', 'url(#x)')
}

export function GlassRimSurface({
  radius,
  tint = 0.14,
  band = 14,
  gain = 28,
  frost = 8,
  className,
}: GlassRimSurfaceProps) {
  const rawId = useId().replace(/:/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [mode, setMode] = useState<'pending' | 'simple' | 'opaque'>('pending')
  const [svg, setSvg] = useState('')

  useEffect(() => {
    if (prefersReducedTransparency()) setMode('opaque')
    else if (!supportsUrlBackdropFilter()) setMode('simple')
    else setMode('pending')
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || mode !== 'pending') return
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return
      const box = entry.borderBoxSize?.[0]
      const width = box?.inlineSize ?? entry.contentRect.width
      const height = box?.blockSize ?? entry.contentRect.height
      setSize({ w: Math.max(1, Math.round(width)), h: Math.max(1, Math.round(height)) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [mode])

  const filterId = useMemo(() => `rim-${rawId}-${size.w}x${size.h}`, [rawId, size.w, size.h])

  useEffect(() => {
    if (mode !== 'pending' || size.w <= 1 || size.h <= 1) return
    const mapUrl = buildRimMapDataUrl({ width: size.w, height: size.h, radius, band, gain })
    if (!mapUrl) return
    setSvg(buildRimFilterSvg({ id: filterId, mapUrl, width: size.w, height: size.h, gain, frost }))
  }, [mode, size.w, size.h, radius, band, gain, frost, filterId])

  const backdrop =
    mode === 'opaque'
      ? 'none'
      : mode === 'simple'
        ? 'blur(20px) saturate(1.4)'
        : svg
          ? `url(#${filterId}) saturate(1.85) brightness(1.02)`
          : 'blur(10px) saturate(1.6) brightness(1.04)'

  return (
    <div
      ref={ref}
      aria-hidden
      data-refract={mode === 'pending' && svg ? 'true' : 'false'}
      className={className ?? 'glass-surface'}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        borderRadius: radius,
        backgroundColor:
          mode === 'opaque' ? 'rgb(255 255 255)' : `rgb(255 255 255 / ${tint})`,
        backdropFilter: backdrop,
        WebkitBackdropFilter: backdrop,
      }}
    >
      {svg ? (
        <span
          aria-hidden
          style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : null}
    </div>
  )
}
