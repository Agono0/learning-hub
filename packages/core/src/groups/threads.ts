/**
 * Replies inside a room (spec SOC-1702). A thread is one level deep: a reply to a reply attaches to
 * the same parent. The room shows the parent's first line as a quote, a deleted parent leaves the
 * replies with a marker, and the reply count is recomputed from rows rather than cached.
 */
export interface ThreadMessage {
  id: string
  parentId: string | null
  body: string
  createdAt: number
  deleted?: boolean
}

/** Where a reply attaches: always the thread's root, so the depth stays at one. */
export function attachTo(messages: Map<string, ThreadMessage>, parentId: string): string {
  const parent = messages.get(parentId)
  return parent?.parentId ?? parentId
}

/** The room view quotes the parent's first line, so context shows without opening the thread. */
export function quoteLine(body: string): string {
  return body.split('\n')[0]!.slice(0, 120)
}

/** The thread view: the parent, then replies in time order. */
export function threadOrder(parent: ThreadMessage, replies: ThreadMessage[]): ThreadMessage[] {
  return [parent, ...[...replies].sort((a, b) => a.createdAt - b.createdAt)]
}

/** The reply count is exact because it comes from the rows, never from a counter that drifts. */
export function replyCount(replies: ThreadMessage[]): number {
  return replies.length
}

/** A deleted parent keeps its row and shows a deleted marker; its replies stay. */
export function parentView(parent: ThreadMessage): 'deleted' | 'shown' {
  return parent.deleted ? 'deleted' : 'shown'
}
