/**
 * Walks the embeds of one page as they would render on open: detects cycles per render path,
 * caps nesting depth, and caps the number of rendered embeds per page. Pure: the caller passes
 * a lookup that returns the embeds written in a page, so nothing here reads storage.
 *
 * Cycle detection tracks the path from the page being opened down to the embed, keyed by page
 * and anchor (heading or block). A target that is already on that path closes a cycle. Two
 * siblings that embed the same target are not a cycle, because the path is not global.
 */
import { headingKey, normalizeBlockId } from '../blocks/refs'

export const EMBED_MAX_DEPTH = 3
export const EMBED_RENDER_BUDGET = 50

/** One embed written in a page. `heading` and `blockId` are optional anchors into the target page. */
export interface EmbedRef {
  page: string
  heading?: string
  blockId?: string
}

export type EmbedLookup = (page: string) => readonly EmbedRef[]

export type EmbedNodeKind = 'render' | 'cycle' | 'depth' | 'budget'

export interface EmbedNode {
  kind: EmbedNodeKind
  /** Page the embed is written in. */
  sourcePage: string
  /** Page the embed points at, as written. */
  page: string
  heading?: string
  blockId?: string
  /** 1 for an embed written directly in the opened page. */
  level: number
  /** Only `render` nodes have children. */
  children: EmbedNode[]
  /** Set on `cycle` and `depth` nodes: the action that opens the target instead of rendering it. */
  open?: { page: string; heading?: string; blockId?: string }
}

export interface CycleDiagnostic {
  /** Page where the closing embed is written, so the author can fix it at the source. */
  sourcePage: string
  /** Page that would repeat. */
  page: string
  heading?: string
  blockId?: string
  /** Labels of the render path from the opened page to the closing embed. */
  path: string[]
}

export interface EmbedTreeResult {
  /** Embeds written directly in the opened page, in document order. */
  nodes: EmbedNode[]
  /** Number of `render` nodes in the whole tree. */
  rendered: number
  /** True when at least one embed was turned away by the render budget. */
  budgetExceeded: boolean
  cycles: CycleDiagnostic[]
}

export interface EmbedTreeOptions {
  maxDepth?: number
  budget?: number
}

interface PathEntry {
  key: string
  label: string
}

function anchorKey(ref: { heading?: string; blockId?: string }): string {
  const block = ref.blockId ? normalizeBlockId(ref.blockId) : null
  if (block) return `^${block}`
  if (ref.heading) return `#${headingKey(ref.heading)}`
  return ''
}

function targetKey(page: string, ref: { heading?: string; blockId?: string }): string {
  return `${page}\u0000${anchorKey(ref)}`
}

function targetLabel(page: string, ref: { heading?: string; blockId?: string }): string {
  const block = ref.blockId ? normalizeBlockId(ref.blockId) : null
  if (block) return `${page}^${block}`
  if (ref.heading) return `${page}#${ref.heading}`
  return page
}

function anchorFields(ref: EmbedRef): { heading?: string; blockId?: string } {
  const out: { heading?: string; blockId?: string } = {}
  if (ref.heading) out.heading = ref.heading
  if (ref.blockId) out.blockId = ref.blockId
  return out
}

/**
 * Resolves what each embed in `rootPage` shows. `nodes` lists the direct embeds; each `render`
 * node carries its own children. Depth is counted from 1 for the root's direct embeds, so the
 * default cap of 3 lets three levels render and turns the fourth into a link with a notice.
 */
export function resolveEmbedTree(
  rootPage: string,
  embedsOf: EmbedLookup,
  options: EmbedTreeOptions = {},
): EmbedTreeResult {
  const maxDepth = options.maxDepth ?? EMBED_MAX_DEPTH
  const budget = options.budget ?? EMBED_RENDER_BUDGET
  const cycles: CycleDiagnostic[] = []
  let rendered = 0
  let budgetExceeded = false

  const walk = (sourcePage: string, path: PathEntry[], level: number): EmbedNode[] => {
    const out: EmbedNode[] = []
    for (const ref of embedsOf(sourcePage)) {
      const fields = anchorFields(ref)
      const base = { sourcePage, page: ref.page, ...fields, level, children: [] as EmbedNode[] }
      const key = targetKey(ref.page, ref)
      const open = { page: ref.page, ...fields }

      if (path.some((entry) => entry.key === key)) {
        cycles.push({
          sourcePage,
          page: ref.page,
          ...fields,
          path: [...path.map((entry) => entry.label), targetLabel(ref.page, ref)],
        })
        out.push({ ...base, kind: 'cycle', open })
        continue
      }
      if (level > maxDepth) {
        out.push({ ...base, kind: 'depth', open })
        continue
      }
      if (rendered >= budget) {
        budgetExceeded = true
        out.push({ ...base, kind: 'budget' })
        continue
      }
      rendered += 1
      const next: PathEntry = { key, label: targetLabel(ref.page, ref) }
      out.push({ ...base, kind: 'render', children: walk(ref.page, [...path, next], level + 1) })
    }
    return out
  }

  const root: PathEntry = { key: targetKey(rootPage, {}), label: rootPage }
  const nodes = walk(rootPage, [root], 1)
  return { nodes, rendered, budgetExceeded, cycles }
}
