/**
 * The lens field for a rounded rectangle: ui-layouts' own math, ported.
 *
 * Source: apps/ui-layout/components/ui/liquid-glass.tsx in github.com/ui-layouts/uilayouts (MIT), the
 * `displacement()` function and the fragment shader that shares its field. The reference builds three
 * things from one rounded-rect signed-distance field:
 *
 *   1. a displacement map, where the bend is Snell's law through glass of IOR 1.48 applied along the
 *      edge normal, scaled by how far into the bevel the pixel sits;
 *   2. an interior magnification (the whole pane samples the backdrop pulled ~4% toward its centre),
 *      which is what makes the backdrop read as being *behind* a lens rather than merely blurred;
 *   3. a Fresnel reflection image, a light profile that follows the curve and fades with the angle,
 *      which is the "face and edge" layer.
 *
 * Why the map is generated here rather than in the component: it is per-shape and per-size. A map
 * baked for one size refracts wrongly the first time the element resizes.
 *
 * The one deviation: the reference writes `backdrop-filter: url(#f) saturate(1.15) blur(Npx)`, and
 * Chromium silently drops a `blur()` that follows an SVG reference in that chain, so the frost is
 * applied inside the filter instead (see buildLensFilterSvg). Same optics, one fewer browser bug.
 */

export type LensFieldOptions = {
  width: number
  height: number
  /** Corner radius in CSS px. */
  radius: number
  /** Thickness of the rounded bevel, as a fraction of the shorter side. The reference's default. */
  bevel?: number
  /** Strength of the optical displacement. Zero leaves the backdrop undistorted. */
  refraction?: number
}

export type LensField = {
  mapUrl: string
  reflectionUrl: string
  /** `scale` for feDisplacementMap. */
  scale: number
  /** Map resolution in pixels, for the report. */
  mapWidth: number
  mapHeight: number
  /** Bevel width in CSS px, so the caller can report it rather than recompute it. */
  bevelWidth: number
}

/** Index of refraction the reference uses for glass. */
const IOR = 1.48

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

/**
 * Builds the map and the reflection image as PNG data URLs. Call it in the browser: it needs a canvas.
 */
export function buildLensField({
  width,
  height,
  radius,
  bevel = 0.16,
  refraction = 1.15,
}: LensFieldOptions): LensField | null {
  if (typeof document === 'undefined' || width <= 0 || height <= 0) return null

  // The reference caps the map at 420px on the long side: the field is smooth, so a coarse map costs
  // nothing once feImage stretches it across the pane.
  const factor = Math.min(1, 420 / Math.max(width, height))
  const w = Math.max(2, Math.round(width * factor))
  const h = Math.max(2, Math.round(height * factor))
  const map = document.createElement('canvas')
  map.width = w
  map.height = h
  const ctx = map.getContext('2d')
  if (!ctx) return null
  const reflection = document.createElement('canvas')
  reflection.width = w
  reflection.height = h
  const reflectionCtx = reflection.getContext('2d')
  if (!reflectionCtx) return null
  const highlights = reflectionCtx.createImageData(w, h)
  const pixels = ctx.createImageData(w, h)

  const r = clamp(radius, 1, Math.min(width, height) / 2)
  const rim = Math.max(1.5, Math.min(width, height) * bevel)
  // The map encodes displacement as a fraction of `extent`, and feDisplacementMap is given twice it.
  const extent = Math.max(1, (rim * 2.4 + Math.max(width, height) * 0.025) * refraction)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = ((x + 0.5) / w) * width - width / 2
      const py = ((y + 0.5) / h) * height - height / 2
      // Rounded-rect signed distance, positive inside.
      const qx = Math.abs(px) - width / 2 + r
      const qy = Math.abs(py) - height / 2 + r
      const ax = Math.max(qx, 0)
      const ay = Math.max(qy, 0)
      const length = Math.hypot(ax, ay)
      const inside = -(length + Math.min(Math.max(qx, qy), 0) - r)
      // Outward normal of the field.
      const nx = Math.sign(px) * (length ? ax / length : Number(qx > qy))
      const ny = Math.sign(py) * (length ? ay / length : Number(qy >= qx))
      // 1 at the cut edge, 0 at the inner edge of the bevel.
      const curve = clamp(1 - inside / rim, 0, 1)
      const incident = Math.asin(clamp(curve, 0, 0.997))
      const bend = Math.tan(incident - Math.asin(Math.sin(incident) / IOR)) * rim * refraction
      const i = y * w + x
      const dx = -nx * bend - px * 0.04 * refraction
      const dy = -ny * bend - py * 0.04 * refraction
      const nz = Math.sqrt(Math.max(0, 1 - curve * curve))
      const fresnel = 0.045 + 0.955 * (1 - nz) ** 5
      highlights.data.set([244, 249, 255, 255 * curve * 0.65 * fresnel], 4 * i)
      pixels.data[4 * i] = clamp(128 + (127 * dx) / extent, 0, 255)
      pixels.data[4 * i + 1] = clamp(128 + (127 * dy) / extent, 0, 255)
      pixels.data[4 * i + 2] = 128
      pixels.data[4 * i + 3] = 255
    }
  }
  ctx.putImageData(pixels, 0, 0)
  reflectionCtx.putImageData(highlights, 0, 0)

  return {
    mapUrl: map.toDataURL(),
    reflectionUrl: reflection.toDataURL(),
    scale: 2 * extent,
    mapWidth: w,
    mapHeight: h,
    bevelWidth: rim,
  }
}

/**
 * The filter the lens layer references: frost, then displacement by the field.
 *
 * Order matters and is the reverse of the CSS the reference writes: the blur is applied to the
 * backdrop *before* it is displaced, because Chromium drops a `blur()` written after `url(#...)` in a
 * backdrop-filter chain. Blurring first is also the useful order - the lens then bends a backdrop that
 * has no hard edge left in it, which is what stops a bordered card behind the pane showing up as a
 * stain in the bend.
 */
export function buildLensFilterSvg({
  id,
  mapUrl,
  scale,
  frost,
  width,
  height,
  pad,
}: {
  id: string
  mapUrl: string
  scale: number
  frost: number
  /** Element size in CSS px: the map is stretched across exactly this box. */
  width: number
  height: number
  /** How far the filter region must reach past the element, in px, for the bend not to be clipped. */
  pad: number
}): string {
  const soft =
    frost > 0 ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${frost}" result="soft" />` : ''
  const source = frost > 0 ? 'soft' : 'SourceGraphic'
  // Explicit user-space geometry, not percentages: `feImage` with width="100%" resolves against the
  // filter's primitive user space, which put the map in a 100px box in the corner and left a hard
  // seam where the field ran out. The map is drawn at the element's own size instead, and the region
  // is padded by the largest displacement so the bend near the edge has something to sample.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="${-pad}" y="${-pad}" width="${width + pad * 2}" height="${height + pad * 2}"
          color-interpolation-filters="sRGB">
    <feImage href="${mapUrl}" x="0" y="0" width="${width}" height="${height}"
             preserveAspectRatio="none" result="surface" />
    ${soft}
    <feDisplacementMap in="${source}" in2="surface" scale="${scale}"
      xChannelSelector="R" yChannelSelector="G" />
  </filter>
</svg>`
}
