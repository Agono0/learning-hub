/**
 * Page history snapshots (bundle 6a). Pure: no storage, no clock, no workspace imports.
 *
 * A snapshot is either FULL (every block of the page, soft-deleted ones included) or a DELTA (the
 * blocks that are new or different since the previous stored snapshot, plus the ids that vanished).
 * Version 1 and every 50th version are full. A block is "the same" when its stable fields match;
 * createdAt and updatedAt are ignored, because a Markdown save stamps every block with a fresh
 * updatedAt even when nothing changed.
 */
import { compareSiblings } from '../blocks/order'

/** One serialized block as `serializeBlock` writes it. Only `id` is required here. */
export type StoredBlock = Record<string, unknown> & { id: string }

/** The page fields a snapshot keeps next to the body. */
export interface SnapshotPageProps {
  title: string
  icon: string | null
  cover: Record<string, unknown> | null
  properties: Record<string, unknown>
}

export type SnapshotKind = 'full' | 'delta'
export type SnapshotReason = 'save' | 'restore' | 'baseline'

export interface SnapshotPayload {
  kind: SnapshotKind
  blocks: StoredBlock[]
  removedIds: string[]
}

export type HistoryErrorCode =
  'not_found' | 'invalid_version' | 'invalid_name' | 'pin_limit' | 'unreadable' | 'unrepairable'

export class HistoryError extends Error {
  constructor(
    readonly code: HistoryErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'HistoryError'
  }
}

/** A save within this window of the latest plain save replaces that snapshot instead of adding one. */
export const COLLAPSE_MS = 60_000
/** Version 1 and every FULL_EVERY-th version store the whole body. */
export const FULL_EVERY = 50

export function isFullVersion(version: number): boolean {
  return version === 1 || version % FULL_EVERY === 0
}

/** JSON with sorted object keys, so equal values always give equal text. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record)
      .filter((k) => record[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

function cyrb53(text: string, seed: number): number {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

/** A 28 character change detector for integrity and no-op checks. It is not a security hash. */
export function hashText(text: string): string {
  return (
    cyrb53(text, 0).toString(16).padStart(14, '0') + cyrb53(text, 1).toString(16).padStart(14, '0')
  )
}

/** The fields that make two blocks "the same". createdAt, updatedAt and pageId are left out. */
export function stableBlock(block: StoredBlock): Record<string, unknown> {
  return {
    id: block.id,
    parentId: block.parentId ?? null,
    type: block.type ?? '',
    props: block.props ?? {},
    text: block.text ?? [],
    position: block.position ?? '',
    deletedAt: block.deletedAt ?? null,
  }
}

export function blockHash(block: StoredBlock): string {
  return hashText(stableStringify(stableBlock(block)))
}

/** Hash of a whole version: its blocks (stable fields) and its page fields. Ignores timestamps. */
export function contentHash(blocks: readonly StoredBlock[], props: SnapshotPageProps): string {
  const entries = blocks
    .map((b) => [b.id, blockHash(b)] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return hashText(stableStringify({ blocks: entries, props }))
}

/** Hash of the stored bytes, kept to notice a damaged row. */
export function payloadChecksum(
  blocksJson: string,
  removedIdsJson: string,
  propsJson: string,
): string {
  return hashText(`${blocksJson}\n${removedIdsJson}\n${propsJson}`)
}

/** Encode `next` as a full or delta snapshot of `version`, relative to `prev` (null forces full). */
export function encodeSnapshot(
  prev: readonly StoredBlock[] | null,
  next: readonly StoredBlock[],
  version: number,
): SnapshotPayload {
  if (prev === null || isFullVersion(version))
    return { kind: 'full', blocks: next.map((b) => ({ ...b })), removedIds: [] }
  const before = new Map(prev.map((b) => [b.id, blockHash(b)]))
  const ids = new Set(next.map((b) => b.id))
  return {
    kind: 'delta',
    blocks: next.filter((b) => before.get(b.id) !== blockHash(b)).map((b) => ({ ...b })),
    removedIds: prev.filter((b) => !ids.has(b.id)).map((b) => b.id),
  }
}

/** Apply one snapshot to a state. A delta needs a state to start from. */
export function applySnapshot(
  state: ReadonlyMap<string, StoredBlock> | null,
  snapshot: SnapshotPayload,
): Map<string, StoredBlock> {
  if (snapshot.kind === 'full') return new Map(snapshot.blocks.map((b) => [b.id, b]))
  if (state === null)
    throw new HistoryError('unreadable', 'A delta snapshot has no base to apply to')
  const next = new Map(state)
  for (const id of snapshot.removedIds) next.delete(id)
  for (const block of snapshot.blocks) next.set(block.id, block)
  return next
}

/** Parent before child, siblings by position then id; blocks with a missing parent go last. */
export function documentOrder(blocks: Iterable<StoredBlock>): StoredBlock[] {
  const all = [...blocks]
  const byParent = new Map<string | null, StoredBlock[]>()
  const ids = new Set(all.map((b) => b.id))
  for (const block of all) {
    const parent =
      typeof block.parentId === 'string' && ids.has(block.parentId) ? block.parentId : null
    const list = byParent.get(parent) ?? []
    list.push(block)
    byParent.set(parent, list)
  }
  const out: StoredBlock[] = []
  const seen = new Set<string>()
  const walk = (parent: string | null) => {
    const siblings = (byParent.get(parent) ?? [])
      .slice()
      .sort((a, b) =>
        compareSiblings(
          { id: a.id, position: String(a.position ?? '') },
          { id: b.id, position: String(b.position ?? '') },
        ),
      )
    for (const block of siblings) {
      if (seen.has(block.id)) continue
      seen.add(block.id)
      out.push(block)
      walk(block.id)
    }
  }
  walk(null)
  for (const block of all) if (!seen.has(block.id)) out.push(block)
  return out
}

/** Rebuild a version from its chain: a full snapshot first, then every later snapshot in order. */
export function reconstruct(chain: readonly SnapshotPayload[]): StoredBlock[] {
  if (chain.length === 0 || chain[0].kind !== 'full')
    throw new HistoryError('unreadable', 'A snapshot chain must start with a full snapshot')
  let state: Map<string, StoredBlock> | null = null
  for (const snapshot of chain) state = applySnapshot(state, snapshot)
  return documentOrder(state!.values())
}

export type SnapshotDecision = 'none' | 'new' | 'replace'

/**
 * What a save should do, given the latest stored snapshot. Same content: nothing. A baseline, a
 * restore or a pinned snapshot is never replaced. Otherwise a save inside the collapse window
 * replaces the latest snapshot in place.
 */
export function shouldSnapshot(input: {
  latest: { createdAt: number; reason: SnapshotReason; pinned: boolean; contentHash: string } | null
  now: number
  contentHash: string
}): SnapshotDecision {
  const { latest } = input
  if (latest === null) return 'new'
  if (latest.contentHash === input.contentHash) return 'none'
  if (latest.pinned || latest.reason !== 'save') return 'new'
  return input.now - latest.createdAt < COLLAPSE_MS ? 'replace' : 'new'
}
