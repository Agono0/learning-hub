/**
 * Region labels as one more search source (ZNE-003, through `search/source-hook`).
 *
 * The rows are plain objects with the text already extracted. A region is found by its label always, and by the
 * text inside it only for the kinds whose `searchByText` is true. The label comes first in the row so the
 * result snippet shows the name the reader gave, not a line of recognised handwriting.
 */
import { KIND_BEHAVIOUR } from './style'
import type { Region } from './types'

export const REGION_SOURCE_ID = 'ink-regions'
export const REGION_SOURCE_LABEL_KEY = 'l6.ink.regions.sourceLabel'

export interface RegionSourceRow {
  id: string
  documentId: string
  title: string
  text: string
  page: number
  blockId: string
  href: string
}

export interface OwnedRegion {
  ownerType: string
  ownerId: string
  region: Region
}

export function regionSourceRows(owned: readonly OwnedRegion[]): RegionSourceRow[] {
  return owned.map(({ ownerType, ownerId, region }) => {
    const text = KIND_BEHAVIOUR[region.kind].searchByText && region.text ? region.text : ''
    return {
      id: `${ownerType}:${ownerId}:${region.id}`,
      documentId: `${ownerType}:${ownerId}`,
      title: region.label,
      text: text ? `${region.label}\n${text}` : region.label,
      page: region.page,
      blockId: region.id,
      href: `/ink?region=${encodeURIComponent(region.id)}`,
    }
  })
}
