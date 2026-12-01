/**
 * Comment threads on a shared reading (spec 18/22 ARV-005).
 *
 * A thread hangs off an annotation and exists only on a document that is shared with named people; a private
 * document has none, and the module refuses to build one rather than leaving the caller to remember. Replies are
 * plain text with a length cap, carry the author and the time, and say when they were edited.
 *
 * Deleting a reply that others replied after leaves a placeholder, because a thread with a hole in it reads as if
 * the conversation skipped. Only the author and the document owner can delete. When a person's access is removed,
 * their future replies stop being shown and the ones already written stay, because the thread happened.
 */

export const REPLY_MAX = 2000

export interface Reply {
  id: string
  annotationId: string
  authorId: string
  authorName: string
  text: string
  createdAt: string
  editedAt: string | null
  deletedAt: string | null
}

/** Threads exist only where the document is shared. */
export function threadsAvailable(shared: boolean): boolean {
  return shared
}

export type AddResult =
  | { ok: true; replies: Reply[]; reply: Reply }
  | { ok: false; reason: 'private' | 'empty' | 'too-long' }

export function addReply(
  replies: readonly Reply[],
  input: {
    id: string
    annotationId: string
    authorId: string
    authorName: string
    text: string
    createdAt: string
    shared: boolean
  },
): AddResult {
  if (!threadsAvailable(input.shared)) return { ok: false, reason: 'private' }
  const text = input.text.trim()
  if (text === '') return { ok: false, reason: 'empty' }
  if (text.length > REPLY_MAX) return { ok: false, reason: 'too-long' }
  const reply: Reply = {
    id: input.id,
    annotationId: input.annotationId,
    authorId: input.authorId,
    authorName: input.authorName,
    text,
    createdAt: input.createdAt,
    editedAt: null,
    deletedAt: null,
  }
  return { ok: true, replies: [...replies, reply], reply }
}

export function editReply(
  replies: readonly Reply[],
  id: string,
  text: string,
  editedAt: string,
): Reply[] {
  const next = text.trim()
  if (next === '' || next.length > REPLY_MAX) return [...replies]
  return replies.map((r) =>
    r.id === id && r.deletedAt === null ? { ...r, text: next, editedAt } : r,
  )
}

export function canDelete(reply: Reply, actorId: string, documentOwnerId: string): boolean {
  return reply.authorId === actorId || documentOwnerId === actorId
}

export type DeleteResult =
  { ok: true; replies: Reply[]; placeholder: boolean } | { ok: false; reason: 'not-allowed' }

/** A reply others answered after leaves a placeholder; the last one simply goes. */
export function deleteReply(
  replies: readonly Reply[],
  id: string,
  opts: { actorId: string; documentOwnerId: string; at: string },
): DeleteResult {
  const target = replies.find((r) => r.id === id)
  if (target === undefined) return { ok: true, replies: [...replies], placeholder: false }
  if (!canDelete(target, opts.actorId, opts.documentOwnerId))
    return { ok: false, reason: 'not-allowed' }
  const later = replies.some(
    (r) =>
      r.annotationId === target.annotationId &&
      r.createdAt > target.createdAt &&
      r.deletedAt === null,
  )
  const next = later
    ? replies.map((r) => (r.id === id ? { ...r, deletedAt: opts.at, text: '' } : r))
    : replies.filter((r) => r.id !== id)
  return { ok: true, replies: next, placeholder: later }
}

/** A person whose access was removed stops being shown from that moment; what they wrote before stays. */
export function visibleReplies(
  replies: readonly Reply[],
  revoked: readonly { authorId: string; since: string }[],
): Reply[] {
  const cut = new Map(revoked.map((r) => [r.authorId, r.since]))
  return replies.filter((r) => {
    const since = cut.get(r.authorId)
    return since === undefined || r.createdAt < since
  })
}
