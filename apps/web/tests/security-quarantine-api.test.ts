/**
 * Upload quarantine API (PRM-590 to PRM-593): queue a file, list the held ones with the queue
 * health, apply one result, and refuse a second result.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders, ownerActorId, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'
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

  it('records the principal as the actor when the body carries no claim', async () => {
    // The screen posts exactly this: `FileQuarantineStudio.tsx:100` sends `{ fileId, workspaceId }`
    // and no actor id, so passing the body through left the queued transition's actor null.
    const res = await H.queue.POST(
      Req(url('/api/security/quarantine/queue'), post({ fileId: 'file-panel', workspaceId: 'ws-1' })),
    )
    expect(res.status).toBe(201)
    const body = await readJson(res)
    const queued = (body.transitions as { actor?: string | null }[])[0]
    expect(queued?.actor).toBe(ownerActorId())
  })

  it('refuses a body that names another actor', async () => {
    const res = await H.queue.POST(
      Req(
        url('/api/security/quarantine/queue'),
        post({ fileId: 'file-forged', workspaceId: 'ws-1', actorId: 'someone-else' }),
      ),
    )
    expect(res.status).toBe(403)
  })

  it('refuses a workspace the caller is not seated in, and queues nothing', async () => {
    // The workspace id in the body is the whole of the write's reach, so it is checked like any
    // other named workspace: before this the owner session could queue a row into a workspace that
    // does not exist and is not the caller's.
    const res = await H.queue.POST(
      Req(
        url('/api/security/quarantine/queue'),
        post({ fileId: 'file-unseated', workspaceId: 'ws-nowhere' }),
      ),
    )
    expect(res.status).toBe(403)
    expect((await readJson(res)).code).toBe('wrong_workspace')
    const listed = await readJson(
      await H.quarantine.GET(Req(url('/api/security/quarantine?workspaceId=ws-1'))),
    )
    expect((listed.scans as { fileId: string }[]).map((s) => s.fileId)).not.toContain('file-unseated')
  })

  it('refuses to move a file that is already queued into another workspace', async () => {
    await H.queue.POST(
      Req(
        url('/api/security/quarantine/queue'),
        post({ fileId: 'file-pinned', workspaceId: 'ws-1' }),
      ),
    )
    const res = await H.queue.POST(
      Req(
        url('/api/security/quarantine/queue'),
        post({ fileId: 'file-pinned', workspaceId: 'ws-2' }),
      ),
    )
    expect(res.status).toBe(403)
    const listed = await readJson(
      await H.quarantine.GET(Req(url('/api/security/quarantine?workspaceId=ws-1'))),
    )
    const row = (listed.scans as { fileId: string; state: string }[]).find(
      (scan) => scan.fileId === 'file-pinned',
    )
    expect(row?.state).toBe('pending')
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

  it("refuses a key minted in another workspace, and leaves the row alone", async () => {
    await H.queue.POST(
      Req(url('/api/security/quarantine/queue'), post({ fileId: 'file-key', workspaceId: 'ws-1' })),
    )
    // A key pinned to ws-2, asking to mark ws-1's held file clean: the row is addressed by file id,
    // so without a check on the row's own workspace this call would un-hold another workspace's file.
    const key = mintRestrictedKey({ actorId: ownerActorId() } as TestOwner, {
      scopes: ['page:read'],
      workspaceId: 'ws-2',
      origin: 'http://localhost',
    })
    const res = await H.quarantine.POST(
      new Request(url('/api/security/quarantine'), {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ fileId: 'file-key', state: 'clean' }),
      }),
    )
    expect(res.status).toBe(403)
    const listed = await readJson(
      await H.quarantine.GET(Req(url('/api/security/quarantine?workspaceId=ws-1'))),
    )
    const row = (listed.scans as { fileId: string; state: string }[]).find(
      (scan) => scan.fileId === 'file-key',
    )
    expect(row?.state).toBe('pending')
  })

  it('refuses a result for a row that carries no workspace', async () => {
    // A row queued without a workspace has no seat to check, so there is nobody the result can be
    // held to. The route refuses it rather than writing blind: the alternative is a scan result that
    // lands on a row no workspace owns, and `clean` is the state that un-holds a file.
    const db = await import('@learning-hub/db')
    db.queueFileScan({ fileId: 'file-no-workspace', workspaceId: null })
    const res = await H.quarantine.POST(
      Req(url('/api/security/quarantine'), post({ fileId: 'file-no-workspace', state: 'clean' })),
    )
    expect(res.status).toBe(403)
    expect(await readJson(res)).toMatchObject({ code: 'wrong_workspace' })
  })

  it('refuses a file that was never queued', async () => {
    const res = await H.quarantine.POST(
      Req(url('/api/security/quarantine'), post({ fileId: 'ghost', state: 'clean' })),
    )
    expect(res.status).toBe(400)
  })
})
