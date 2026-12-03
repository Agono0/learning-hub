/** ZNE-003: jump to a region by label or recognised text, with Arabic folded. */
import { regionKey, type Region } from './types'

export interface RegionHit {
  region: Region
  page: number
  matchedIn: 'label' | 'text'
}

export function searchRegions(regions: Region[], query: string): RegionHit[] {
  const needle = regionKey(query)
  if (!needle) return []
  const hits: RegionHit[] = []
  for (const region of regions) {
    if (regionKey(region.label).includes(needle)) {
      hits.push({ region, page: region.page, matchedIn: 'label' })
    } else if (regionKey(region.text).includes(needle)) {
      hits.push({ region, page: region.page, matchedIn: 'text' })
    }
  }
  return hits.sort(
    (a, b) =>
      a.page - b.page || a.region.rect.y - b.region.rect.y || a.region.rect.x - b.region.rect.x,
  )
}

export function countRegionsByKind(regions: Region[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const r of regions) counts[r.kind] = (counts[r.kind] ?? 0) + 1
  return counts
}
