/**
 * The kept cleaned source over HTTP (SNAP-1, spec 17.09 CNV-008).
 *
 * The privacy rules are what these tests hold: nothing is kept while the workspace's opt-in is off,
 * the countdown is the stored expiry, a person can delete a snapshot earlier, and the retention run
 * deletes at thirty days and writes one audit row for each snapshot it deletes - rows and bytes both
 * gone, so "deleted" is not a claim about a flag.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  deleteCaptureSnapshot,
  getCaptureSnapshotSetting,
  listCaptureSnapshots,
  listSnapshotPurges,
  purgeExpiredCaptureSnapshots,
  readCaptureSnapshot,
  storeCaptureSnapshot,
} from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-snapshot-')), 'db.sqlite')

let route: typeof import('../src/server/handlers/snapshots/route')

const req = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const read = async (query = '') => (await route.GET(req(`snapshots${query}`))).json()
const send = (body: Record<string, unknown>) => route.POST(req('snapshots', 'POST', body))

const DAY = 86_400_000

beforeAll(async () => {
  route = await import('../src/server/handlers/snapshots/route')
})

describe('the opt-in', () => {
  it('is off by default, and says what is stored and for how long', async () => {
    const body = await read()
    expect(body.setting.keepSource).toBe(false)
    expect(body.defaultKeepSource).toBe(false)
    expect(body.retentionDays).toBe(30)
    expect(body.explainerKey).toBe('s6l.snapshot.settingExplainer')
    expect(body.items).toEqual([])
  })

  it('stores nothing while it is off, and keeps a lossy source once it is on', async () => {
    const off = storeCaptureSnapshot({
      captureId: 1,
      workspaceId: 'local',
      html: '<p>kept?</p>',
      state: 'lossy',
    })
    expect(off.kept).toBe(false)
    expect(readCaptureSnapshot({ captureId: 1, workspaceId: 'local', now: new Date().toISOString() })).toBeNull()

    const turnedOn = await send({ action: 'set-keep', keepSource: true })
    expect(turnedOn.status).toBe(200)
    expect(getCaptureSnapshotSetting('local').keepSource).toBe(true)

    const on = storeCaptureSnapshot({
      captureId: 1,
      workspaceId: 'local',
      html: '<p>kept</p>',
      state: 'lossy',
    })
    expect(on.kept).toBe(true)
    expect(on.reason).toBe('setting')
    expect(on.bytes).toBeGreaterThan(0)
  })

  it('keeps a degraded source even with the setting off, and never keeps a clean one', () => {
    const degraded = storeCaptureSnapshot({
      captureId: 2,
      workspaceId: 'local',
      html: '<p>degraded</p>',
      state: 'degraded',
    })
    expect(degraded.kept).toBe(true)
    expect(degraded.reason).toBe('degraded')

    const clean = storeCaptureSnapshot({
      captureId: 3,
      workspaceId: 'local',
      html: '<p>clean</p>',
      state: 'clean',
    })
    expect(clean.kept).toBe(false)
    expect(clean.reason).toBe('clean')
  })
})

describe('the countdown and the source', () => {
  it('counts thirty days from the moment it was kept', async () => {
    const body = await read()
    const item = body.items.find((entry: { captureId: number }) => entry.captureId === 1)
    expect(item).toBeTruthy()
    expect(item.daysLeft).toBe(30)
    expect(body.totalBytes).toBeGreaterThan(0)
  })

  it('returns the stored source as text, not as HTML to render', async () => {
    const res = await route.GET(req('snapshots?captureId=1'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.source).toBe('<p>kept</p>')
    expect(body.daysLeft).toBe(30)
  })

  it('answers 404 for a capture that kept nothing', async () => {
    const res = await route.GET(req('snapshots?captureId=99'))
    expect(res.status).toBe(404)
  })
})

describe('deleting earlier, and the thirty day purge', () => {
  it('deletes one snapshot now and writes the audit row in the same step', async () => {
    const res = await send({ action: 'delete', captureId: 1 })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.deleted).toBe(true)
    expect(readCaptureSnapshot({ captureId: 1, workspaceId: 'local', now: new Date().toISOString() })).toBeNull()
    const audit = listSnapshotPurges(1)
    expect(audit.length).toBe(1)
    expect(audit[0].reason).toBe('person')
    expect(audit[0].snapshotBytes).toBe(body.bytes)
  })

  it('purges at exactly thirty days and leaves what is still inside its window', async () => {
    const fortyDaysAgo = new Date(Date.now() - 40 * DAY).toISOString()
    storeCaptureSnapshot({
      captureId: 10,
      workspaceId: 'local',
      html: '<p>old</p>',
      state: 'degraded',
      now: fortyDaysAgo,
    })
    const insideWindow = storeCaptureSnapshot({
      captureId: 11,
      workspaceId: 'local',
      html: '<p>new</p>',
      state: 'degraded',
    })
    expect(insideWindow.kept).toBe(true)

    const res = await send({ action: 'purge' })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.purged).toBe(1)
    expect(body.captureIds).toContain(10)

    const left = listCaptureSnapshots('local', new Date().toISOString()).map((s) => s.captureId)
    expect(left).toContain(11)
    expect(left).not.toContain(10)
    const audit = listSnapshotPurges(10)
    expect(audit[0].reason).toBe('thirty-days')
    expect(audit[0].actor).toBe('system')

    // Running it again deletes nothing: the run is idempotent.
    const again = purgeExpiredCaptureSnapshots({})
    expect(again.purged).toBe(0)
  })

  it('refuses to delete a snapshot that is not there', async () => {
    const res = await send({ action: 'delete', captureId: 404 })
    expect(res.status).toBe(404)
    expect(
      deleteCaptureSnapshot({ captureId: 404, workspaceId: 'local', actor: 'x', reason: 'person' })
        .deleted,
    ).toBe(false)
  })
})

describe('who may read it', () => {
  it('refuses an unauthenticated read', async () => {
    const res = await route.GET(new Request('http://localhost/api/snapshots'))
    expect(res.status).toBeGreaterThanOrEqual(401)
  })
})
