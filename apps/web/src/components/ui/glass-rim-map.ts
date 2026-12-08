/**
 * A displacement map for a rounded rectangle.
 *
 * Why this exists next to liquid-glass.tsx rather than inside it: the library's map is generated for
 * a capsule (their demo pairs `bevelDepth 37` with `radius = height/2`), and on a 16px-radius card it
 * leaves the straight edges straight - measured on render-preview/glass-refract-entry.tsx, bevel 6,
 * 10, 14, 20 and 28 all leave the pane body dead straight and only fringe the two ends. A card needs
 * a map built from its own rounded-rect signed distance field: displacement along the edge normal,
 * strongest in a rim band and zero in the middle, so light bends along every edge.
 *
 * The map is generated per element size at render, because it is per-shape and per-size: a map baked
 * for one size refracts wrongly the first time the element resizes.
 *
 * Channels, matching what feDisplacementMap expects and what liquid-glass.tsx already produces:
 *   R = horizontal displacement around neutral 128
 *   G = vertical displacement around neutral 128
 *   B = rim specular (0 here for now; displacement is the thing being proved)
 *   A = shape mask, 0 outside the rounded rect
 */

export type RimMapOptions = {
  width: number
  height: number
  radius: number
  /** Depth of the band that bends, in CSS px. */
  band?: number
  /** Peak displacement in CSS px, at the rim. */
  gain?: number
  dpr?: number
}

/**
 * How much of the bend a point gets, by its distance from the nearest corner.
 *
 * Smootherstep, not a linear or squared ease: `6t^5 - 15t^4 + 10t^3` has zero first AND second
 * derivative at both ends, so the gain leaves full with no step and arrives at zero with no step. A
 * squared falloff arrives with a non-zero slope, and a gain that reaches zero with a slope folds at
 * the point it reaches zero - which shows up as a soft wedge wherever a content edge crosses the
 * zone's boundary. `corner-gain.test.ts` asserts that, so the property survives someone tuning the
 * numbers later.
 */
export function smootherstep(t: number) {
  const x = Math.max(0, Math.min(1, t))
  return x * x * x * (x * (x * 6 - 15) + 10)
}

export function cornerGain(distanceFromCorner: number, zone: number) {
  return smootherstep(1 - distanceFromCorner / zone)
}

/** Signed distance to a rounded box centred on the origin. Negative inside. */
function sdRoundedBox(px: number, py: number, halfW: number, halfH: number, r: number) {
  const qx = Math.abs(px) - halfW + r
  const qy = Math.abs(py) - halfH + r
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  const inside = Math.min(Math.max(qx, qy), 0)
  return inside + outside - r
}

/**
 * Builds the map and returns it as a PNG data URL. Call it in the browser: it needs a canvas, and the
 * same code path is what the app runs at mount and on resize.
 */
export function buildRimMapDataUrl({
  width,
  height,
  radius,
  band = 14,
  gain = 10,
  dpr = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2),
}: RimMapOptions): string {
  const W = Math.max(1, Math.round(width * dpr))
  const H = Math.max(1, Math.round(height * dpr))
  const halfW = W / 2
  const halfH = H / 2
  const r = Math.min(radius * dpr, halfW, halfH)
  const bandPx = Math.max(1, band * dpr)
  const gainPx = Math.max(0.5, gain * dpr)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(W, H)
  const data = img.data

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x - halfW + 0.5
      const py = y - halfH + 0.5
      const i = (y * W + x) << 2
      const sd = sdRoundedBox(px, py, halfW, halfH, r)

      if (sd > 0) {
        data[i] = data[i + 1] = data[i + 2] = 128
        data[i + 3] = 0
        continue
      }

      const depth = -sd
      if (depth >= bandPx) {
        data[i] = data[i + 1] = data[i + 2] = 128
        data[i + 3] = 255
        continue
      }

      // The normal is the gradient of the signed distance field; one central difference per axis is
      // exact for a rounded box away from the arcs, and close enough on them.
      const eps = 1
      const nx =
        sdRoundedBox(px + eps, py, halfW, halfH, r) - sdRoundedBox(px - eps, py, halfW, halfH, r)
      const ny =
        sdRoundedBox(px, py + eps, halfW, halfH, r) - sdRoundedBox(px, py - eps, halfW, halfH, r)
      const len = Math.hypot(nx, ny) || 1
      // Falloff: full strength at the rim, zero at the inner edge of the band. Squared so the bend
      // concentrates where a lens would bend hardest.
      // Feather the displacement itself to zero at the band's inner edge, with zero derivative there:
      // a band with a defined width has two boundaries, and the inner one sits in the middle of the
      // pane with nothing to hide it, so it reads as a drawn second border unless the gain arrives at
      // zero smoothly rather than ending.
      const t = 1 - depth / bandPx
      // Gain varies around the perimeter: full near the corners, about a quarter through the middle
      // of each straight edge. A uniform band bends every horizontal edge it crosses by the same
      // amount, which is what turns those crossings into chevrons; a band that is nearly flat along
      // the middle of an edge bends them into a soft pull instead, and keeps the corner's pooling.
      const corners = [
        [-(halfW - r), -(halfH - r)],
        [halfW - r, -(halfH - r)],
        [-(halfW - r), halfH - r],
        [halfW - r, halfH - r],
      ]
      let dc = Infinity
      for (const [cx, cy] of corners) {
        const dd = Math.hypot(px - cx, py - cy)
        if (dd < dc) dc = dd
      }
      // A flat edge does not refract: refraction comes from curvature, and a rounded rectangle has
      // curvature only at its corners. The bend therefore lives in the corner zones and goes to zero
      // by the end of them; along a straight edge the rim highlight carries the material instead.
      const perimeterGain = cornerGain(dc, r + 120 * dpr)
      const s = gainPx * smootherstep(t) * perimeterGain
      // Pull the backdrop inward, which is what a magnifying rim does.
      const dx = (-nx / len) * s
      const dy = (-ny / len) * s

      data[i] = 128 + (dx / gainPx) * 127
      data[i + 1] = 128 + (dy / gainPx) * 127
      data[i + 2] = 0
      data[i + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

/**
 * The filter that consumes the map, with chromatic dispersion at the cost of one displacement pass.
 *
 * Displacement bends the backdrop; dispersion splits it, and the split is what makes a rim read as
 * glass rather than as a soft edge. Three displacement passes would do it the way the library's own
 * filter does, but a displacement pass resamples the whole backdrop and three of them cost three
 * times as much; on a narrow band the eye cannot tell a per-channel offset from a per-channel
 * displacement, so this displaces once and offsets the red and blue channels along the edge normal.
 *
 * `preserveAspectRatio="none"` is load-bearing: the map is generated at device pixel ratio and drawn
 * into a CSS-pixel box, and without it the band edge is resampled into the notches that read as a
 * dashed line.
 */
export function buildRimFilterSvg({
  id,
  mapUrl,
  width,
  height,
  gain,
  frost,
  aberration = 4,
  preBlur = 0,
}: {
  id: string
  mapUrl: string
  width: number
  height: number
  gain: number
  frost: number
  aberration?: number
  /** Blur applied to the backdrop *before* it is displaced, in px. */
  preBlur?: number
}) {
  // A CSS `blur()` after `url(#...)` in a backdrop-filter is silently dropped by Chromium when it
  // follows an SVG reference, so the blur has to live inside the filter. Blurring before the
  // displacement is the useful order anyway: the band bends content that has no hard edge left in it,
  // which is what stops a bordered card behind the pane showing up as a stain in the rim.
  const soft =
    preBlur > 0
      ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${preBlur}" result="soft" />`
      : ''
  const source = preBlur > 0 ? 'soft' : 'SourceGraphic'
  const pad = Math.ceil(gain * 2 + aberration * 2 + 8)
  const ab = Math.max(0, aberration)
  if (ab === 0) {
    // No dispersion: one displacement pass and the blur, nothing else. The colour split survives the
    // band's geometry as periodic notches along a straight edge rather than as a continuous falloff,
    // so it is dropped and the specular carries the edge (see docs/glass-material.md).
    return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="${-pad}" y="${-pad}" width="${width + pad * 2}" height="${height + pad * 2}"
          color-interpolation-filters="sRGB">
    <feImage href="${mapUrl}" x="0" y="0" width="${width}" height="${height}"
             preserveAspectRatio="none" result="map" />
    ${soft}
    <feDisplacementMap in="${source}" in2="map" scale="${gain * 2}"
      xChannelSelector="R" yChannelSelector="G" result="bent" />
    <feGaussianBlur in="bent" stdDeviation="${frost}" />
  </filter>
</svg>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="${-pad}" y="${-pad}" width="${width + pad * 2}" height="${height + pad * 2}"
          color-interpolation-filters="sRGB">
    <feImage href="${mapUrl}" x="0" y="0" width="${width}" height="${height}"
             preserveAspectRatio="none" result="map" />
    ${soft}
    <feDisplacementMap in="${source}" in2="map" scale="${gain * 2}"
      xChannelSelector="R" yChannelSelector="G" result="bent" />
    <feColorMatrix in="bent" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cR" />
    <feOffset in="cR" dx="${ab}" dy="0" result="oR" />
    <feColorMatrix in="bent" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="cG" />
    <feColorMatrix in="bent" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cB" />
    <feOffset in="cB" dx="${-ab}" dy="0" result="oB" />
    <feBlend in="oR" in2="cG" mode="screen" result="rg" />
    <feBlend in="rg" in2="oB" mode="screen" result="rgb" />
    <feGaussianBlur in="rgb" stdDeviation="${frost}" />
  </filter>
</svg>`
}

/**
 * The same rounded rect as an alpha mask: opaque inside the rim band, transparent elsewhere (or the
 * inverse). The band and the body are separate layers, so each paints only its own share of the
 * surface - the band sharp, the body frosted, neither covering the other.
 */
export function buildRimMaskDataUrl({
  width,
  height,
  radius,
  band = 14,
  inset = 6,
  invert = false,
  dpr = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2),
}: RimMapOptions & { invert?: boolean; inset?: number }): string {
  const W = Math.max(1, Math.round(width * dpr))
  const H = Math.max(1, Math.round(height * dpr))
  const halfW = W / 2
  const halfH = H / 2
  const r = Math.min(radius * dpr, halfW, halfH)
  const bandPx = Math.max(1, band * dpr)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(W, H)
  const data = img.data
  const feather = Math.max(1, 7 * dpr)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) << 2
      const sd = sdRoundedBox(x - halfW + 0.5, y - halfH + 0.5, halfW, halfH, r)
      let alpha = 0
      if (sd <= 0) {
        // The band sits INSIDE the boundary: it starts `inset` px in from the cut edge and is bounded
        // on both sides, so it is never clipped by the panel's own rounded clip. An effect that lives
        // on the boundary gets cut into bites along the edge.
        const insetPx = inset * dpr
        const depth = -sd
        const outer = Math.max(0, Math.min(1, (depth - insetPx) / feather))
        const inner = Math.max(0, Math.min(1, (insetPx + bandPx - depth) / feather))
        const ramp = Math.min(outer, inner)
        alpha = invert ? (1 - ramp) * 255 : ramp * 255
      }
      data[i] = data[i + 1] = data[i + 2] = 255
      data[i + 3] = alpha
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

/**
 * The rim light, computed rather than tuned.
 *
 * The reference profile is a near-white hairline at the silhouette grading inward over about 12 CSS px,
 * and every hand-built version of it either drew a border or vanished. ReactBits' FluidGlass
 * (https://reactbits.dev/components/fluid-glass, MIT, src/ts-default/Components/FluidGlass) gets it
 * right in a raymarched shader with three terms, and this is those terms applied to our rounded-rect
 * SDF instead of a 3D one:
 *
 *   cosi        incidence angle at the pixel, from a circular bevel cross-section over `band`
 *   fresnel     Schlick: f0 + (1 - f0) * (1 - cosi)^5, f0 from the IOR
 *   rimLight    (1 - cosi)^3 * (0.25 + 0.75 * |dot(n.xy, facing)|) * 0.55 * reflection
 *               * smoothstep(0, 0.08, cosi)
 *
 * The last factor is the one we were missing. It drives the rim to zero at the exact silhouette, so the
 * highlight peaks just inside the edge instead of sitting on it - which is the difference between a lit
 * edge and a drawn line, and it is the same reason the reference's peak is a couple of pixels in.
 *
 * `gain` is the single calibration constant: it scales the linear rimLight into the alpha the reference
 * profile implies, and it is the one number here that came from a measurement rather than the shader.
 */
export function buildRimLightDataUrl({
  width,
  height,
  radius,
  band = 14,
  ior = 1.5,
  reflection = 1,
  gain = 0.75,
  hairlineStrength = 0.88,
  dpr = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2),
}: RimLightOptions): string {
  const W = Math.max(1, Math.round(width * dpr))
  const H = Math.max(1, Math.round(height * dpr))
  const halfW = W / 2
  const halfH = H / 2
  const r = Math.min(radius * dpr, halfW, halfH)
  const bandPx = Math.max(1, band * dpr)
  const f0 = Math.pow((ior - 1) / (ior + 1), 2)
  const fl = Math.hypot(-0.42, 0.55)
  const fx = -0.42 / fl
  const fy = 0.55 / fl

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(W, H)
  const data = img.data

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x - halfW + 0.5
      const py = y - halfH + 0.5
      const i = (y * W + x) << 2
      const sd = sdRoundedBox(px, py, halfW, halfH, r)
      if (sd > 0) {
        data[i + 3] = 0
        continue
      }
      const depth = -sd
      const eps = 1
      const nx =
        sdRoundedBox(px + eps, py, halfW, halfH, r) - sdRoundedBox(px - eps, py, halfW, halfH, r)
      const ny =
        sdRoundedBox(px, py + eps, halfW, halfH, r) - sdRoundedBox(px, py - eps, halfW, halfH, r)
      const len = Math.hypot(nx, ny) || 1
      // Circular bevel: flat at the inner edge of the band, edge-on at the silhouette.
      const u = Math.max(0, 1 - depth / bandPx)
      const cosi = Math.sqrt(Math.max(0, 1 - u * u))
      const fresnel = f0 + (1 - f0) * Math.pow(1 - cosi, 5)
      // The shader weights the rim by (0.25 + 0.75 * |dot(n.xy, facing)|), which is right for a single
      // lit 3D object but makes the perimeter of a card uneven: the corner facing away from the light
      // drops to a quarter of the corner facing it, and the reference's hairline is uniform all round.
      // Keeping the directional term as a slight cue instead of the dominant one is the difference.
      const facingDot = Math.abs((nx / len) * fx + (ny / len) * fy)
      const facing = 1
      // The shader's (1 - cosi)^3 falls off in about 6 device px; the reference holds its brightness for
      // roughly 25 and then steps down. So the incidence window does the shape: a fast rise off the
      // silhouette (which is the smoothstep(0, 0.08, cosi) that keeps the light off the exact edge),
      // a plateau, then a smootherstep down to zero before the band's inner boundary.
      const t = depth / bandPx
      const plateau = 1 - smootherstep((t - 0.65) / 0.35)
      let rimLight = smoothstep(0, 0.1, cosi) * plateau * facing * 0.55 * reflection
      rimLight *= smoothstep(0, 0.08, cosi)
      // A touch of the fresnel term, so the light does not switch off on the faces that face away from
      // the light direction: the reference's hairline is continuous round the whole perimeter.
      rimLight = rimLight + fresnel * 0.06
      // The reference's brightest pixel is the boundary itself: a one-device-pixel hairline at 0.75
      // against a 0.13 page, above a plateau of 0.52. That is the shader's `edge` term - the edge
      // reflects the background rather than transmitting it - and it is what makes the pane read as a
      // solid with a cut edge instead of a soft rectangle. It lives in the same map because the ring
      // layer is inset from the cut edge, so a border on the ring can never land on the boundary.
      const hairline = (1 - smoothstep(0.02, 0.25, cosi)) * hairlineStrength
      const a = Math.max(0, Math.min(1, rimLight * gain + hairline))
      data[i] = data[i + 1] = data[i + 2] = 255
      data[i + 3] = Math.round(a * 255)
    }
  }

  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

export type RimLightOptions = {
  width: number
  height: number
  radius: number
  /** Depth of the bevel the incidence angle is computed over, in CSS px. */
  band?: number
  /** Index of refraction, as FluidGlass' uIor. */
  ior?: number
  reflection?: number
  gain?: number
  /** Alpha of the one-pixel boundary hairline, calibrated so the edge lands at the reference's peak. */
  hairlineStrength?: number
  dpr?: number
}
