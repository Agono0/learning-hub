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
      const nx = sdRoundedBox(px + eps, py, halfW, halfH, r) - sdRoundedBox(px - eps, py, halfW, halfH, r)
      const ny = sdRoundedBox(px, py + eps, halfW, halfH, r) - sdRoundedBox(px, py - eps, halfW, halfH, r)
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
}: {
  id: string
  mapUrl: string
  width: number
  height: number
  gain: number
  frost: number
  aberration?: number
}) {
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
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${gain * 2}"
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
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${gain * 2}"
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
