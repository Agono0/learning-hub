/**
 * The page session over the ops route: the transport maps the route's shapes, push and pull carry
 * the replica, a failed push keeps the ops queued, and a sync applies what the server returns.
 * `fetch` is stubbed, so the real `apiGet`/`apiSend` path is exercised without a server.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CollabSession,
  type Op,
  type SessionTransport,
} from '@learning-hub/core/collab-merge'
import {
  newReplicaId,
  openPageSession,
  opsTransport,
  type OpsPage,
} from '../src/lib/collab-page-session'

const op = (c: number, replica = 'r1'): Op => ({
  k: 'bi',
  id: { c, r: replica },
  after: null,
  block: `b${c}`,
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('newReplicaId', () => {
  it('is unique per call and URL-safe', () => {
    const a = newReplicaId()
    const b = newReplicaId()
    expect(a).not.toBe(b)
    expect(a).toMatch(/^[a-z0-9-]+$/)
  })
})

describe('opsTransport', () => {
  it('pulls the route answer and keeps the order', async () => {
    const page: OpsPage = {
      ok: true,
      ops: [
        { seq: 4, replica: 'r1', op: op(1) },
        { seq: 5, replica: 'r1', op: op(2) },
      ],
      lastSeq: 5,
      nextAfter: 5,
      hasMore: false,
    }
    const fetchMock = vi.fn(async () => json(page))
    vi.stubGlobal('fetch', fetchMock)
    const pulled = await opsTransport('ws1', 'p1', 'r1').pull(3)
    expect(pulled.ops.map((o) => o.seq)).toEqual([4, 5])
    expect(pulled.nextAfter).toBe(5)
    expect(pulled.hasMore).toBe(false)
    const url = String(fetchMock.mock.calls[0]![0])
    expect(url).toContain('/api/collab/ops?workspaceId=ws1&pageId=p1&after=3')
  })

  it('pushes the page, the replica and the ops as JSON', async () => {
    const fetchMock = vi.fn(async () => json({ ok: true, inserted: 1, lastSeq: 7 }, 201))
    vi.stubGlobal('fetch', fetchMock)
    await opsTransport('ws1', 'p1', 'r1').push([op(1)])
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe('/api/collab/ops?workspaceId=ws1')
    expect((init as RequestInit).method).toBe('POST')
    const body = JSON.parse(String((init as RequestInit).body))
    expect(body).toEqual({ pageId: 'p1', replica: 'r1', ops: [op(1)] })
  })
})

describe('CollabSession over a transport', () => {
  const transport = (over: Partial<SessionTransport> = {}): SessionTransport => ({
    push: vi.fn(async () => undefined),
    pull: vi.fn(async () => ({ ops: [], nextAfter: 0, hasMore: false })),
    ...over,
  })

  it('sends what was queued and applies what came back', async () => {
    const push = vi.fn(async () => undefined)
    const pull = vi.fn(async () => ({
      ops: [{ seq: 1, op: op(1) }],
      nextAfter: 1,
      hasMore: false,
    }))
    const session = new CollabSession('r1', transport({ push, pull }))
    session.queue(op(1))
    const report = await session.sync()
    expect(push).toHaveBeenCalledTimes(1)
    expect(report.pushed).toBe(1)
    expect(report.pulled).toBe(1)
    expect(session.lastSeq).toBe(1)
  })

  it('keeps the ops queued when the push fails', async () => {
    const session = new CollabSession(
      'r1',
      transport({ push: vi.fn(async () => Promise.reject(new Error('offline'))) }),
    )
    session.queue([op(1), op(2)])
    await expect(session.sync()).rejects.toThrow('offline')
    expect(session.queued).toBe(2)
  })

  it('opens with a seed and the replica it was given', () => {
    const session = openPageSession({
      workspaceId: 'ws1',
      pageId: 'p1',
      replica: 'fixed',
      seed: { after: 9, ops: [] },
    })
    expect(session.replica).toBe('fixed')
    expect(session.lastSeq).toBe(9)
  })
})
