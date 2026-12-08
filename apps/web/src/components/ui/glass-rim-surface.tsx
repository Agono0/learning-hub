'use client'

/**
 * The app's panel optics: ui-layouts' lens, ported to a live DOM backdrop.
 *
 * The reference (github.com/ui-layouts/uilayouts, `components/ui/liquid-glass.tsx`) renders its
 * backdrop through a lens: a rounded-rect signed-distance field feeds Snell's law, the whole pane
 * samples the backdrop pulled slightly toward its centre, and a Fresnel reflection traces the curve.
 * When it is given a photograph it does that in WebGL; with no image it falls back to
 * `backdrop-filter: url(#filter)` over the live page, which is our case.
 *
 * Attribution: the field math in glass-lens-field.ts (rounded-rect SDF, Snell refraction at IOR 1.48,
 * the 4% interior magnification and the Fresnel rim profile) is ui-layouts' work, MIT licensed, from
 * github.com/ui-layouts/uilayouts - apps/ui-layout/components/ui/liquid-glass.tsx. This file is our
 * adapter that runs that field over a live DOM backdrop; the optics are theirs.
 *
 * Two layers, as the reference has two: the lens (frost + displacement + a 3.5% white tint) and the
 * reflection (the Fresnel image plus a 1px inset ring and a 3px inner glow). The single lens layer
 * replaces the band/body pair this file used to paint, and that pair is why the old material showed a
 * seam: a mask edge inside a displacement is a discontinuity, and the reference has no mask at all.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { buildLensField, buildLensFilterSvg, type LensField } from './glass-lens-field'

export type GlassRimSurfaceProps = {
  radius: number
  /** White tint over the lens, 0-1. The reference's own value is 0.035. */
  tint?: number
  /** Thickness of the rounded bevel, as a fraction of the shorter side. Reference default 0.16. */
  bevel?: number
  /** Strength of the optical displacement. Reference default 1.15. */
  refraction?: number
  /** Frost radius in CSS px, applied inside the filter. Reference `blurIntensity="sm"` is 1. */
  frost?: number
  className?: string
}

function prefersReducedTransparency() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

function supportsUrlBackdropFilter() {
  if (typeof CSS === 'undefined' || !CSS.supports) return false
  return (
    CSS.supports('backdrop-filter', 'url(#x)') || CSS.supports('-webkit-backdrop-filter', 'url(#x)')
  )
}

export function GlassRimSurface({
  radius,
  tint = 0.035,
  bevel = 0.16,
  refraction = 1.15,
  frost = 1,
  className,
}: GlassRimSurfaceProps) {
  // Harness overrides, so one build can be photographed at several optical settings without a rebuild
  // per setting: `?rim=flat` removes the displacement, `?rim=wide` widens the bevel. With no parameter
  // - which is every real render - nothing changes.
  const rimParam =
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('rim')
  if (rimParam === 'flat') refraction = 0
  else if (rimParam === 'wide') bevel = bevel * 1.6
  else if (rimParam === 'solid') tint = 0.12
  if (rimParam === 'blur10') frost = 10
  if (rimParam === 'blur12') frost = 12
  // `?tint=0.14` photographs the same build at a different tint, which is the lever that decides
  // whether the pane's own text stays legible over the page. Harness only; no parameter, no change.
  const tintParam =
    typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('tint')
  if (tintParam !== null && Number.isFinite(Number(tintParam))) tint = Number(tintParam)
  const hideLens = rimParam === 'nobody'
  const hideLight = rimParam === 'nolight'

  const rawId = useId().replace(/:/g, '')
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [mode, setMode] = useState<'pending' | 'simple' | 'opaque'>(() => {
    if (typeof window === 'undefined') return 'pending'
    return rimParam === 'opaque' ? 'opaque' : 'pending'
  })
  const [field, setField] = useState<LensField | null>(null)

  useEffect(() => {
    if (rimParam === 'opaque') return setMode('opaque')
    if (prefersReducedTransparency()) setMode('opaque')
    else if (!supportsUrlBackdropFilter()) setMode('simple')
    else setMode('pending')
  }, [rimParam])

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

  const filterId = useMemo(() => `lens-${rawId}-${size.w}x${size.h}`, [rawId, size.w, size.h])

  useEffect(() => {
    if (mode !== 'pending' || size.w <= 1 || size.h <= 1) return
    setField(buildLensField({ width: size.w, height: size.h, radius, bevel, refraction }))
  }, [mode, size.w, size.h, radius, bevel, refraction])

  const svg = useMemo(() => {
    if (!field || size.w <= 1 || size.h <= 1) return ''
    // The bend moves the backdrop by up to ~0.94 * bevel * refraction at the cut edge, so the filter
    // region has to reach that far past the element or the displacement is clipped at the boundary.
    const pad = Math.ceil(field.bevelWidth * refraction * 1.2 + frost * 3 + 8)
    return buildLensFilterSvg({
      id: filterId,
      mapUrl: field.mapUrl,
      scale: field.scale,
      frost,
      width: size.w,
      height: size.h,
      pad,
    })
  }, [field, filterId, frost, refraction, size.w, size.h])

  const lensBackdrop =
    mode === 'opaque'
      ? 'none'
      : mode === 'simple'
        ? 'blur(20px) saturate(1.4)'
        : svg
          ? `url(#${filterId}) saturate(1.15)`
          : 'none'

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
        // The reference's drop shadow at `glowIntensity="sm"`: 0.45 * 8 / 23 px, 0.45 * 0.26 alpha.
        boxShadow: '0 3.6px 10.35px rgba(13,22,25,0.117)',
      }}
    >
      {svg ? (
        <span
          aria-hidden
          style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : null}
      {/* The lens: one layer over the whole pane. Frost and displacement are in the filter; the tint is
          the reference's 3.5% white, which is what keeps the pane clear rather than milky. */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: radius,
          backgroundColor: mode === 'opaque' ? 'rgb(255 255 255)' : `rgb(255 255 255 / ${tint})`,
          backdropFilter: lensBackdrop,
          WebkitBackdropFilter: lensBackdrop,
          opacity: hideLens ? 0 : 1,
        }}
      />
      {/* The face and edge: the Fresnel reflection image, plus the reference's inset ring and glow. */}
      {mode !== 'opaque' && !hideLight ? (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            pointerEvents: 'none',
            backgroundImage: field ? `url("${field.reflectionUrl}")` : undefined,
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
            boxShadow:
              'inset 0 0 0 1px rgba(255,255,255,0.575), inset 0 0 3px rgba(255,255,255,0.234)',
          }}
        />
      ) : null}
    </div>
  )
}
