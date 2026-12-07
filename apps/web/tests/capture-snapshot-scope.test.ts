/**
 * A kept cleaned source belongs to the workspace that kept it (SNAP-1, spec 17.09 CNV-008).
 *
 * The write path already holds the scope: `storeCaptureSnapshot` asserts the row's `workspaceId`
 * before it inserts. The read path did not, so a key minted for one workspace answered with a
 * source kept by another. This is the same table and the same key on both paths; the read now asks
 * for the workspace and filters on it, exactly as the write checks it.
 *
 * Two keys, two workspaces, one row: the pinned key gets not-found, the workspace's own key gets
 * the source. A blanket refusal would pass the first test and fail the second.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-snapshot-scope-')), 'db.sqlite')

const CAPTURE_ID = 4242
const SOURCE = '<html><body>source kept for workspace B</body></html>'

let owner: TestOwner
let wsA: string
let wsB: string
let keyA: string
let keyB: string
let route: typeof import('../src/server/handlers/snapshots/route')
let db: any

const asKey = (key: string, path: string) =>
  new Request(`http://localhost:3000${path}`, { headers: owner.bearer(key) })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/snapshots/route')
  owner = await makeTestOwner()
  const make = (name: string) =>
    db.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  wsA = make('Snapshots A')
  wsB = make('Snapshots B')
  const mint = (workspaceId: string, label: string) =>
    db.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: owner.actorId,
      label,
      scopes: ['page:read', 'page:write'],
    }).value
  keyA = mint(wsA, 'pinned to A')
  keyB = mint(wsB, 'pinned to B')

  const schema = await import(
    '@learning-hub/db/schema/60-the-kept-cleaned-source-snap-1-spec-17-09-cn'
  )
  const now = Date.now()
  db.getDb()
    .insert(schema.captureSourceSnapshots)
    .values({
      captureId: CAPTURE_ID,
      workspaceId: wsB,
      sourceSnapshot: SOURCE,
      snapshotBytes: SOURCE.length,
      keptAt: new Date(now).toISOString(),
      snapshotExpiresAt: new Date(now + 30 * 86_400_000).toISOString(),
    })
    .run()
})

describe('reading a kept source', () => {
  it('answers not-found to a key pinned to another workspace', async () => {
    const res = await route.GET(asKey(keyA, `/api/snapshots?captureId=${CAPTURE_ID}`))
    const body = await res.json().catch(() => null)
    expect(res.status).toBe(404)
    expect(JSON.stringify(body ?? {})).not.toContain('workspace B')
  })

  it('answers the source to a key minted for the workspace that kept it', async () => {
    const res = await route.GET(asKey(keyB, `/api/snapshots?captureId=${CAPTURE_ID}`))
    const body = (await res.json()) as { source?: string; captureId?: number }
    expect(res.status).toBe(200)
    expect(body.captureId).toBe(CAPTURE_ID)
    expect(body.source).toBe(SOURCE)
  })

  it('is not-found for the repo read in the wrong workspace and the row in the right one', () => {
    const now = new Date().toISOString()
    expect(db.readCaptureSnapshot({ captureId: CAPTURE_ID, workspaceId: wsA, now })).toBeNull()
    const kept = db.readCaptureSnapshot({ captureId: CAPTURE_ID, workspaceId: wsB, now })
    expect(kept?.html).toBe(SOURCE)
  })
})

describe('deleting a kept source', () => {
  it('answers not-found to a key pinned to another workspace and leaves the row', async () => {
    const res = await route.POST(
      new Request('http://localhost:3000/api/snapshots', {
        method: 'POST',
        headers: { ...owner.bearer(keyA), 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'delete', captureId: CAPTURE_ID }),
      }),
    )
    expect(res.status).toBe(404)
    const now = new Date().toISOString()
    expect(db.readCaptureSnapshot({ captureId: CAPTURE_ID, workspaceId: wsB, now })?.html).toBe(SOURCE)
  })

  it('is not-found at the repo for the wrong workspace, and deletes the row for the right one', () => {
    const now = new Date().toISOString()
    const wrong = db.deleteCaptureSnapshot({
      captureId: CAPTURE_ID,
      workspaceId: wsA,
      actor: owner.actorId,
      reason: 'person',
      now,
    })
    expect(wrong.deleted).toBe(false)
    expect(db.readCaptureSnapshot({ captureId: CAPTURE_ID, workspaceId: wsB, now })?.html).toBe(SOURCE)

    const right = db.deleteCaptureSnapshot({
      captureId: CAPTURE_ID,
      workspaceId: wsB,
      actor: owner.actorId,
      reason: 'person',
      now,
    })
    expect(right.deleted).toBe(true)
    expect(db.readCaptureSnapshot({ captureId: CAPTURE_ID, workspaceId: wsB, now })).toBeNull()
  })
})
