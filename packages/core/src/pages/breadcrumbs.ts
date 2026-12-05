/**
 * Breadcrumb model for a page (spec 04 PGS-080, PGS-816, PGS-817). Pure: it reads the page map the
 * workspace already holds and returns the crumbs to draw, so the component has no rules of its own.
 *
 * Rules applied here:
 * - The chain follows the parent chain, so a move changes it on the next render (PGS-080 rule 1).
 * - Above four levels the chain shows root, an overflow entry, the parent and the current page; the
 *   overflow lists the skipped ancestors in order (PGS-816 rule 2).
 * - Labels truncate at 24 characters; the full title stays on the crumb for hover and focus.
 * - The last crumb is the current page and is never a link (PGS-816 rule 4).
 * - An untitled page reads as untitled (PGS-816 rule 6); the component translates the word.
 * - A trashed ancestor is struck and not a link; the current page renders normally (PGS-817 rule 1).
 * - An ancestor the viewer cannot read is a locked crumb with no title (PGS-817 rule 5).
 * - A cycle in the parent chain is cut at the first repeat and reported (PGS-817 rule 6).
 * - A missing ancestor shows a gap marker and the rest of the chain (PGS-817 rule 8).
 * - A page outside the tree (shared in) shows one crumb with a shared marker (PGS-817 rule 2).
 */
import type { Page, PageMap } from './types'

export const BREADCRUMB_MAX_VISIBLE = 4
export const BREADCRUMB_LABEL_MAX = 24

export type BreadcrumbKind = 'page' | 'trashed' | 'locked' | 'gap' | 'current' | 'shared'

export interface Crumb {
  /** Stable key for rendering. A gap has no page id. */
  key: string
  kind: BreadcrumbKind
  pageId: string | null
  /** The full title, trimmed. Empty for an untitled page, a locked crumb and a gap. */
  title: string
  /** The title cut for display; empty when the component should draw its own word. */
  label: string
  icon: string | null
  /** True only for an ancestor that can be opened. */
  linkable: boolean
}

export interface BreadcrumbModel {
  /** The crumbs drawn in order. When `overflow` is non-empty it sits after the first crumb. */
  crumbs: Crumb[]
  /** Ancestors folded into the overflow control, in chain order. */
  overflow: Crumb[]
  /** True when the parent chain looped and was cut at the first repeat. */
  cycle: boolean
  /** True when the page is a shared page that is not in the viewer's tree. */
  shared: boolean
}

export interface BreadcrumbOptions {
  /** Pages the viewer cannot read. Defaults to none. */
  canRead?: (page: Page) => boolean
  /** Ids the viewer can reach only through a share, not through the workspace tree. */
  sharedIds?: ReadonlySet<string>
  /** Called once when a cycle is cut, so the host can log it. */
  onCycle?: (pageId: string) => void
}

/** Cut to `max` characters by code point, so an emoji or Arabic letter is never split. */
export function truncateCrumb(title: string, max = BREADCRUMB_LABEL_MAX): string {
  const chars = Array.from(title.trim().replace(/\s+/g, ' '))
  if (chars.length <= max) return chars.join('')
  return chars.slice(0, max - 1).join('') + '\u2026'
}

function crumbFor(page: Page, kind: BreadcrumbKind, linkable: boolean): Crumb {
  const title = page.title.trim()
  return {
    key: page.id,
    kind,
    pageId: page.id,
    title,
    label: truncateCrumb(title),
    icon: page.icon,
    linkable,
  }
}

const gapCrumb = (index: number): Crumb => ({
  key: `gap-${index}`,
  kind: 'gap',
  pageId: null,
  title: '',
  label: '',
  icon: null,
  linkable: false,
})

/** Builds the breadcrumb for `id`, or null when the page is not in the workspace at all. */
export function buildBreadcrumbs(
  pages: PageMap,
  id: string,
  workspaceId: string,
  options: BreadcrumbOptions = {},
): BreadcrumbModel | null {
  const current = pages.get(id)
  if (!current || current.workspaceId !== workspaceId) return null
  const canRead = options.canRead ?? (() => true)
  if (options.sharedIds?.has(id)) {
    return {
      crumbs: [crumbFor(current, 'shared', false)],
      overflow: [],
      cycle: false,
      shared: true,
    }
  }
  // Walk up from the page. The seen set is what cuts a cycle at the first repeat.
  const chain: Crumb[] = []
  const seen = new Set<string>([current.id])
  let cursor = current.parentId,
    cycle = false,
    gaps = 0
  while (cursor !== null) {
    if (seen.has(cursor)) {
      cycle = true
      options.onCycle?.(current.id)
      break
    }
    seen.add(cursor)
    const parent = pages.get(cursor)
    if (!parent || parent.workspaceId !== workspaceId) {
      chain.push(gapCrumb(gaps++))
      break
    }
    if (!canRead(parent)) {
      chain.push({
        key: parent.id,
        kind: 'locked',
        pageId: null,
        title: '',
        label: '',
        icon: null,
        linkable: false,
      })
    } else if (parent.deletedAt !== null) {
      chain.push(crumbFor(parent, 'trashed', false))
    } else {
      chain.push(crumbFor(parent, 'page', true))
    }
    cursor = parent.parentId
  }
  chain.reverse()
  const all = [...chain, crumbFor(current, 'current', false)]
  if (all.length <= BREADCRUMB_MAX_VISIBLE) {
    return { crumbs: all, overflow: [], cycle, shared: false }
  }
  // Root, overflow, parent, current: the middle ancestors move into the overflow control.
  const overflow = all.slice(1, all.length - 2)
  return {
    crumbs: [all[0], all[all.length - 2], all[all.length - 1]],
    overflow,
    cycle,
    shared: false,
  }
}
