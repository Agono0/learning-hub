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
import { buildRimFilterSvg, buildRimLightDataUrl, buildRimMapDataUrl, buildRimMaskDataUrl } from './glass-rim-map'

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
  /** Blur applied after the band's displacement, in px, to soften backdrop edges folded by the bend. */
  bandBlur?: number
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
  bandBlur = 10,
  aberration = 0,
  className,
}: GlassRimSurfaceProps) {
  // Harness override, so one build can be photographed at several optical settings without a rebuild
  // per setting: `?rim=flat` removes the band's displacement entirely, `?rim=wide` widens the band to
  // 18 and drops the gain to 8. With no parameter - which is every real render - nothing changes.
  const rimParam =
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('rim')
  if (rimParam === 'flat') {
    band = 14
    gain = 0
  } else if (rimParam === 'wide') {
    band = 18
    gain = 8
  }
  // `?rim=solid` keeps the optics but makes the band itself carry more of its own light, so the page
  // behind it cannot show through the band as a smudge.
  if (rimParam === 'blur10') bandBlur = 10
  if (rimParam === 'blur12') bandBlur = 12
  const hideBody = rimParam === 'nobody'
  const hideLight = rimParam === 'nolight'
  const ringTint = rimParam === 'solid' ? 0.42 : rimParam === 'opaque' ? 1 : tint
  const rawId = useId().replace(/:/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [mode, setMode] = useState<'pending' | 'simple' | 'opaque'>('pending')
  const [svg, setSvg] = useState('')
  const [masks, setMasks] = useState<{ ring: string; body: string; edge: string }>({ ring: '', body: '', edge: '' })
  const [rimLight, setRimLight] = useState('')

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
    setSvg(buildRimFilterSvg({ id: filterId, mapUrl, width: size.w, height: size.h, gain, frost: 0, aberration, preBlur: bandBlur }))
    setRimLight(buildRimLightDataUrl({ width: size.w, height: size.h, radius, band }))
    setMasks({
      ring: buildRimMaskDataUrl({ width: size.w, height: size.h, radius, band, inset: 0 }),
      edge: buildRimMaskDataUrl({ width: size.w, height: size.h, radius, band: 16, inset: 0 }),
      body: buildRimMaskDataUrl({ width: size.w, height: size.h, radius, band, inset: 0, invert: true }),
    })
  }, [mode, size.w, size.h, radius, band, gain, aberration, filterId])

  const maskStyle = (url: string): React.CSSProperties =>
    url ? { maskImage: `url(${url})`, WebkitMaskImage: `url(${url})`, maskSize: '100% 100%', maskRepeat: 'no-repeat' } : {}

  const bodyBackdrop =
    mode === 'opaque' ? 'none' : mode === 'simple' ? 'blur(20px) saturate(1.4)' : `blur(${frost}px) saturate(1.85) brightness(1.02)`
  // The band bends the backdrop, and the backdrop is a page: its cards have edges of their own, and a
  // 28px bend stretches an edge that crosses the band into a long arc that reads as a line drawn inside
  // the rim. Measured: over the real page that arc is there, over a flat gradient it is not, so it is
  // displaced page content and no amount of padding inside the panel touches it. A small blur after the
  // displacement softens those edges into the band. It is applied after, not instead, so the bend keeps
  // its full strength; the mask's feather takes the blur to zero at the band's inner edge, so it cannot
  // bleed into the body.
  const rimBackdrop =
    mode === 'opaque' || mode === 'simple'
      ? 'none'
      : svg
        ? `url(#${filterId}) saturate(0.6) brightness(1.02)`
        : 'none'

  return (
    <div ref={ref} aria-hidden data-refract={mode === 'pending' && svg ? 'true' : 'false'} style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
      {/* The band: displacement with no blur inside it, and the specular that makes the edge catch light. */}
      <div
        className={className ?? 'glass-surface'}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          backgroundColor: mode === 'opaque' ? 'rgb(255 255 255)' : `rgb(255 255 255 / ${ringTint})`,
          backdropFilter: rimBackdrop,
          WebkitBackdropFilter: rimBackdrop,
          boxShadow:
            mode === 'opaque'
              ? undefined
              : 'inset 0 0 0 1px rgb(255 255 255 / 0.55), inset 0 1px 0 rgb(255 255 255 / 0.30), inset 0 0 8px rgb(0 0 0 / 0.07)',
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
          opacity: hideBody ? 0 : 1,
          ...maskStyle(masks.body),
        }}
      />
      {/* The rim, matched to the reference profile rather than tuned by eye: a near-white hairline at
          the cut edge, a grade inward over ~12 CSS px, and a soft dark band inside that. Masked to a
          band that starts at the boundary and feathers out, so it is one profile applied round the
          whole perimeter - identical at the corners and along every straight edge. */}
      {mode !== 'opaque' && !hideLight ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            pointerEvents: 'none',
            // The rim is white light, so on a dark pane the same alpha is a much bigger perceptual step:
            // measured 0.51 luminance against a 0.04 body, where light measures 0.64 against 0.26. The
            // theme scales it down through this variable rather than a second map.
            opacity: 'var(--glass-rim-strength, 1)',
            backgroundImage: rimLight ? `url(${rimLight})` : undefined,
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
            boxShadow: 'inset 0 0 26px -8px rgb(0 0 0 / 0.16)',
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
