import type { Block } from '../blocks/tree'

export const PAGE_KINDS = ['doc', 'database', 'row', 'layout', 'template'] as const
export type PageKind = (typeof PAGE_KINDS)[number]
export const MAX_PAGE_DEPTH = 12

/** Metadata survives an unavailable or malformed block body. */
export interface Page {
  id: string
  workspaceId: string
  parentId: string | null
  kind: PageKind
  title: string
  icon: string | null
  cover: Record<string, unknown> | null
  properties: Record<string, unknown>
  position: string
  locked: boolean
  /** Chosen width in px, 480 to 1200; null means the default (DSG-13500). */
  width: number | null
  /** The page's own footer line (DSG-14600); absent or null when there is none. */
  footer?: string | null
  /** The day under the header line, YYYY-MM-DD (DSG-14201); absent or null when there is none. */
  headerDate?: string | null
  createdAt: number
  updatedAt: number
  deletedAt: number | null
  /** Identifies one deletion operation, not just the root page or a timestamp. */
  deletedRootId: string | null
}
export type PageMap = ReadonlyMap<string, Page>
export interface PageChange {
  pages: Map<string, Page>
  changed: Page[]
}
export interface PageDocument {
  page: Page
  blocks: readonly Block[] | null
  bodyError?: string
}
export class PageError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'PageError'
  }
}
