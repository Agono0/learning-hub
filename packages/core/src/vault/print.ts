/**
 * Print view helpers: which pages go on paper, and in what order.
 *
 * The print view shows one page, or a page followed by its sub-pages. The order is the
 * order of the page tree (siblings by `position`, then title for a stable tie), parents
 * before children, so a printout reads like the tree in the sidebar. Trashed pages are
 * left out, and a page loop (bad data) cannot repeat a page.
 */
export interface PrintablePage {
  id: string
  parentId: string | null
  title: string
  position: string
  deletedAt: number | null
}

/** Ids to print for `rootId`, root first. Without sub-pages it is just the root. */
export function printOrder(
  pages: readonly PrintablePage[],
  rootId: string,
  withSubpages: boolean,
  limit = 200,
): string[] {
  const live = pages.filter((p) => p.deletedAt === null)
  if (!live.some((p) => p.id === rootId)) return []
  if (!withSubpages) return [rootId]
  const kids = new Map<string, PrintablePage[]>()
  for (const p of live) {
    if (!p.parentId) continue
    kids.set(p.parentId, [...(kids.get(p.parentId) ?? []), p])
  }
  const order = (a: PrintablePage, b: PrintablePage) =>
    a.position < b.position ? -1 : a.position > b.position ? 1 : a.title.localeCompare(b.title)
  const out: string[] = []
  const seen = new Set<string>()
  const walk = (id: string) => {
    if (seen.has(id) || out.length >= limit) return
    seen.add(id)
    out.push(id)
    for (const k of [...(kids.get(id) ?? [])].sort(order)) walk(k.id)
  }
  walk(rootId)
  return out
}
