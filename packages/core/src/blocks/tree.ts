/**
 * Block tree: parsing, integrity and pure editing operations (BLK-001, BLK-005,
 * BLK-006, BLK-007).
 *
 * A page body is a flat set of blocks linked by `parentId`, ordered among siblings
 * by `position`. This module keeps that set valid. All operations here are pure:
 * they take a `BlockMap` and return a new one plus the list of blocks that changed,
 * so the storage layer can persist exactly those rows in one transaction and tests
 * can run without a database.
 */
import {
  UNSUPPORTED_TYPE,
  parseProps,
  DEFAULT_MAX_DEPTH,
  MIN_MAX_DEPTH,
  type BlockProps,
  type BlockRegistry,
} from './registry'
import {
  between,
  compareSiblings,
  positionForIndex,
  rebalancedPositions,
  sortSiblings,
} from './order'
import { normalizeRuns, type Runs } from './text'
import { runsSchema } from './text-schema.schema'



export interface Block {
  id: string
  pageId: string
  /** Null for a top level block. */
  parentId: string | null
  type: string
  props: BlockProps
  text: Runs
  position: string
  createdAt: number
  updatedAt: number
  /** Soft delete time (ms) or null. Children of a deleted block carry the same timestamp. */
  deletedAt: number | null
  /** The block's text direction (spec 09 COL-1210); absent means auto. */
  dir?: 'auto' | 'ltr' | 'rtl'
}

export type BlockMap = ReadonlyMap<string, Block>

export interface OpResult {
  blocks: Map<string, Block>
  /** Blocks created or modified by the operation (what to persist). */
  changed: Block[]
}

/** A stored direction, or undefined when the row carries none (which reads as auto). */
function readDirection(value: unknown): 'auto' | 'ltr' | 'rtl' | undefined {
  return value === 'auto' || value === 'ltr' || value === 'rtl' ? value : undefined
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Read a stored row into a `Block`. Never throws (BLK-001 acceptance): a row with an
 * unknown type becomes an `unsupported` block that keeps the original type and raw
 * props, so it is shown as a placeholder, never dropped, and `serializeBlock` writes
 * the original data back unchanged.
 */
export function parseBlock(registry: BlockRegistry, raw: unknown, fallbackPageId = ''): Block {
  const row = isRecord(raw) ? raw : {}
  const rawType = typeof row.type === 'string' ? row.type : ''
  const spec = registry.get(rawType)
  const text = runsSchema.safeParse(row.text)
  const base = {
    id: typeof row.id === 'string' ? row.id : '',
    pageId: typeof row.pageId === 'string' ? row.pageId : fallbackPageId,
    parentId: typeof row.parentId === 'string' ? row.parentId : null,
    position: typeof row.position === 'string' ? row.position : '',
    createdAt: typeof row.createdAt === 'number' ? row.createdAt : 0,
    updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : 0,
    deletedAt: typeof row.deletedAt === 'number' ? row.deletedAt : null,
  }
  if (!spec) {
    return {
      ...base,
      type: UNSUPPORTED_TYPE,
      // Keep the whole original row payload, including text, so nothing is lost.
      props: {
        originalType: rawType,
        originalProps: isRecord(row.props) ? row.props : {},
        originalText: row.text ?? [],
      },
      text: text.success ? normalizeRuns(text.data) : [],
    }
  }
  const dir = readDirection(row.dir)
  return {
    ...base,
    type: spec.type,
    props: parseProps(spec, row.props),
    text: spec.holdsText && text.success ? normalizeRuns(text.data) : [],
    ...(dir === undefined ? {} : { dir }),
  }
}

/** Convert a block to the row shape to store. Unsupported blocks restore their original type, props and text. */
export function serializeBlock(block: Block): Record<string, unknown> {
  if (block.type === UNSUPPORTED_TYPE) {
    return {
      ...block,
      type: block.props.originalType,
      props: block.props.originalProps,
      text: block.props.originalText,
    }
  }
  return { ...block }
}

export function toBlockMap(blocks: Iterable<Block>): Map<string, Block> {
  const map = new Map<string, Block>()
  for (const b of blocks) map.set(b.id, b)
  return map
}

/** Live (not deleted) children of `parentId`, in order. */
export function childrenOf(
  blocks: BlockMap,
  parentId: string | null,
  includeDeleted = false,
): Block[] {
  const out: Block[] = []
  for (const b of blocks.values()) {
    if (b.parentId === parentId && (includeDeleted || b.deletedAt === null)) out.push(b)
  }
  return sortSiblings(out)
}

export interface TreeNode {
  block: Block
  children: TreeNode[]
}

/** Nested view of the live tree under `rootId` (null = the whole page). */
export function buildTree(
  blocks: BlockMap,
  rootId: string | null = null,
  includeDeleted = false,
): TreeNode[] {
  const byParent = new Map<string | null, Block[]>()
  for (const b of blocks.values()) {
    if (!includeDeleted && b.deletedAt !== null) continue
    const list = byParent.get(b.parentId)
    if (list) list.push(b)
    else byParent.set(b.parentId, [b])
  }
  const seen = new Set<string>()
  const build = (parentId: string | null): TreeNode[] =>
    sortSiblings(byParent.get(parentId) ?? []).flatMap((block) => {
      if (seen.has(block.id)) return [] // a cycle would loop forever; integrity reports it separately
      seen.add(block.id)
      return [{ block, children: build(block.id) }]
    })
  return build(rootId)
}

/** All descendants of `id` (not including it), parents before children. */
export function descendantsOf(blocks: BlockMap, id: string, includeDeleted = true): Block[] {
  const out: Block[] = []
  const seen = new Set<string>([id])
  const stack = [id]
  while (stack.length > 0) {
    const current = stack.pop() as string
    for (const child of childrenOf(blocks, current, includeDeleted)) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      out.push(child)
      stack.push(child.id)
    }
  }
  return out
}

/** Depth of a block: 0 for top level. Returns -1 when the parent chain is broken or cyclic. */
export function depthOf(blocks: BlockMap, id: string): number {
  let depth = 0
  const seen = new Set<string>()
  let cur = blocks.get(id)
  while (cur && cur.parentId !== null) {
    if (seen.has(cur.id)) return -1
    seen.add(cur.id)
    const parent = blocks.get(cur.parentId)
    if (!parent) return -1
    depth += 1
    cur = parent
  }
  return cur ? depth : -1
}

/** Levels below `id`: 0 for a leaf. */
export function subtreeHeight(blocks: BlockMap, id: string): number {
  let height = 0
  const walk = (current: string, level: number, seen: Set<string>) => {
    height = Math.max(height, level)
    for (const child of childrenOf(blocks, current, true)) {
      if (!seen.has(child.id)) walk(child.id, level + 1, new Set([...seen, child.id]))
    }
  }
  walk(id, 0, new Set([id]))
  return height
}

// ─── Integrity (BLK-001.4) ──────────────────────────────────────────────────

export type IntegrityIssue =
  | { kind: 'missing-parent'; id: string; parentId: string }
  | { kind: 'cross-page-parent'; id: string; parentId: string }
  | { kind: 'cycle'; id: string }
  | { kind: 'duplicate-position'; parentId: string | null; position: string; ids: string[] }
  | { kind: 'invalid-position'; id: string }
  | { kind: 'child-not-allowed'; id: string; parentId: string; reason: string }
  | { kind: 'too-deep'; id: string; depth: number }

/**
 * Check a page's blocks for the invariants every operation maintains: parents exist
 * and are on the same page, no cycles, positions unique per parent, nesting rules and
 * the depth cap hold. Used by tests and by the doctor command.
 */
export function checkIntegrity(
  registry: BlockRegistry,
  blocks: BlockMap,
  maxDepth = DEFAULT_MAX_DEPTH,
): IntegrityIssue[] {
  const issues: IntegrityIssue[] = []
  const positions = new Map<string, string[]>()
  for (const b of blocks.values()) {
    if (b.position === '') issues.push({ kind: 'invalid-position', id: b.id })
    const key = `${b.parentId ?? ''}\u0000${b.position}`
    const list = positions.get(key)
    if (list) list.push(b.id)
    else positions.set(key, [b.id])
    if (b.parentId !== null) {
      const parent = blocks.get(b.parentId)
      if (!parent) {
        issues.push({ kind: 'missing-parent', id: b.id, parentId: b.parentId })
        continue
      }
      if (parent.pageId !== b.pageId)
        issues.push({ kind: 'cross-page-parent', id: b.id, parentId: b.parentId })
    }
    const depth = depthOf(blocks, b.id)
    if (depth === -1) {
      // Distinguish a real cycle from a missing parent already reported above.
      const seen = new Set<string>()
      let cur: Block | undefined = b
      while (cur && !seen.has(cur.id)) {
        seen.add(cur.id)
        cur = cur.parentId === null ? undefined : blocks.get(cur.parentId)
      }
      if (cur) issues.push({ kind: 'cycle', id: b.id })
      continue
    }
    if (b.parentId !== null) {
      const parent = blocks.get(b.parentId) as Block
      const check = registry.checkNest(parent.type, b.type, depth, maxDepth)
      if (!check.ok) {
        if (check.reason === 'too-deep') issues.push({ kind: 'too-deep', id: b.id, depth })
        else
          issues.push({
            kind: 'child-not-allowed',
            id: b.id,
            parentId: parent.id,
            reason: check.reason ?? '',
          })
      }
    } else if (depth >= Math.max(1, maxDepth)) {
      issues.push({ kind: 'too-deep', id: b.id, depth })
    }
  }
  for (const [key, ids] of positions) {
    if (ids.length > 1) {
      const [parentKey, position] = key.split('\u0000')
      issues.push({
        kind: 'duplicate-position',
        parentId: parentKey === '' ? null : parentKey,
        position,
        ids: ids.slice().sort(),
      })
    }
  }
  return issues
}

// ─── Operations ─────────────────────────────────────────────────────────────

export class BlockOpError extends Error {
  constructor(
    readonly code:
      | 'not-found'
      | 'cycle'
      | 'nest-denied'
      | 'too-deep'
      | 'exists'
      | 'wrong-page'
      | 'unknown-type'
      | 'locked',
    message: string,
  ) {
    super(message)
    this.name = 'BlockOpError'
  }
}

/** True when this block, or a block above it, carries the person's lock (DSG-15000). */
export function isProtected(blocks: BlockMap, id: string): boolean {
  const seen = new Set<string>()
  let cur = blocks.get(id)
  while (cur && !seen.has(cur.id)) {
    if (cur.props.locked === true) return true
    seen.add(cur.id)
    cur = cur.parentId !== null ? blocks.get(cur.parentId) : undefined
  }
  return false
}

/** True when a block above this one is locked, which the block's own lock flag does not count. */
function underLockedAncestor(blocks: BlockMap, id: string): boolean {
  const block = blocks.get(id)
  return block !== undefined && block.parentId !== null && isProtected(blocks, block.parentId)
}

/** A delete is refused for a protected block and for a block that holds a locked descendant. */
export function isDeleteBlocked(blocks: BlockMap, id: string): boolean {
  return (
    isProtected(blocks, id) || descendantsOf(blocks, id, false).some((d) => d.props.locked === true)
  )
}

function refuseLocked(): never {
  throw new BlockOpError('locked', 'This block is locked')
}

function must(blocks: BlockMap, id: string): Block {
  const b = blocks.get(id)
  if (!b) throw new BlockOpError('not-found', `block not found: ${id}`)
  return b
}

/**
 * Give `child` a position among `parentId`'s live children at `index`. When the new
 * key is too long (or neighbours tie), every sibling is renumbered in the same result
 * so the parent is rebalanced in one transaction (BLK-004.2).
 */
function place(
  blocks: Map<string, Block>,
  changed: Map<string, Block>,
  child: Block,
  parentId: string | null,
  index: number,
  now: number,
): Block {
  const siblings = childrenOf(blocks, parentId).filter((s) => s.id !== child.id)
  const { position, rebalance } = positionForIndex(siblings, index)
  if (!rebalance) {
    const moved = { ...child, parentId, position, updatedAt: now }
    blocks.set(moved.id, moved)
    changed.set(moved.id, moved)
    return moved
  }
  // Renumber: lay the siblings out with the new block at `index`, evenly spread.
  const order = siblings.slice()
  const at = Math.max(0, Math.min(index, order.length))
  order.splice(at, 0, child)
  const keys = rebalancedPositions(order.length)
  let result = child
  order.forEach((b, i) => {
    const next = {
      ...b,
      parentId: b.id === child.id ? parentId : b.parentId,
      position: keys[i],
      updatedAt: now,
    }
    blocks.set(next.id, next)
    changed.set(next.id, next)
    if (b.id === child.id) result = next
  })
  return result
}

export interface InsertInput {
  id: string
  pageId: string
  type: string
  parentId?: string | null
  index?: number
  props?: unknown
  text?: Runs
  now?: number
}

/** Insert a new block. Validates the type, nesting and depth. */
export function insertBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  input: InsertInput,
  maxDepth = DEFAULT_MAX_DEPTH,
): OpResult {
  const spec = registry.get(input.type)
  if (!spec) throw new BlockOpError('unknown-type', `unknown block type: ${input.type}`)
  if (blocks.has(input.id)) throw new BlockOpError('exists', `block already exists: ${input.id}`)
  const now = input.now ?? Date.now()
  const parentId = input.parentId ?? null
  let depth = 0
  if (parentId !== null) {
    const parent = must(blocks, parentId)
    if (isProtected(blocks, parentId)) refuseLocked()
    if (parent.pageId !== input.pageId)
      throw new BlockOpError('wrong-page', 'parent is on another page')
    depth = depthOf(blocks, parentId) + 1
    const check = registry.checkNest(parent.type, input.type, depth, maxDepth)
    if (!check.ok)
      throw new BlockOpError(
        check.reason === 'too-deep' ? 'too-deep' : 'nest-denied',
        `cannot nest ${input.type} under ${parent.type}: ${check.reason}`,
      )
  } else if (!registry.canNest(null, input.type, 0, maxDepth)) {
    throw new BlockOpError('too-deep', 'depth cap')
  }
  const next = new Map(blocks)
  const changed = new Map<string, Block>()
  const block: Block = {
    id: input.id,
    pageId: input.pageId,
    parentId,
    type: spec.type,
    props: parseProps(spec, input.props ?? {}),
    text: spec.holdsText ? normalizeRuns(input.text ?? []) : [],
    position: '',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }
  const index = input.index ?? childrenOf(blocks, parentId).length
  place(next, changed, block, parentId, index, now)
  return { blocks: next, changed: [...changed.values()] }
}

/**
 * Move a block (with its subtree) under `newParentId` at `index`. Rejects cycles,
 * nesting the parent does not allow, and trees that would exceed the depth cap.
 */
export function moveBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  id: string,
  newParentId: string | null,
  index: number,
  opts: { maxDepth?: number; now?: number } = {},
): OpResult {
  const maxDepth = opts.maxDepth ?? DEFAULT_MAX_DEPTH
  const now = opts.now ?? Date.now()
  const block = must(blocks, id)
  if (isProtected(blocks, id)) refuseLocked()
  let newDepth = 0
  if (newParentId !== null) {
    const parent = must(blocks, newParentId)
    if (isProtected(blocks, newParentId)) refuseLocked()
    if (parent.pageId !== block.pageId)
      throw new BlockOpError('wrong-page', 'parent is on another page')
    if (newParentId === id || descendantsOf(blocks, id).some((d) => d.id === newParentId)) {
      throw new BlockOpError('cycle', 'cannot move a block into its own subtree')
    }
    newDepth = depthOf(blocks, newParentId) + 1
    const check = registry.checkNest(parent.type, block.type, newDepth, maxDepth)
    if (!check.ok)
      throw new BlockOpError(
        check.reason === 'too-deep' ? 'too-deep' : 'nest-denied',
        `cannot nest ${block.type} under ${parent.type}: ${check.reason}`,
      )
  }
  if (newDepth + subtreeHeight(blocks, id) >= clampDepth(maxDepth)) {
    throw new BlockOpError('too-deep', 'moving the subtree would exceed the depth cap')
  }
  const next = new Map(blocks)
  const changed = new Map<string, Block>()
  place(next, changed, block, newParentId, index, now)
  return { blocks: next, changed: [...changed.values()] }
}

/** The configurable depth cap is clamped to 6..12 like the registry does. */
function clampDepth(maxDepth: number): number {
  return Math.max(MIN_MAX_DEPTH, Math.min(maxDepth, DEFAULT_MAX_DEPTH))
}

/**
 * Tab: make the block the last child of the sibling just above it, if that sibling
 * can hold it. Returns null when there is nothing to indent under (first block, or
 * the sibling does not allow it), so the editor can show its hint (BLK-006.2).
 */
export function indentBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  id: string,
  opts: { maxDepth?: number; now?: number } = {},
): OpResult | null {
  const block = must(blocks, id)
  const siblings = childrenOf(blocks, block.parentId)
  const i = siblings.findIndex((s) => s.id === id)
  if (i <= 0) return null
  const target = siblings[i - 1]
  try {
    return moveBlock(registry, blocks, id, target.id, childrenOf(blocks, target.id).length, opts)
  } catch (e) {
    if (e instanceof BlockOpError) return null
    throw e
  }
}

/** Shift+Tab: lift the block out one level, right after its parent. Null at top level. */
export function outdentBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  id: string,
  opts: { maxDepth?: number; now?: number } = {},
): OpResult | null {
  const block = must(blocks, id)
  if (block.parentId === null) return null
  const parent = must(blocks, block.parentId)
  const uncles = childrenOf(blocks, parent.parentId)
  const at = uncles.findIndex((s) => s.id === parent.id) + 1
  try {
    return moveBlock(registry, blocks, id, parent.parentId, at, opts)
  } catch (e) {
    if (e instanceof BlockOpError) return null
    throw e
  }
}

/** Change a block's text and/or props. The id, parent and position never change. */
export function updateBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  id: string,
  patch: { text?: Runs; props?: unknown; dir?: 'auto' | 'ltr' | 'rtl' },
  now: number = Date.now(),
): OpResult {
  const block = must(blocks, id)
  // The lock flag alone may change on a locked block (a bare unlock). Anything else is refused.
  const lockOnly =
    patch.text === undefined &&
    isRecord(patch.props) &&
    Object.keys(patch.props).length === 1 &&
    'locked' in patch.props
  if (lockOnly ? underLockedAncestor(blocks, id) : isProtected(blocks, id)) refuseLocked()
  const spec = registry.get(block.type)
  const next = new Map(blocks)
  const updated: Block = { ...block, updatedAt: now }
  if (patch.text !== undefined && spec?.holdsText) updated.text = normalizeRuns(patch.text)
  if (patch.props !== undefined && spec)
    updated.props = parseProps(spec, {
      ...block.props,
      ...(isRecord(patch.props) ? patch.props : {}),
    })
  if (patch.dir !== undefined) updated.dir = patch.dir
  next.set(id, updated)
  return { blocks: next, changed: [updated] }
}

/**
 * Turn a block into another type, keeping its id, text, position and children
 * (BLK-002: converting a paragraph to a heading keeps its id). Props not valid for
 * the new type are dropped. Children the new type cannot hold are rejected.
 */
export function convertBlock(
  registry: BlockRegistry,
  blocks: BlockMap,
  id: string,
  type: string,
  props?: unknown,
  now: number = Date.now(),
): OpResult {
  const block = must(blocks, id)
  if (isProtected(blocks, id)) refuseLocked()
  const spec = registry.get(type)
  if (!spec) throw new BlockOpError('unknown-type', `unknown block type: ${type}`)
  const kids = childrenOf(blocks, id, true)
  if (kids.length > 0 && !spec.allowsChildren)
    throw new BlockOpError('nest-denied', `${type} cannot hold children`)
  for (const k of kids) {
    if (!registry.canNest(type, k.type, depthOf(blocks, id) + 1))
      throw new BlockOpError('nest-denied', `${type} cannot hold ${k.type}`)
  }
  if (block.parentId !== null) {
    const parent = must(blocks, block.parentId)
    if (!registry.canNest(parent.type, type, depthOf(blocks, id)))
      throw new BlockOpError('nest-denied', `${parent.type} cannot hold ${type}`)
  }
  const next = new Map(blocks)
  const updated: Block = {
    ...block,
    type,
    props: parseProps(spec, props ?? {}),
    text: spec.holdsText ? block.text : [],
    updatedAt: now,
  }
  next.set(id, updated)
  return { blocks: next, changed: [updated] }
}

/**
 * Soft delete a block and its subtree with one shared `deletedAt` (BLK-007), so a
 * restore can bring back exactly what this delete removed and not children deleted
 * earlier on their own.
 */
export function deleteBlock(blocks: BlockMap, id: string, now: number = Date.now()): OpResult {
  const block = must(blocks, id)
  if (isDeleteBlocked(blocks, id)) refuseLocked()
  const next = new Map(blocks)
  const changed: Block[] = []
  for (const b of [block, ...descendantsOf(blocks, id, false)]) {
    const gone: Block = { ...b, deletedAt: now, updatedAt: now }
    next.set(b.id, gone)
    changed.push(gone)
  }
  return { blocks: next, changed }
}

/**
 * Restore a soft deleted block together with the descendants removed by the same
 * delete (same `deletedAt`), in their old order. If its parent is gone or still deleted
 * by an earlier action, it comes back at the top level, after the last block.
 */
export function restoreBlock(blocks: BlockMap, id: string, now: number = Date.now()): OpResult {
  const block = must(blocks, id)
  if (block.deletedAt === null) return { blocks: new Map(blocks), changed: [] }
  const stamp = block.deletedAt
  const next = new Map(blocks)
  const changed: Block[] = []
  let root: Block = { ...block, deletedAt: null, updatedAt: now }
  const parent = block.parentId !== null ? blocks.get(block.parentId) : undefined
  if (block.parentId !== null && (!parent || parent.deletedAt !== null)) {
    const top = childrenOf(next, null)
    root = {
      ...root,
      parentId: null,
      position: between(top.length > 0 ? top[top.length - 1].position : null, null),
    }
  }
  next.set(root.id, root)
  changed.push(root)
  for (const d of descendantsOf(blocks, id, true)) {
    if (d.deletedAt === stamp) {
      const back: Block = { ...d, deletedAt: null, updatedAt: now }
      next.set(d.id, back)
      changed.push(back)
    }
  }
  return { blocks: next, changed }
}

/** Hard delete: drop soft deleted blocks older than `olderThan` (the trash window), whole subtrees only. */
export function purgeDeleted(
  blocks: BlockMap,
  olderThan: number,
): { blocks: Map<string, Block>; removed: string[] } {
  const next = new Map(blocks)
  const removed: string[] = []
  for (const b of blocks.values()) {
    if (b.deletedAt !== null && b.deletedAt < olderThan) {
      next.delete(b.id)
      removed.push(b.id)
    }
  }
  return { blocks: next, removed }
}

/** Flatten a tree of live blocks to plain text, depth first, one line per block (search, previews). */
export function treeToPlainText(
  registry: BlockRegistry,
  blocks: BlockMap,
  plain: (runs: Runs) => string,
): string {
  const lines: string[] = []
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      const spec = registry.get(n.block.type)
      const line = spec?.toPlainText ? spec.toPlainText(n.block) : plain(n.block.text)
      if (line) lines.push(line)
      walk(n.children)
    }
  }
  walk(buildTree(blocks))
  return lines.join('\n')
}

export { compareSiblings }
