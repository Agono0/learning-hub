/**
 * Upload quarantine API (PRM-590 to PRM-593): queue a file, list the held ones with the queue
 * health, apply one result, and refuse a second result.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-quarantine-api-')), 'q.db')

const url = (p: string) => `http://localhost${p}`
const post = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

type Handlers = {
  quarantine: typeof import('@/server/handlers/security/quarantine/route')
  queue: typeof import('@/server/handlers/security/quarantine/queue/route')
}

let H: Handlers

beforeAll(async () => {
  seatWorkspace('ws-1')
  seatWorkspace('ws-2')
  H = {
    quarantine: await import('@/server/handlers/security/quarantine/route'),
    queue: await import('@/server/handlers/security/quarantine/queue/route'),
  }
})

const readJson = async (res: Response) => (await res.json()) as Record<string, unknown>

describe('queue', () => {
  it('starts a file pending', async () => {
    const res = await H.queue.POST(
      Req(
        url('/api/security/quarantine/queue'),
        post({ fileId: 'file-1', workspaceId: 'ws-1', actorId: ownerActorId() }),
      ),
    )
    expect(res.status).toBe(201)
    const body = await readJson(res)
    expect(body.state).toBe('pending')
    expect((body.transitions as unknown[]).length).toBe(1)
  })
})

describe('list', () => {
  it('shows the held files and the queue health', async () => {
    await H.queue.POST(
      Req(url('/api/security/quarantine/queue'), post({ fileId: 'file-2', workspaceId: 'ws-1' })),
    )
    const body = await readJson(
      await H.quarantine.GET(Req(url('/api/security/quarantine?workspaceId=ws-1'))),
    )
    const scans = body.scans as { fileId: string; state: string }[]
    expect(scans.map((s) => s.fileId)).toContain('file-2')
    expect((body.health as { pending: number }).pending).toBeGreaterThanOrEqual(2)
  })

  it('asks for a workspace', async () => {
    expect((await H.quarantine.GET(Req(url('/api/security/quarantine')))).status).toBe(400)
  })
})

describe('results', () => {
  it('applies a clean result once', async () => {
    await H.queue.POST(
      Req(url('/api/security/quarantine/queue'), post({ fileId: 'file-3', workspaceId: 'ws-2' })),
    )
    const out = await readJson(
      await H.quarantine.POST(
        Req(url('/api/security/quarantine'), post({ fileId: 'file-3', state: 'clean' })),
      ),
    )
    expect(out.state).toBe('clean')
  })

  it('refuses a second result for the same file', async () => {
    await H.queue.POST(
      Req(url('/api/security/quarantine/queue'), post({ fileId: 'file-4', workspaceId: 'ws-2' })),
    )
    await H.quarantine.POST(
      Req(url('/api/security/quarantine'), post({ fileId: 'file-4', state: 'blocked' })),
    )
    const res = await H.quarantine.POST(
      Req(url('/api/security/quarantine'), post({ fileId: 'file-4', state: 'clean' })),
    )
    expect(res.status).toBe(400)
    expect((await readJson(res)).error).toMatch(/already finished/)
  })

  it('refuses a file that was never queued', async () => {
    const res = await H.quarantine.POST(
      Req(url('/api/security/quarantine'), post({ fileId: 'ghost', state: 'clean' })),
    )
    expect(res.status).toBe(400)
  })
})
