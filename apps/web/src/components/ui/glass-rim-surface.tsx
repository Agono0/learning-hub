'use client'

/**
 * The app's panel optics: a sharp refractive rim band over a frosted body.
 *
 * Why two layers instead of one material at one strength. The body has to be frosted or the page's
 * text stays legible through the pane and collides with the pane's own words (measured: 3.58:1 at the
 * library's frost 0.4, 4.68:1 at frost 8). But a frosted backdrop is a wash, and displacing a wash is
 * invisible, so a single layer can either be legible or refractive and not both. Splitting the surface
 * gives the edge a sharp refracted band - no blur inside it - sitting around a soft, legible body:
 * the eye reads the edge as thickness and the body as frosted glass, and neither compromises.
 *
 * The two layers carry complementary masks generated from the same rounded-rect distance field, so
 * the band paints only the band and the body paints everything else. Both are `glass-surface`, so the
 * stylesheet raises the panel's content above them (`.glass-panel > :not(.glass-surface)`).
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { buildRimFilterSvg, buildRimMapDataUrl, buildRimMaskDataUrl } from './glass-rim-map'

export type GlassRimSurfaceProps = {
  radius: number
  tint?: number
  /** Depth of the sharp refractive band, in CSS px. Tied to the radius, not to the panel's size. */
  band?: number
  /** Peak displacement in CSS px, at the rim. */
  gain?: number
  /** Blur of the body, in CSS px. Never applied inside the band. */
  frost?: number
  /** Channel separation in the band, in CSS px. Small on purpose: the colour should be a hint. */
  aberration?: number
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
  aberration = 0,
  className,
}: GlassRimSurfaceProps) {
  const rawId = useId().replace(/:/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [mode, setMode] = useState<'pending' | 'simple' | 'opaque'>('pending')
  const [svg, setSvg] = useState('')
  const [masks, setMasks] = useState<{ ring: string; body: string }>({ ring: '', body: '' })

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
    setSvg(buildRimFilterSvg({ id: filterId, mapUrl, width: size.w, height: size.h, gain, frost: 0, aberration }))
    setMasks({
      ring: buildRimMaskDataUrl({ width: size.w, height: size.h, radius, band, inset: 6 }),
      body: buildRimMaskDataUrl({ width: size.w, height: size.h, radius, band, inset: 6, invert: true }),
    })
  }, [mode, size.w, size.h, radius, band, gain, aberration, filterId])

  const maskStyle = (url: string): React.CSSProperties =>
    url ? { maskImage: `url(${url})`, WebkitMaskImage: `url(${url})`, maskSize: '100% 100%', maskRepeat: 'no-repeat' } : {}

  const bodyBackdrop =
    mode === 'opaque' ? 'none' : mode === 'simple' ? 'blur(20px) saturate(1.4)' : `blur(${frost}px) saturate(1.85) brightness(1.02)`
  const rimBackdrop =
    mode === 'opaque' || mode === 'simple' ? 'none' : svg ? `url(#${filterId}) saturate(0.6) brightness(1.02)` : 'none'

  return (
    <div ref={ref} aria-hidden data-refract={mode === 'pending' && svg ? 'true' : 'false'} style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      {/* The band: displacement with no blur inside it, and the specular that makes the edge catch light. */}
      <div
        className={className ?? 'glass-surface'}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          backgroundColor: mode === 'opaque' ? 'rgb(255 255 255)' : `rgb(255 255 255 / ${tint})`,
          backdropFilter: rimBackdrop,
          WebkitBackdropFilter: rimBackdrop,
          boxShadow:
            mode === 'opaque'
              ? undefined
              : 'inset 0 0 0 1px rgb(255 255 255 / 0.18), inset 0 1px 0 rgb(255 255 255 / 0.40), inset 0 0 8px rgb(0 0 0 / 0.07)',
          ...maskStyle(masks.ring),
        }}
      />
      {/* The body: frosted, and masked out of the band so the two never paint over each other. */}
      <div
        className={className ?? 'glass-surface'}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          backgroundColor: mode === 'opaque' ? 'rgb(255 255 255)' : `rgb(255 255 255 / ${tint})`,
          backdropFilter: bodyBackdrop,
          WebkitBackdropFilter: bodyBackdrop,
          ...maskStyle(masks.body),
        }}
      />
      {/* The specular: a lit top edge, brightest where the top corners curve, and a soft dark inner
          edge at the bottom. This is what makes an edge read as thickness when refraction has a soft
          backdrop to work with. */}
      {mode !== 'opaque' ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            pointerEvents: 'none',
            // Even on all four sides: a pooled highlight at every corner and a uniform thin edge, with
            // the directional light only as an extra on the top, never as the thing that decides
            // whether a side reads at all.
            background:
              'radial-gradient(64px 64px at 0% 0%, rgb(255 255 255 / 0.34), transparent 72%),' +
              'radial-gradient(64px 64px at 100% 0%, rgb(255 255 255 / 0.34), transparent 72%),' +
              'radial-gradient(64px 64px at 0% 100%, rgb(255 255 255 / 0.30), transparent 72%),' +
              'radial-gradient(64px 64px at 100% 100%, rgb(255 255 255 / 0.30), transparent 72%),' +
              'linear-gradient(to bottom, rgb(255 255 255 / 0.14), transparent 18%),' +
              'linear-gradient(to top, rgb(255 255 255 / 0.10), transparent 16%)',
            ...maskStyle(masks.ring),
          }}
        />
      ) : null}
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
