/** ZNE-008 rule 2: the same region, in pixels, on any page size. */
import type { PageSize, Region, RegionRect } from './types'

export interface PixelRect {
  left: number
  top: number
  right: number
  bottom: number
}

export function toPixels(rect: RegionRect, size: PageSize): PixelRect {
  const left = Math.round(rect.x * size.width)
  const top = Math.round(rect.y * size.height)
  return {
    left,
    top,
    right: left + Math.round(rect.w * size.width),
    bottom: top + Math.round(rect.h * size.height),
  }
}

export function fromPixels(pixels: PixelRect, size: PageSize): RegionRect {
  if (size.width <= 0 || size.height <= 0) return { x: 0, y: 0, w: 0, h: 0 }
  const x = pixels.left / size.width
  const y = pixels.top / size.height
  return {
    x,
    y,
    w: (pixels.right - pixels.left) / size.width,
    h: (pixels.bottom - pixels.top) / size.height,
  }
}

/** True when the two rectangles are the same place within the stated tolerance. */
export function sameRect(a: RegionRect, b: RegionRect, tolerance = 0.001): boolean {
  return (
    Math.abs(a.x - b.x) <= tolerance &&
    Math.abs(a.y - b.y) <= tolerance &&
    Math.abs(a.w - b.w) <= tolerance &&
    Math.abs(a.h - b.h) <= tolerance
  )
}

export function regionPixels(region: Region, size: PageSize): PixelRect {
  return toPixels(region.rect, size)
}
