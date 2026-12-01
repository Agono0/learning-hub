/**
 * Reading the outline out of a PDF at ingest (spec 18/02 PDF-004).
 *
 * The file's own tree is read only, so it is copied in once when the document is imported and stored. A
 * destination can be a named string or a page reference, and either can fail to resolve; a node that does
 * not resolve keeps its title with no page, which the panel shows disabled with its reason instead of
 * dropping the heading. Nothing here throws: a file with a broken outline still imports.
 */
import type { OutlineNode } from '@learning-hub/core/pdf/outline'

/** The slice of the pdf.js document this needs, so a fake stands in for it in tests. */
export interface PdfOutlineSource {
  getOutline(): Promise<unknown[] | null>
  getDestination(name: string): Promise<unknown[] | null>
  getPageIndex(ref: unknown): Promise<number>
}

/** A pathological outline is truncated rather than stored whole. */
export const MAX_OUTLINE_NODES = 500
const MAX_TITLE = 300

function titleOf(raw: Record<string, unknown>): string {
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  return (title || 'Untitled').slice(0, MAX_TITLE)
}

async function pageOf(pdf: PdfOutlineSource, dest: unknown): Promise<number | undefined> {
  try {
    let resolved = dest
    if (typeof resolved === 'string') resolved = await pdf.getDestination(resolved)
    if (!Array.isArray(resolved) || resolved.length === 0) return undefined
    const first = resolved[0] as unknown
    // An explicit destination starts with the page reference; a bare page number is already 0-based.
    if (typeof first === 'number') return Number.isInteger(first) ? first + 1 : undefined
    const index = await pdf.getPageIndex(first)
    return Number.isInteger(index) ? index + 1 : undefined
  } catch {
    return undefined
  }
}

export async function outlineFromPdf(pdf: PdfOutlineSource): Promise<OutlineNode[]> {
  let raw: unknown[] | null
  try {
    raw = await pdf.getOutline()
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  let budget = MAX_OUTLINE_NODES

  const walk = async (list: unknown[]): Promise<OutlineNode[]> => {
    const out: OutlineNode[] = []
    for (const entry of list) {
      if (budget <= 0) break
      if (!entry || typeof entry !== 'object') continue
      const node = entry as Record<string, unknown>
      budget -= 1
      const item: OutlineNode = { title: titleOf(node) }
      if (node.dest !== undefined && node.dest !== null) {
        const page = await pageOf(pdf, node.dest)
        if (page !== undefined) item.page = page
      }
      const children = Array.isArray(node.items) ? await walk(node.items) : []
      if (children.length > 0) item.children = children
      out.push(item)
    }
    return out
  }

  return walk(raw)
}
