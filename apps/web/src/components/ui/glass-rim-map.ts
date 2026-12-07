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
      const t = 1 - depth / bandPx
      const s = gainPx * t * t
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

/** The filter that consumes the map. `scale` is twice the peak shift, in device px. */
export function buildRimFilterSvg({
  id,
  mapUrl,
  width,
  height,
  gain,
  frost,
}: {
  id: string
  mapUrl: string
  width: number
  height: number
  gain: number
  frost: number
}) {
  const pad = Math.ceil(gain * 2 + 4)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse"
          x="${-pad}" y="${-pad}" width="${width + pad * 2}" height="${height + pad * 2}"
          color-interpolation-filters="sRGB">
    <feImage href="${mapUrl}" x="0" y="0" width="${width}" height="${height}" result="map" />
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${gain * 2}"
      xChannelSelector="R" yChannelSelector="G" result="bent" />
    <feGaussianBlur in="bent" stdDeviation="${frost}" />
  </filter>
</svg>`
}
