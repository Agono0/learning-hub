/**
 * A page-level client session over /api/collab/ops (COL-004, COL-005 wiring). Core's `CollabSession`
 * owns the ordering rules; this file supplies a session bound to the page's transport and a replica
 * id. It renders nothing and owns no UI state, so it is safe to open from a worker or a test.
 *
 * The transport and the replica id live in `components/collab/collab-client`, and this module
 * re-exports them rather than keeping a second copy: the route's read and append shapes are defined
 * once, so the editor, the status surfaces and this entry cannot drift apart.
 */
import { CollabSession, type Op, type SessionTransport } from '@learning-hub/core/collab-merge'
import { newReplicaId, opsTransport } from '@/components/collab/collab-client'

export { newReplicaId, opsTransport }
export type { SessionTransport }

/** The ops route's read answer, as it returns it. */
export interface OpsPage {
  ok: true
  ops: { seq: number; replica: string; op: Op }[]
  lastSeq: number
  nextAfter: number
  hasMore: boolean
}

/** The ops route's append answer. */
export interface OpsAppendResult {
  ok: true
  inserted: number
  lastSeq: number
}

/** A session for one page, bound to this browser's transport and a replica id. */
export function openPageSession(options: {
  workspaceId: string
  pageId: string
  replica?: string
  seed?: { after: number; ops: readonly Op[] }
}): CollabSession {
  const replica = options.replica ?? newReplicaId()
  return new CollabSession(
    replica,
    opsTransport(options.workspaceId, options.pageId, replica),
    options.seed,
  )
}
