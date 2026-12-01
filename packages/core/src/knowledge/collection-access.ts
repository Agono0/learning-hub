/**
 * What a person may see inside a collection (spec 05.39 KNW-521 and KNW-522).
 *
 * A list role is a role on the LIST: view or edit its membership and order.
 * It never grants access to a note (KNW-522 rule 1), so every surface filters
 * the items through the reader's own access and shows the rest as one count
 * with no titles (rule 1 and rule 7). A trashed note stays listed, dimmed,
 * with a restore hint for people who can restore it (rule 2). A purged note is
 * removed from the list only when the owner runs cleanup, because cleanup is
 * manual (rule 6); until then it reads as removed.
 */

export type ItemState = 'readable' | 'trashed' | 'unreadable' | 'removed'

export interface AccessibleNote {
  id: string
  title: string
  /** Set when the note is in the trash. */
  trashedAt?: string | number | null
}

export interface CollectionItemView<T> {
  item: T
  noteId: string
  state: ItemState
  /** Title only when the reader can read the note (rule 7: no title leaks). */
  title: string | null
}

export interface CollectionItemPartition<T> {
  /** Everything the reader sees, in list order: readable rows and dimmed trash. */
  visible: CollectionItemView<T>[]
  /** Notes the reader cannot read, counted as one line (rule 1). */
  hiddenCount: number
  /** Items whose note no longer exists at all; only the owner's cleanup removes them (rule 6). */
  removed: CollectionItemView<T>[]
}

export interface PartitionInput<T> {
  items: readonly T[]
  /** The reader's own accessible notes, by id. */
  readable: ReadonlyMap<string, AccessibleNote>
  /**
   * Note ids that no longer exist at all (purged), as the owner's own store
   * reports them. An id that is neither readable nor purged is a note that
   * exists but is outside this reader's access, so it is hidden and counted.
   */
  purgedIds?: ReadonlySet<string>
}

/**
 * Split items into what this reader sees, what stays hidden and what is gone.
 * A note id outside the reader's accessible set is never titled.
 */
export function partitionCollectionItems<T extends { noteId: string }>(
  input: PartitionInput<T>,
): CollectionItemPartition<T> {
  const { items, readable, purgedIds } = input
  const visible: CollectionItemView<T>[] = []
  const removed: CollectionItemView<T>[] = []
  let hiddenCount = 0
  for (const item of items) {
    if (purgedIds?.has(item.noteId)) {
      removed.push({ item, noteId: item.noteId, state: 'removed', title: null })
      continue
    }
    const note = readable.get(item.noteId)
    if (!note) {
      hiddenCount += 1
      continue
    }
    visible.push({
      item,
      noteId: item.noteId,
      state: note.trashedAt ? 'trashed' : 'readable',
      title: note.title,
    })
  }
  return { visible, hiddenCount, removed }
}

/** KNW-523 rule 4: at most three chips, then a count of the rest. */
export function collectionChips(
  names: readonly string[],
  limit = 3,
): { shown: string[]; more: number } {
  return { shown: names.slice(0, limit), more: Math.max(0, names.length - limit) }
}
