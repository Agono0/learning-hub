import type { DesignSystem } from '../design-systems/index'

/** Where a listing comes from. Built-ins ship as code, the rest live in the local catalog table. */
export type ListingSource = 'builtin' | 'own' | 'imported'

/** What an install changes (MKT-301 rule 5). Today every listing is a theme. */
export type ListingKind = 'theme'

/** A listing as the catalog, the browse grid and the detail page read it. */
export interface Listing {
  /** Stable listing id; for themes this is the design document id. */
  id: string
  kind: ListingKind
  /** Integer, starts at 1; every publish of changed content bumps it. */
  version: number
  /**
   * The publisher's own major version for `version` (MKT-903 rule 3). It is set by whoever publishes,
   * never inferred from the counter: two publishes that differ by one can be a rewrite, and two that
   * differ by twenty can be a typo fix. Defaults to 1.
   *
   * Optional so a hand-built listing (a fixture, or a pack from an older client) still type-checks;
   * every listing the catalog builds carries it, and a missing one reads as the first major.
   */
  major?: number
  source: ListingSource
  name: string
  author: string
  license: DesignSystem['license']
  description: string
  tags: string[]
  /** Both modes pass every required contrast pair, measured when the listing was published. */
  passesAA: boolean
  /** Failing required pairs per mode at publish time, worst first. */
  failingPairs: string[]
  /** The design declares an Arabic font pairing (MKT-300 rule 3). */
  supportsArabic: boolean
  /** Serialized size of the document in bytes. */
  sizeBytes: number
  publishedAt: string
  updatedAt: string
  /** Times this device installed it; the marketplace is local, so counts are honest, not invented. */
  installCount: number
  doc: DesignSystem
}

export type ListingSort = 'newest' | 'installed' | 'updated' | 'name'

export interface ListingQuery {
  q?: string
  kind?: ListingKind
  source?: ListingSource
  arabic?: boolean
  aa?: boolean
  license?: DesignSystem['license']
  /** Only items published or updated within this many days. */
  recentDays?: number
  sort?: ListingSort
  /** Opaque offset cursor from a previous page. */
  cursor?: string
}

export const LISTING_PAGE_SIZE = 24
export const LISTING_SORTS: readonly ListingSort[] = ['newest', 'installed', 'updated', 'name']
