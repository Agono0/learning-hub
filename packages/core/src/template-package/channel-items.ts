/**
 * Channel item mapping (VTB-410.2): a template channel holds one item per node group the
 * creator can update independently — the document shell plus one item per page. Item ids are
 * stable (`document`, `page:<pageId>`), so a subscriber's merge state survives a republish, the
 * same rule deck cards and lessons follow. Each item's JSON must fit the channel per-item byte
 * cap; a page over the cap fails the publish and names the page.
 */
import { MAX_ITEM_CONTENT_BYTES } from '../share-channels/bounded-body'
import { parseTemplateDocument, type TemplateDocument } from '../template-doc'

export const TEMPLATE_DOCUMENT_ITEM_ID = 'document'
export const templatePageItemId = (pageId: string) => `page:${pageId}`

/** Payload of one template channel item (VTB-410.3): the group's JSON. */
export interface TemplateItemPayload {
  group: 'document' | 'page'
  pageId?: string
  data: Record<string, unknown>
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** One validation problem, shaped like a zod issue so callers can keep rendering paths. */
export interface PayloadValidationIssue {
  path: (string | number)[]
  message: string
}

const describe = (v: unknown): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v

/**
 * Validate one item payload. Was `TemplateItemPayloadSchema`, a non-strict object,
 * so unknown keys are dropped rather than rejected - same as before.
 */
export function validateTemplateItemPayload(
  raw: unknown,
): { data: TemplateItemPayload } | { issues: PayloadValidationIssue[] } {
  if (!isPlainObject(raw)) {
    return { issues: [{ path: [], message: `Expected object, received ${describe(raw)}` }] }
  }
  const issues: PayloadValidationIssue[] = []
  const group = raw.group
  if (group !== 'document' && group !== 'page') {
    issues.push({ path: ['group'], message: "Invalid enum value. Expected 'document' | 'page'" })
  }
  if (raw.pageId !== undefined && (typeof raw.pageId !== 'string' || raw.pageId.length < 1)) {
    issues.push({ path: ['pageId'], message: 'String must contain at least 1 character(s)' })
  }
  if (!isPlainObject(raw.data)) {
    issues.push({ path: ['data'], message: `Expected object, received ${describe(raw.data)}` })
  }
  if (issues.length > 0) return { issues }
  const data: TemplateItemPayload = {
    group: group as TemplateItemPayload['group'],
    data: { ...(raw.data as Record<string, unknown>) },
  }
  if (typeof raw.pageId === 'string') data.pageId = raw.pageId
  return { data }
}

export function parseTemplateItemPayloadValue(raw: unknown): TemplateItemPayload | null {
  const result = validateTemplateItemPayload(raw)
  return 'data' in result ? result.data : null
}

/** Compatibility shim for the two `safeParse` call sites in this module. */
export const TemplateItemPayloadSchema = {
  parse(raw: unknown): TemplateItemPayload {
    const value = parseTemplateItemPayloadValue(raw)
    if (!value) throw new Error('invalid template item payload')
    return value
  },
  safeParse(raw: unknown) {
    const value = parseTemplateItemPayloadValue(raw)
    return value
      ? { success: true as const, data: value }
      : {
          success: false as const,
          error: { issues: [{ path: [] as string[], message: 'invalid template item payload' }] },
        }
  },
}

export interface ChannelItem {
  id: string
  content: Record<string, unknown>
}

type TemplateNode = TemplateDocument['nodes'][string]

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length

/** Node ids reachable from a page root, in walk order. A dangling child ref fails the publish. */
function pageNodes(
  doc: TemplateDocument,
  rootId: string,
): { ok: true; nodes: Record<string, TemplateNode> } | { ok: false; missing: string } {
  const out: Record<string, TemplateNode> = {}
  const stack = [rootId]
  while (stack.length > 0) {
    const id = stack.pop() as string
    if (out[id]) continue
    const node = doc.nodes[id]
    if (!node) return { ok: false, missing: id }
    out[id] = node
    for (const child of node.children ?? []) stack.push(child)
  }
  return { ok: true, nodes: out }
}

export type TemplateToItemsResult =
  | { ok: true; items: ChannelItem[] }
  | { ok: false; code: 'page-too-large' | 'broken-ref'; message: string }

/**
 * Map a document to channel items. The shell carries everything but pages and nodes, plus the
 * nodes that only parts reach: a part subtree is not reachable from any page root, so dropping
 * it from the shell would lose it on rebuild (VTB-150 + VTB-410).
 */
export function templateToChannelItems(doc: TemplateDocument): TemplateToItemsResult {
  const { pages, nodes: _nodes, ...rest } = doc
  const partNodes: Record<string, TemplateNode> = {}
  for (const part of Object.values(doc.parts)) {
    const collected = pageNodes(doc, part.root)
    if (!collected.ok)
      return {
        ok: false,
        code: 'broken-ref',
        message: `part ${part.name} points at missing node ${collected.missing}`,
      }
    Object.assign(partNodes, collected.nodes)
  }
  const items: ChannelItem[] = [
    {
      id: TEMPLATE_DOCUMENT_ITEM_ID,
      content: {
        group: 'document',
        data: { ...rest, pageOrder: pages.map((p) => p.id), partNodes },
      },
    },
  ]
  for (const page of pages) {
    const collected = pageNodes(doc, page.root)
    if (!collected.ok)
      return {
        ok: false,
        code: 'broken-ref',
        message: `page ${page.title} points at missing node ${collected.missing}`,
      }
    const content = {
      group: 'page',
      pageId: page.id,
      data: { page, nodes: collected.nodes },
    }
    const size = bytes(content)
    if (size > MAX_ITEM_CONTENT_BYTES)
      return {
        ok: false,
        code: 'page-too-large',
        message: `page ${page.title}: ${size} bytes over maxItemContentBytes`,
      }
    items.push({ id: templatePageItemId(page.id), content })
  }
  return { ok: true, items }
}

export type TemplateFromItemsResult =
  { ok: true; doc: TemplateDocument } | { ok: false; code: 'invalid'; message: string }

/**
 * Rebuild a document from its channel items. Items may arrive in any order; pages keep the
 * order of their items. Nodes a page does not claim are dropped, so a stale extra item cannot
 * smuggle nodes into a page.
 */
export function templateFromChannelItems(items: readonly ChannelItem[]): TemplateFromItemsResult {
  const shellItem = items.find((i) => i.id === TEMPLATE_DOCUMENT_ITEM_ID)
  const shellPayload = shellItem ? TemplateItemPayloadSchema.safeParse(shellItem.content) : null
  if (!shellPayload?.success || shellPayload.data.group !== 'document')
    return { ok: false, code: 'invalid', message: 'no document item' }
  const collected: { id: string; page: TemplateDocument['pages'][number] }[] = []
  const nodes: TemplateDocument['nodes'] = {}
  for (const item of items) {
    if (item.id === TEMPLATE_DOCUMENT_ITEM_ID) continue
    const parsed = TemplateItemPayloadSchema.safeParse(item.content)
    if (!parsed.success || parsed.data.group !== 'page' || !parsed.data.pageId) continue
    const data = parsed.data.data as {
      page?: TemplateDocument['pages'][number]
      nodes?: TemplateDocument['nodes']
    }
    if (!data.page || !data.nodes) continue
    collected.push({ id: parsed.data.pageId, page: data.page })
    Object.assign(nodes, data.nodes)
  }
  // Page order comes from the shell, not from item arrival order.
  const shellData = shellPayload.data.data as { pageOrder?: unknown }
  const order = Array.isArray(shellData.pageOrder)
    ? shellData.pageOrder.filter((x): x is string => typeof x === 'string')
    : []
  const rank = (id: string) => {
    const i = order.indexOf(id)
    return i === -1 ? order.length : i
  }
  const pages = [...collected].sort((a, b) => rank(a.id) - rank(b.id)).map((c) => c.page)
  const { pageOrder: _drop, partNodes, ...shell } = shellPayload.data.data
  const shared = (partNodes ?? {}) as TemplateDocument['nodes']
  const parsed = parseTemplateDocument({ ...shell, pages, nodes: { ...shared, ...nodes } })
  if (!parsed.ok)
    return { ok: false, code: 'invalid', message: parsed.issues[0]?.message ?? 'invalid document' }
  return { ok: true, doc: parsed.doc }
}
