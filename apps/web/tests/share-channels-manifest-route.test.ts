/**
 * The public manifest endpoint: a Learning HUB instance is a real channel
 * host. Link channels answer with an ETag and 304; invite channels answer 404
 * to anyone without a live invite, before any content or ETag is produced.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { issueInviteToken } from '@learning-hub/core'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sc-manifest-')), 'a.db')

type PostHandler = { POST: (req: Request) => Promise<Response> }
let route: PostHandler
let manifestRoute: { GET: (req: Request, channelId: string) => Response }

async function post(body: unknown): Promise<{ status: number; json: any }> {
  const res = await route.POST(
    Req('http://localhost/api/share-channels', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  return { status: res.status, json: await res.json() }
}

function get(channelId: string, headers: Record<string, string> = {}) {
  return manifestRoute.GET(
    Req(`http://localhost/share/channels/${channelId}/manifest`, { headers }),
    channelId,
  )
}

beforeAll(async () => {
  route = await import('../src/server/handlers/share-channels/route')
  manifestRoute = await import('../src/server/handlers/share-channels/manifest-route')
})

async function hostChannel(channelId: string, visibility: 'link' | 'invite') {
  const published = await post({
    action: 'create',
    channelId,
    type: 'deck',
    title: `Channel ${channelId}`,
    authorHandle: 'tester',
    visibility,
    items: [{ id: 'i1', content: { front: 'Q', back: 'A' } }],
    changelog: 'Initial publication',
  })
  const manifest = published.json.manifest
  await post({ action: 'host', manifest })
  return manifest
}

describe('GET /share/channels/:id/manifest', () => {
  it('serves a link channel with an ETag and answers 304 on a match', async () => {
    await hostChannel('ch-link-route', 'link')
    const first = get('ch-link-route')
    expect(first.status).toBe(200)
    const etag = first.headers.get('etag')
    expect(etag).toBeTruthy()
    const again = get('ch-link-route', { 'if-none-match': etag! })
    expect(again.status).toBe(304)
    expect(await again.text()).toBe('')
  })

  it('answers 404 for a channel this hub does not host', () => {
    expect(get('ch-nope').status).toBe(404)
  })

  it('enforces invite-only access before any content', async () => {
    await hostChannel('ch-invite-route', 'invite')
    const secret = 'a-long-enough-secret'
    const token = issueInviteToken('ch-invite-route', secret)

    const without = get('ch-invite-route')
    expect(without.status).toBe(404)
    expect(without.headers.get('etag')).toBeNull()

    const unknown = get('ch-invite-route', {
      'x-lh-invite-token': issueInviteToken('ch-invite-route', 'another-secret-value'),
    })
    expect(unknown.status).toBe(404)

    const registered = await post({
      action: 'invite-register',
      channelId: 'ch-invite-route',
      token,
      label: 'first group',
    })
    expect(registered.status).toBe(200)

    const allowed = get('ch-invite-route', { 'x-lh-invite-token': token })
    expect(allowed.status).toBe(200)
    expect(allowed.headers.get('cache-control')).toBe('no-store')
    const body = await allowed.text()
    expect(body).toContain('ch-invite-route')
    expect(body).not.toContain(token)

    const listed = await post({ action: 'invite-list', channelId: 'ch-invite-route' })
    expect(listed.json.invites).toHaveLength(1)
    const tokenHash = listed.json.invites[0].tokenHash as string

    await post({ action: 'invite-revoke', channelId: 'ch-invite-route', tokenHash })
    expect(get('ch-invite-route', { 'x-lh-invite-token': token }).status).toBe(404)
  })

  it('refuses to register invites for a channel it does not host', async () => {
    const res = await post({
      action: 'invite-register',
      channelId: 'ch-not-hosted',
      token: issueInviteToken('ch-not-hosted', 'a-long-enough-secret'),
    })
    expect(res.status).toBe(404)
  })
})
