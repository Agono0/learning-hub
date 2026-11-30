import { between } from '../blocks/order'
/** Device-local archive metadata inside page properties. No body/share/collection is touched. */
import { PageError, type Page, type PageMap } from './types'
import { pageInWorkspace } from './tree'
export const PAGE_ARCHIVE_KEY = '_designerArchive'
export interface PageArchive {
  archived: boolean
  archivedAt: number
  position: string
}
export function pageArchive(page: Page): PageArchive | null {
  const value = page.properties[PAGE_ARCHIVE_KEY]
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  if (typeof record.archivedAt !== 'number' || typeof record.position !== 'string') return null
  return {
    archived: record.archived === true,
    archivedAt: record.archivedAt,
    position: record.position,
  }
}
export function setPageArchived(
  pages: PageMap,
  id: string,
  workspaceId: string,
  archived: boolean,
  now = Date.now(),
): Page {
  const page = pageInWorkspace(pages, id, workspaceId)
  if (page.locked) throw new PageError('locked', 'This page is locked')
  const prior = pageArchive(page)
  if (prior?.archived === archived || (!prior && !archived)) return page
  const occupied =
    !archived &&
    prior &&
    [...pages.values()].some(
      (other) =>
        other.id !== id &&
        other.workspaceId === workspaceId &&
        other.parentId === page.parentId &&
        other.deletedAt === null &&
        !pageArchive(other)?.archived &&
        other.position === prior.position,
    )
  // Archive does not change order. A restore only needs a new key if the old one was taken.
  const siblings = [...pages.values()]
    .filter(
      (other) =>
        other.workspaceId === workspaceId &&
        other.parentId === page.parentId &&
        other.deletedAt === null,
    )
    .sort((a, b) => a.position.localeCompare(b.position))
  const position = occupied
    ? between(siblings.at(-1)?.position ?? page.position, null)
    : !archived && prior
      ? prior.position
      : page.position
  return {
    ...page,
    position,
    updatedAt: now,
    properties: {
      ...page.properties,
      [PAGE_ARCHIVE_KEY]: {
        archived,
        archivedAt: archived ? now : prior!.archivedAt,
        position: archived ? page.position : prior!.position,
      },
    },
  }
}
export function archivedPageList(pages: readonly Page[], query = ''): Page[] {
  const term = query.normalize('NFC').trim().toLocaleLowerCase()
  return pages
    .filter(
      (page) =>
        page.deletedAt === null &&
        pageArchive(page)?.archived &&
        page.title.normalize('NFC').toLocaleLowerCase().includes(term),
    )
    .sort((a, b) => pageArchive(b)!.archivedAt - pageArchive(a)!.archivedAt)
}
export function activePageList(pages: readonly Page[]): Page[] {
  return pages.filter((page) => page.deletedAt === null && !pageArchive(page)?.archived)
}
