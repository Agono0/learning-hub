/** ZNE-004 and ZNE-008 rule 6: regions export in reading order with a caption each. */
import type { Region } from './types'

export interface RegionExportRow {
  label: string
  page: number
  x: number
  y: number
  w: number
  h: number
  kind: string
  /** ZNE-004 rule 5: the caption doubles as alt text for the image. */
  alt: string
}

/** Page first, then top to bottom, then left to right: the order the reader reads in. */
export function exportRegions(regions: Region[]): RegionExportRow[] {
  return [...regions]
    .sort((a, b) => a.page - b.page || a.rect.y - b.rect.y || a.rect.x - b.rect.x)
    .map((r) => ({
      label: r.label,
      page: r.page,
      x: r.rect.x,
      y: r.rect.y,
      w: r.rect.w,
      h: r.rect.h,
      kind: r.kind,
      alt: `${r.label} on page ${r.page}`,
    }))
}

export function exportRegionsAsText(regions: Region[]): string {
  return exportRegions(regions)
    .map((row) => `Page ${row.page}: ${row.label}`)
    .join('\n')
}

export function exportRegionsAsJson(regions: Region[]): string {
  return JSON.stringify(exportRegions(regions), null, 2)
}
