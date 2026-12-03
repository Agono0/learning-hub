/**
 * FRG-007: where a fragment is used, and what deleting it means.
 *
 * A fragment used in notes asks first, because deleting it changes a library the
 * person built and cannot be undone by reading the note again. An unused one
 * deletes at once with a short undo. In both cases the text already inserted in
 * notes is untouched: a note holds a copy, and a fragment going away is not a
 * reason for a note to lose a paragraph (FRG-008 rule 5).
 */
import {
  FRAGMENT_UNDO_SECONDS,
  fragmentError,
  isDeleted,
  type Fragment,
  type FragmentResult,
} from './types'

/** The little a note has to expose for usage counting. */
export interface NoteRef {
  id: string
  title: string
  /** Fragment ids this note was built from, oldest first. */
  fragmentIds?: string[]
  /** Notes written before the ids were recorded: the excerpt itself. */
  text?: string
}

export interface UsageEntry {
  noteId: string
  noteTitle: string
}

export interface FragmentUsage {
  count: number
  notes: UsageEntry[]
}

export function fragmentUsage(fragmentId: string, notes: NoteRef[]): FragmentUsage {
  const entries: UsageEntry[] = []
  for (const note of notes) {
    const byId = note.fragmentIds?.includes(fragmentId) ?? false
    if (byId) entries.push({ noteId: note.id, noteTitle: note.title })
  }
  return { count: entries.length, notes: entries }
}

export interface DeletePlan {
  /** True when the fragment is in use and the dialog must come first. */
  needsConfirm: boolean
  /** Message key for the dialog or the toast. */
  messageKey: 'fragments.delete.confirmUsed' | 'fragments.delete.done'
  messageParams: { count: number }
  /** Seconds the undo is offered for; 0 while a confirmation is still needed. */
  undoSeconds: number
  /** FRG-007 rule 1: the notes to list in the dialog, each one a jump target. */
  notes: UsageEntry[]
}

export function planDelete(usage: FragmentUsage): DeletePlan {
  if (usage.count > 0) {
    return {
      needsConfirm: true,
      messageKey: 'fragments.delete.confirmUsed',
      messageParams: { count: usage.count },
      undoSeconds: 0,
      notes: usage.notes,
    }
  }
  return {
    needsConfirm: false,
    messageKey: 'fragments.delete.done',
    messageParams: { count: 0 },
    undoSeconds: FRAGMENT_UNDO_SECONDS,
    notes: [],
  }
}

/**
 * Delete a fragment: a tombstone with the delete time, so the delete reaches the
 * other devices (FRG-006 rule 4). The plan says whether the dialog comes first.
 */
export function deleteFragment(
  fragments: Fragment[],
  fragmentId: string,
  usage: FragmentUsage,
  now: Date,
): FragmentResult<{ fragments: Fragment[]; plan: DeletePlan }> {
  const index = fragments.findIndex((f) => f.id === fragmentId)
  if (index < 0) return fragmentError('missing_fragment')
  const at = now.toISOString()
  const next = fragments.map((f, i) => (i === index ? { ...f, deletedAt: at, updatedAt: at } : f))
  return { ok: true, fragments: next, plan: planDelete(usage) }
}

/** Undo within the window: the tombstone is cleared and the fragment comes back. */
export function undoDelete(
  fragments: Fragment[],
  fragmentId: string,
): FragmentResult<{ fragments: Fragment[] }> {
  const index = fragments.findIndex((f) => f.id === fragmentId)
  if (index < 0) return fragmentError('missing_fragment')
  if (!isDeleted(fragments[index]!)) return fragmentError('missing_fragment')
  return {
    ok: true,
    fragments: fragments.map((f, i) => (i === index ? { ...f, deletedAt: null } : f)),
  }
}
