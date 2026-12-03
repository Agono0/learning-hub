/**
 * A publisher's update note (spec 10.112 UPN-001) at the route.
 *
 * The rule is the module's: one line, 140 characters at most, no links, and an empty note is the
 * honest "no note". The panel refuses a bad note before the click, but the panel is not the only
 * caller of this route, and a stored note rides every subscriber's manifest, so the route has to
 * hold the rule on its own. This test posts straight at the handler.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-update-note-')), 'n.db')

vi.mock('@/lib/auth', () => ({
  requirePrincipal: () => ({ actorId: 'principal-a', via: 'session', workspaceId: null }),
}))

type Handler = { POST: (req: Request) => Promise<Response> }
let route: Handler
let dbm: typeof import('@learning-hub/db')

/** The manifest shape this test reads: the version a subscriber gets and its note. */
interface Manifest {
  currentVersion: number
  versions: Array<{ version: number; changelog: string }>
}

interface PostResult {
  status: number
  json: { ok?: boolean; code?: string; error?: string; manifest?: Manifest }
}

async function post(body: unknown): Promise<PostResult> {
  const res = await route.POST(
    new Request('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: (await res.json()) as PostResult['json'] }
}

let manifest: Manifest

async function publish(note: string) {
  const res = await post({
    action: 'publish',
    manifest,
    items: [{ id: 'c1', content: { front: 'a', back: 'b' } }],
    changelog: note,
  })
  if (res.status === 200) manifest = res.json.manifest
  return res
}

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('../src/server/handlers/share-channels/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const created = await post({
    action: 'create',
    channelId: 'ch-note',
    type: 'deck',
    title: 'Biology',
    authorHandle: 'ada',
    visibility: 'link',
    items: [{ id: 'c1', content: { front: 'a', back: 'b' } }],
  })
  expect(created.status).toBe(200)
  manifest = created.json.manifest
})

describe('a publisher note at the route', () => {
  it('refuses a note carrying a link, and names why', async () => {
    const before = manifest.currentVersion
    const res = await publish('rewrote the mitosis cards, see https://example.com/mitosis')
    expect(res.status).toBe(422)
    expect(res.json.ok).toBe(false)
    expect(res.json.code).toBe('update-note-has-link')
    expect(res.json.error).toContain('link')
    expect(manifest.currentVersion).toBe(before)
  })

  it('refuses a note past the cap even though the schema would accept 500 characters', async () => {
    const before = manifest.currentVersion
    const res = await publish('x'.repeat(141))
    expect(res.status).toBe(422)
    expect(res.json.code).toBe('update-note-too-long')
    expect(manifest.currentVersion).toBe(before)
  })

  it('publishes the note onto the version a subscriber reads', async () => {
    const res = await publish('Rewrote the mitosis cards')
    expect(res.status).toBe(200)
    const latest = manifest.versions[manifest.versions.length - 1]!
    expect(latest.changelog).toBe('Rewrote the mitosis cards')
  })

  it('collapses a multi-line note to one line before it is stored', async () => {
    const res = await publish('  Rewrote\n\n  the  mitosis   cards  ')
    expect(res.status).toBe(200)
    const latest = manifest.versions[manifest.versions.length - 1]!
    expect(latest.changelog).toBe('Rewrote the mitosis cards')
  })

  it('refuses the same link on the hosted publish path', async () => {
    const hosted = await post({ action: 'host', manifest })
    expect(hosted.status).toBe(200)
    const res = await post({
      action: 'host-publish',
      channelId: 'ch-note',
      items: [{ id: 'c1', content: { front: 'a', back: 'b' } }],
      changelog: 'www.example.com/mitosis',
    })
    expect(res.status).toBe(422)
    expect(res.json.code).toBe('update-note-has-link')
  })
})
