/**
 * Compare two versions of a page by block id (never by content). A block with a new id is one
 * removed plus one added, so a Markdown save that edits a paragraph reads that way.
 */
import { toPlainText } from '../blocks/text'
import { documentOrder, stableStringify, type StoredBlock } from './snapshots'

export interface DiffEntry {
  id: string
  type: string
  /** Plain text of the block in the older version (absent for an added block). */
  before?: string
  /** Plain text of the block in the newer version (absent for a removed block). */
  after?: string
}

export interface VersionDiff {
  added: DiffEntry[]
  removed: DiffEntry[]
  /** Same id, different parent or position. */
  moved: DiffEntry[]
  /** Same id, different type, props or text. A block can be both moved and changed. */
  changed: DiffEntry[]
  unchanged: number
}

const PREVIEW_CHARS = 200

function preview(block: StoredBlock): string {
  const text = Array.isArray(block.text) ? toPlainText(block.text as never) : ''
  return text.length > PREVIEW_CHARS ? `${text.slice(0, PREVIEW_CHARS)}...` : text
}

function live(blocks: readonly StoredBlock[]): StoredBlock[] {
  return documentOrder(blocks.filter((b) => (b.deletedAt ?? null) === null))
}

export function diffVersions(
  older: readonly StoredBlock[],
  newer: readonly StoredBlock[],
): VersionDiff {
  const a = live(older)
  const b = live(newer)
  const before = new Map(a.map((x) => [x.id, x]))
  const after = new Map(b.map((x) => [x.id, x]))
  const diff: VersionDiff = { added: [], removed: [], moved: [], changed: [], unchanged: 0 }
  for (const block of b) {
    const old = before.get(block.id)
    if (!old) {
      diff.added.push({ id: block.id, type: String(block.type ?? ''), after: preview(block) })
      continue
    }
    const content = (x: StoredBlock) =>
      stableStringify({ type: x.type ?? '', props: x.props ?? {}, text: x.text ?? [] })
    const moved =
      (old.parentId ?? null) !== (block.parentId ?? null) ||
      (old.position ?? '') !== (block.position ?? '')
    const changed = content(old) !== content(block)
    const entry = {
      id: block.id,
      type: String(block.type ?? ''),
      before: preview(old),
      after: preview(block),
    }
    if (moved) diff.moved.push(entry)
    if (changed) diff.changed.push(entry)
    if (!moved && !changed) diff.unchanged++
  }
  for (const block of a)
    if (!after.has(block.id))
      diff.removed.push({ id: block.id, type: String(block.type ?? ''), before: preview(block) })
  return diff
}
