/**
 * The sound pack marketplace routes (AUDIO-1, spec 08 file 35 and the pack update rules): a
 * submission is reviewed and stored only when it passes, a refusal names every failed rule and
 * stores nothing, a new version is judged against the one it replaces, a withdrawal keeps the row,
 * and the update check follows the session boundary and the withdrawal states.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sound-packs-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const SHA = 'a'.repeat(64)

let list: typeof import('@/server/handlers/marketplace/sound-packs/route')
let withdraw: typeof import('@/server/handlers/marketplace/sound-packs/withdraw/route')
let updates: typeof import('@/server/handlers/marketplace/sound-packs/updates/route')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  list = await import('@/server/handlers/marketplace/sound-packs/route')
  withdraw = await import('@/server/handlers/marketplace/sound-packs/withdraw/route')
  updates = await import('@/server/handlers/marketplace/sound-packs/updates/route')
})

const layer = {
  sampleRate: 48000,
  channels: 2,
  clipping: false,
  loopClick: false,
  loopGap: false,
  loudnessLufs: -23,
  referenceRangeLufs: [-26, -20],
  transientDb: 3,
  hasMetadata: false,
}

function pack(over: {
  id?: string
  version?: number
  sha?: string
  author?: string
  peakDb?: number
}) {
  return {
    manifest: {
      id: over.id ?? 'rain-pack',
      version: over.version ?? 1,
      name: 'Rain on a roof',
      author: over.author ?? 'Mona',
      files: [{ path: 'rain/loop.ogg', bytes: 2048, sha256: over.sha ?? SHA, license: 'CC0' }],
    },
    declaration: {
      kind: 'sound',
      layers: [{ file: 'rain/loop.ogg', loopStart: 0, loopEnd: 10, loudnessLufs: -23 }],
    },
    layerChecks: [layer],
    peakDb: over.peakDb ?? -6,
    maxTransientDb: 3,
  }
}

const post = (body: unknown) =>
  list.POST(owner.request('/api/marketplace/sound-packs', { method: 'POST', json: body }))
const get = async () =>
  (await (
    await list.GET(owner.request('/api/marketplace/sound-packs', { method: 'GET' }))
  ).json()) as {
    listings: { packId: string; currentVersion: number; state: string }[]
  }

describe('/api/marketplace/sound-packs', () => {
  it('requires a signed-in owner', async () => {
    const res = await list.GET(new Request(`${ORIGIN}/api/marketplace/sound-packs`))
    expect(res.status).toBe(401)
  })

  it('publishes a pack that passes every rule and lists it', async () => {
    const res = await post(pack({}))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      listing: { packId: string; license: string }
      version: number
    }
    expect(body.listing.packId).toBe('rain-pack')
    expect(body.listing.license).toBe('CC0')
    expect((await get()).listings.map((l) => l.packId)).toEqual(['rain-pack'])
  })

  it('refuses a failing pack with every named rule and stores nothing', async () => {
    const bad = pack({ id: 'bad-pack', author: '' })
    bad.layerChecks = [{ ...layer, clipping: true }]
    const res = await post(bad)
    expect(res.status).toBe(422)
    const body = (await res.json()) as {
      error: string
      detail: { refusals: { key: string }[]; changeRefusals: string[] }
    }
    expect(body.detail.refusals.map((r) => r.key)).toEqual([
      'audioPacks.refuse.author',
      'audioPacks.refuse.audio',
    ])
    expect((await get()).listings.map((l) => l.packId)).toEqual(['rain-pack'])
  })

  it('accepts a refreshed version and returns the change note', async () => {
    const res = await post(pack({ version: 2, sha: 'b'.repeat(64) }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { changeNote: string | null }
    expect(body.changeNote).toBe('audio')
    expect((await get()).listings[0]!.currentVersion).toBe(2)
  })

  it('refuses a version that is not higher and an update that gets louder', async () => {
    const same = await post(pack({ version: 2, sha: 'c'.repeat(64) }))
    expect(same.status).toBe(422)
    expect(
      ((await same.json()) as { detail: { refusals: { key: string }[] } }).detail.refusals[0]!.key,
    ).toBe('audioPacks.refuse.versionNotHigher')

    const louder = await post(pack({ version: 3, sha: 'd'.repeat(64), peakDb: -2 }))
    expect(louder.status).toBe(422)
    expect(
      ((await louder.json()) as { detail: { changeRefusals: string[] } }).detail.changeRefusals,
    ).toEqual(['peak_volume_raised'])
    // The refusal leaves the previous version current (AMB-3802 rule 5).
    expect((await get()).listings[0]!.currentVersion).toBe(2)
  })

  it('rejects a malformed body', async () => {
    const res = await post({ manifest: {} })
    expect(res.status).toBe(400)
  })
})

describe('/api/marketplace/sound-packs/updates and withdraw', () => {
  const check = (body: unknown) =>
    updates.POST(
      owner.request('/api/marketplace/sound-packs/updates', { method: 'POST', json: body }),
    )

  it('updates between sessions, holds during one, and never on a timer', async () => {
    const installed = [{ packId: 'rain-pack', installedVersion: 1 }]
    const open = (await (
      await check({ trigger: 'marketplace_open', sessionRunning: false, installed })
    ).json()) as { rows: { decision: { reason: string; targetVersion: number | null } }[] }
    expect(open.rows[0]!.decision).toMatchObject({
      reason: 'applies_between_sessions',
      targetVersion: 2,
    })
    const held = (await (
      await check({ trigger: 'app_start', sessionRunning: true, installed })
    ).json()) as { rows: { decision: { reason: string } }[] }
    expect(held.rows[0]!.decision.reason).toBe('held_by_session')
    const timer = (await (
      await check({ trigger: 'timer', sessionRunning: false, installed })
    ).json()) as { rows: { decision: { reason: string } }[] }
    expect(timer.rows[0]!.decision.reason).toBe('check_trigger_only')
  })

  it('withdraws without deleting, stops updates, and disables only a safety withdrawal after app start', async () => {
    const res = await withdraw.POST(
      owner.request('/api/marketplace/sound-packs/withdraw', {
        method: 'POST',
        json: { packId: 'rain-pack', safety: true },
      }),
    )
    expect(res.status).toBe(200)
    expect((await get()).listings[0]!.state).toBe('withdrawn_safety')
    const rows = (await (
      await check({
        trigger: 'app_start',
        sessionRunning: false,
        appStartedSinceWithdrawal: true,
        installed: [{ packId: 'rain-pack', installedVersion: 1 }],
      })
    ).json()) as { rows: { decision: { reason: string }; fallback: string | null }[] }
    expect(rows.rows[0]!.decision.reason).toBe('no_update')
    expect(rows.rows[0]!.fallback).toBe('minimal_scene')
    // A withdrawn pack takes no new version.
    const again = await post(pack({ version: 4, sha: 'e'.repeat(64) }))
    expect(again.status).toBe(422)
  })

  it('answers 404 for a pack that was never published', async () => {
    const res = await withdraw.POST(
      owner.request('/api/marketplace/sound-packs/withdraw', {
        method: 'POST',
        json: { packId: 'nope' },
      }),
    )
    expect(res.status).toBe(404)
  })
})
