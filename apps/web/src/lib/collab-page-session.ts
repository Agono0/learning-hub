/**
 * A page-level client session over /api/collab/ops (COL-004, COL-005 wiring). Core's `CollabSession`
 * owns the ordering rules; this file supplies the HTTP transport and a replica id. It renders
 * nothing and owns no UI state, so it is safe to open from the editor, a worker or a test.
 */
import { CollabSession, type Op, type SessionTransport } from '@learning-hub/core/collab-merge'
import { apiGet, apiSend } from '@/lib/transport'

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

/** One id per tab: not a secret, and not a proof of who the person is. */
export function newReplicaId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * The HTTP transport for one page. Push and pull both go through the shared transport seam, so the
 * browser and the Tauri worker take the same path. The route never merges; it only appends and
 * returns ops in arrival order, which is what `CollabSession` expects.
 */
export function opsTransport(
  workspaceId: string,
  pageId: string,
  replica: string,
): SessionTransport {
  const base = `/api/collab/ops?workspaceId=${encodeURIComponent(workspaceId)}`
  return {
    async push(ops) {
      await apiSend<OpsAppendResult>(base, 'POST', { pageId, replica, ops })
    },
    async pull(after) {
      const page = await apiGet<OpsPage>(
        `${base}&pageId=${encodeURIComponent(pageId)}&after=${after}`,
      )
      return {
        ops: page.ops.map(({ seq, op }) => ({ seq, op })),
        nextAfter: page.nextAfter,
        hasMore: page.hasMore,
      }
    },
  }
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
