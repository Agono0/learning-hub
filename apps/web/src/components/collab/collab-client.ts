/** Fetch side of live editing (spec 09 COL-001): the op transport, the switch and the seed. */
import type { Op, PulledOps, SessionTransport } from '@learning-hub/core/collab-merge'
import { apiGet, apiSend } from '@/lib/transport'

const q = (workspaceId: string) => `workspaceId=${encodeURIComponent(workspaceId)}`

export interface LiveStatus {
  live: boolean
}

export function fetchLive(workspaceId: string): Promise<LiveStatus> {
  return apiGet<LiveStatus>(`/api/collab/live?${q(workspaceId)}`)
}

export function putLive(workspaceId: string, live: boolean): Promise<LiveStatus> {
  return apiSend<LiveStatus>(`/api/collab/live?${q(workspaceId)}`, 'PUT', { live })
}

/** Seed the page once. A page that is already seeded answers `seeded: false`, which is fine. */
export function seedPage(workspaceId: string, pageId: string) {
  return apiSend<{ seeded: boolean; lastSeq: number }>(
    `/api/collab/seed?${q(workspaceId)}`,
    'POST',
    { pageId },
  )
}

export function opsTransport(
  workspaceId: string,
  pageId: string,
  replica: string,
): SessionTransport {
  return {
    async push(ops: Op[]) {
      await apiSend(`/api/collab/ops?${q(workspaceId)}`, 'POST', { pageId, replica, ops })
    },
    async pull(after: number): Promise<PulledOps> {
      const res = await apiGet<{
        ops: { seq: number; op: Op }[]
        nextAfter: number
        hasMore: boolean
      }>(`/api/collab/ops?${q(workspaceId)}&pageId=${encodeURIComponent(pageId)}&after=${after}`)
      return {
        ops: res.ops.map(({ seq, op }) => ({ seq, op })),
        nextAfter: res.nextAfter,
        hasMore: res.hasMore,
      }
    },
  }
}

export function newReplicaId(): string {
  const bytes = new Uint8Array(8)
  globalThis.crypto.getRandomValues(bytes)
  return `r-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}
