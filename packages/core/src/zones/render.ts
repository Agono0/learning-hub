/**
 * ZNE-004: one PNG per region. This file is the render plan: the cropped vector image of a region, its pixel
 * size, its caption and alt text, and its file name. Turning the vector image into PNG bytes needs a canvas,
 * so that last step happens on the screen (`apps/web/src/lib/ink-region-png.ts`); everything that decides what
 * is in the picture is decided here and is the same on every device.
 *
 * Owner decision recorded in PR #2088 (INK zones): implement region marking per the zones note.
 */
import { strokesToSvg, type InkStroke } from '../ink/index'
import { exportRegions } from './export'
import { toPixels } from './pixels'
import type { PageSize, Region } from './types'

/** The longest side of one exported picture, in pixels. A region larger than this is scaled down, never cut. */
export const MAX_REGION_IMAGE_PX = 4096
/** Pixels per page unit in the picture: 2 keeps handwriting sharp on a dense screen. */
export const REGION_IMAGE_SCALE = 2
/** The most pictures one batch export makes (every region on a page, which is itself capped). */
export const MAX_REGION_IMAGES = 200

export interface RegionImage {
  id: string
  /** Zero based, like the stored page; `alt` says the page the way a reader counts it. */
  page: number
  filename: string
  /** ZNE-004 rule 2: the caption comes from the label. */
  caption: string
  /** ZNE-004 rule 5: alt text names the region and the page. */
  alt: string
  width: number
  height: number
  svg: string
}

export type RegionImageError = 'empty_crop'

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** A file-name part from a label: letters and digits of any script kept, the rest folded to one dash. */
export function fileSlug(label: string): string {
  const slug = label
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  return slug || 'region'
}

/** `region-01-cell-membrane.png`: the number is the place in reading order, so a folder sorts as the page reads. */
export function regionFilename(label: string, index: number): string {
  return `region-${String(index + 1).padStart(2, '0')}-${fileSlug(label)}.png`
}

/**
 * The picture of one region: the page's strokes cropped to the region's rectangle on a white ground, scaled
 * so the longest side is at most `MAX_REGION_IMAGE_PX`. The crop is a viewBox over the full page drawing, so
 * a stroke that crosses the edge is cut at the edge and a stroke outside is simply not seen.
 */
export function regionImage(
  region: Region,
  strokes: readonly InkStroke[],
  page: PageSize,
  index = 0,
): { ok: true; image: RegionImage } | { ok: false; error: RegionImageError } {
  const px = toPixels(region.rect, page)
  const w = px.right - px.left
  const h = px.bottom - px.top
  if (w <= 0 || h <= 0) return { ok: false, error: 'empty_crop' }
  const scale = Math.min(REGION_IMAGE_SCALE, MAX_REGION_IMAGE_PX / Math.max(w, h))
  const width = Math.max(1, Math.round(w * scale))
  const height = Math.max(1, Math.round(h * scale))
  const alt = exportRegions([{ ...region, page: region.page + 1 }])[0]!.alt
  const full = strokesToSvg(strokes, page.width, page.height)
  const inner = full.replace(/^<svg[^>]*>\n?/, '').replace(/\n?<\/svg>$/, '')
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${px.left} ${px.top} ${w} ${h}" role="img">`,
    `<title>${escapeXml(alt)}</title>`,
    `<rect x="${px.left}" y="${px.top}" width="${w}" height="${h}" fill="#ffffff"/>`,
    inner,
    '</svg>',
  ].join('\n')
  return {
    ok: true,
    image: {
      id: region.id,
      page: region.page,
      filename: regionFilename(region.label, index),
      caption: region.label,
      alt,
      width,
      height,
      svg,
    },
  }
}

/**
 * ZNE-004 rules 3 and 4: every region, in reading order (page, then top to bottom, then left to right), one
 * picture each. A region with no area is skipped and named in `skipped`, so a batch never fails as a whole.
 */
export function regionImages(
  regions: readonly Region[],
  strokes: readonly InkStroke[],
  page: PageSize,
): { images: RegionImage[]; skipped: string[] } {
  const order = [...regions]
    .sort((a, b) => a.page - b.page || a.rect.y - b.rect.y || a.rect.x - b.rect.x)
    .slice(0, MAX_REGION_IMAGES)
  const images: RegionImage[] = []
  const skipped: string[] = []
  // Numbered over the pictures actually made, so the files in a folder run 01, 02, 03 with no gap.
  order.forEach((r) => {
    const made = regionImage(r, strokes, page, images.length)
    if (made.ok) images.push(made.image)
    else skipped.push(r.id)
  })
  return { images, skipped }
}
