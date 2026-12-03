/**
 * Replicated growable array. Each element has a unique id (Lamport counter plus replica id). An insert
 * names the element it goes after; concurrent inserts after the same element order by id, higher
 * first, so every replica builds the same sequence. A delete is a tombstone, so an insert that names a
 * deleted element still has somewhere to attach.
 */
export interface ElemId {
  c: number
  r: string
}

export const idKey = (id: ElemId): string => `${id.c}@${id.r}`

/** Total order on ids: counter first, then replica id. */
export function compareIds(a: ElemId, b: ElemId): number {
  return a.c !== b.c ? a.c - b.c : a.r < b.r ? -1 : a.r > b.r ? 1 : 0
}

interface Node<T> {
  id: ElemId
  value: T
  deleted: boolean
  next: Node<T> | null
}

export class Rga<T> {
  private head: Node<T> | null = null
  private readonly byKey = new Map<string, Node<T>>()

  has(id: ElemId): boolean {
    return this.byKey.has(idKey(id))
  }

  isDeleted(id: ElemId): boolean {
    return this.byKey.get(idKey(id))?.deleted ?? false
  }

  /** Insert `value` with `id` after `after` (null is the start). Returns false when `after` is unknown or `id` exists. */
  insert(id: ElemId, after: ElemId | null, value: T): boolean {
    const key = idKey(id)
    if (this.byKey.has(key)) return false
    const node: Node<T> = { id, value, deleted: false, next: null }
    let prev: Node<T> | null = null
    if (after) {
      prev = this.byKey.get(idKey(after)) ?? null
      if (!prev) return false
    }
    // Skip nodes inserted concurrently after the same element with a higher id.
    let cursor = prev ? prev.next : this.head
    while (cursor && compareIds(cursor.id, id) > 0) {
      prev = cursor
      cursor = cursor.next
    }
    node.next = cursor
    if (prev) prev.next = node
    else this.head = node
    this.byKey.set(key, node)
    return true
  }

  /** Tombstone an element. Returns false when it is unknown; deleting twice is fine. */
  delete(id: ElemId): boolean {
    const node = this.byKey.get(idKey(id))
    if (!node) return false
    node.deleted = true
    return true
  }

  /** Live elements in order. */
  toArray(): { id: ElemId; value: T }[] {
    const out: { id: ElemId; value: T }[] = []
    for (let n = this.head; n; n = n.next) if (!n.deleted) out.push({ id: n.id, value: n.value })
    return out
  }

  /** Id of the live element at visible `index`, or null. */
  idAt(index: number): ElemId | null {
    let i = 0
    for (let n = this.head; n; n = n.next) {
      if (n.deleted) continue
      if (i === index) return n.id
      i += 1
    }
    return null
  }

  get size(): number {
    return this.byKey.size
  }
}
