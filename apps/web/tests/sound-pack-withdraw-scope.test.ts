/**
 * A sound-pack listing is withdrawn by the workspace that published it (#7420).
 *
 * `POST /api/marketplace/sound-packs/withdraw` takes `packId` from the body and updated the listing
 * row by that id alone, so any caller who could name a pack took it off the marketplace for everyone.
 * The listing's `workspace_id` was never compared - and never written by the publisher either, so it
 * held its default `local` whatever workspace published the pack. Both halves are covered here: the
 * publisher's workspace is recorded, and a withdrawal from another workspace answers the same 404 an
 * unknown id gets.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pack-withdraw-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const SHA = 'a'.repeat(64)

let store: typeof import('@learning-hub/db')
let list: typeof import('@/server/handlers/marketplace/sound-packs/route')
let withdraw: typeof import('@/server/handlers/marketplace/sound-packs/withdraw/route')
let owner: TestOwner
let workspace: string
let pinnedToken: string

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

const submission = (id: string) => ({
  manifest: {
    id,
    version: 1,
    name: 'Rain on a roof',
    author: 'Mona',
    files: [{ path: 'rain/loop.ogg', bytes: 2048, sha256: SHA, license: 'CC0' }],
  },
  declaration: {
    kind: 'sound',
    layers: [{ file: 'rain/loop.ogg', loopStart: 0, loopEnd: 10, loudnessLufs: -23 }],
  },
  layerChecks: [layer],
  peakDb: -6,
  maxTransientDb: 3,
})

/** A same-origin request carrying a given session token. */
const request = (token: string, path: string, body: unknown) =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      origin: ORIGIN,
      'sec-fetch-site': 'same-origin',
      cookie: `lh_session=${encodeURIComponent(token)}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })

const publish = (token: string, id: string) =>
  list.POST(request(token, '/api/marketplace/sound-packs', submission(id)))

const takeDown = (token: string, packId: string) =>
  withdraw.POST(request(token, '/api/marketplace/sound-packs/withdraw', { packId, safety: false }))

/** The install owner, whose session resolves to the `local` workspace. */
const takeDownAsOwner = (packId: string) =>
  withdraw.POST(
    owner.request('/api/marketplace/sound-packs/withdraw', {
      method: 'POST',
      json: { packId, safety: false },
    }),
  )

const stateOf = (packId: string) => store.getAudioPackListing(packId)?.state
const ownerOf = (packId: string) => store.getAudioPackListing(packId)?.workspaceId

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  list = await import('@/server/handlers/marketplace/sound-packs/route')
  withdraw = await import('@/server/handlers/marketplace/sound-packs/withdraw/route')
  workspace = store.createWorkspace({
    name: 'Pack studio',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  pinnedToken = store.createVerifiedSession({
    actorId: owner.actorId,
    kind: 'browser',
    deviceLabel: 'Pack studio',
    workspaceId: workspace,
  }).token
})

describe('a sound-pack listing', () => {
  it('records the workspace that published it', async () => {
    const res = await publish(pinnedToken, 'rain-pack')
    expect(res.status).toBe(200)
    expect(ownerOf('rain-pack')).toBe(workspace)
  })

  it('cannot be withdrawn from another workspace, and stays available', async () => {
    // The install owner resolves to `local`, which is not the workspace that published this pack.
    const res = await takeDownAsOwner('rain-pack')
    expect(res.status).toBe(404)
    expect(stateOf('rain-pack')).toBe('available')
  })

  it('is withdrawn by the workspace that published it, which is the control', async () => {
    const res = await takeDown(pinnedToken, 'rain-pack')
    expect(res.status).toBe(200)
    expect(stateOf('rain-pack')).toBe('withdrawn')
  })

  it('cannot be taken down by a workspace that never published it', async () => {
    const db = store.getDb()
    db.insert(store.audioPackListings)
      .values({
        packId: 'install-pack',
        workspaceId: 'local',
        kind: 'sound',
        name: 'Shipped with the install',
        author: 'the install',
        license: 'CC0',
        currentVersion: 1,
      })
      .run()
    const res = await takeDown(pinnedToken, 'install-pack')
    expect(res.status).toBe(404)
    expect(stateOf('install-pack')).toBe('available')
  })
})
