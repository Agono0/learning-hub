/**
 * The join-side actions of /api/share-channels admit a member's session, and nothing else does (#2832).
 * A person who is a member of a workspace but not the install owner holds a member session. The
 * route called `requirePrincipal(req)`, which refuses that session outright, so the join flow - ask
 * whether a link opens a channel, read its manifest, subscribe to it, import its deck - was
 * unreachable for the people it exists for. The route now accepts a member session and grants it
 * the join actions, `unsubscribe`, and the subscriber's sync family (`sync`, `sync-all`, `sync-plan`,
 * `sync-records`); every host action keeps the owner's gate and answers `not_owner`.
 *
 * The cases are the ones a change like this can get wrong: the member is admitted to all four join
 * steps, the member is still refused a host action, the owner is unaffected, and identity is decided
 * before the body is parsed.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-member-')), 'share.db')

type Db = typeof import('@learning-hub/db')
type ShareRoute = typeof import('@/server/handlers/share-channels/route')

let db: Db
let share: ShareRoute

const url = 'http://localhost/api/share-channels'

const post = (headers: Record<string, string>, body: unknown) =>
  new Request(url, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const ownerPost = (body: unknown) => post(ownerHeaders(), body)

let seq = 0

/**
 * A signed-in account that is a member of a workspace but not the install owner: the person the
 * join flow is for. Its workspace is unrelated to the channel, so nothing about it can decide an
 * answer here.
 */
function memberCookie(): string {
  seq += 1
  const home = db.createWorkspace({
    name: `Member home ${seq}`,
    slug: `member-home-${seq}-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: `actor-member-${seq}`,
    creatorEmail: `member-${seq}@elsewhere.test`,
    creatorLanguage: 'en',
  })
  const seat = db
    .getDb()
    .select()
    .from(db.workspaceMembers)
    .all()
    .find((m) => m.workspaceId === home.workspaceId)!
  const issued = db.issueMemberSession({ workspaceId: home.workspaceId, memberId: seat.id })
  return `lh_session=${encodeURIComponent(issued.token)}`
}

/** The same request carrying a member's session instead of the owner's. */
const memberPost = (body: unknown) =>
  post({ cookie: memberCookie(), host: 'localhost', 'sec-fetch-site': 'same-origin' }, body)

const createBody = (channelId: string) => ({
  action: 'create',
  channelId,
  type: 'deck',
  title: `Channel ${channelId}`,
  authorHandle: 'owner',
  visibility: 'link',
  items: [{ id: 'card-1', content: { front: 'a', back: 'b' } }],
})

/** A manifest made by the owner through the same route, which is what a join link carries. */
async function ownerManifest() {
  const res = await share.POST(ownerPost(createBody('ch-join-1')))
  expect(res.status).toBe(200)
  return (await res.json()).manifest
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  share = await import('@/server/handlers/share-channels/route')
})

describe('a member session on /api/share-channels (#2832)', () => {
  it('admits the member to check-access, which is the first step of a join', async () => {
    const manifest = await ownerManifest()
    const res = await share.POST(memberPost({ action: 'check-access', manifest }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ allowed: true })
  })

  it('admits the member to fetch-manifest, so both join steps are reachable', async () => {
    const res = await share.POST(
      memberPost({
        action: 'fetch-manifest',
        // Credentials in the URL are refused before a socket opens, so this asks only whether the
        // member's session reaches the fetch path at all, not what a host answers.
        hostBaseUrl: 'https://user:secret@channel.invalid',
        channelId: 'ch-join-1',
      }),
    )
    expect(res.status).not.toBe(401)
    expect((await res.json()).code).not.toBe('not_owner')
  })

  it('admits the member to subscribe, the third step of the join flow', async () => {
    const manifest = await ownerManifest()
    const res = await share.POST(memberPost({ action: 'subscribe', manifest }))
    // The manifest above is the owner's own, so the channel is already subscribed and the engine
    // answers 409. What this asks is whether the member's session reaches the subscribe path at
    // all, which is the step the two-action gate refused.
    expect(res.status).not.toBe(401)
    expect((await res.json()).code).not.toBe('not_owner')
  })

  it('admits the member to import, the last step of the join flow', async () => {
    const res = await share.POST(memberPost({ action: 'import', channelId: 'ch-join-1' }))
    // Whether a deck can be made from that channel is the engine's answer; the gate's answer is
    // the one under test, and it is no longer `not_owner`.
    expect(res.status).not.toBe(401)
    expect((await res.json()).code).not.toBe('not_owner')
  })

  it('refuses the member a host action, in the owner gate’s own words', async () => {
    const res = await share.POST(memberPost(createBody('ch-member-denied')))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'not_owner' })
  })

  it('still lets the owner run a host action', async () => {
    const res = await share.POST(ownerPost(createBody('ch-owner-ok')))
    expect(res.status).toBe(200)
    expect((await res.json()).manifest.channelId).toBe('ch-owner-ok')
  })

  it('decides identity before it parses the body', async () => {
    const res = await share.POST(
      post(
        { host: 'localhost', 'sec-fetch-site': 'same-origin' },
        // A body the schema refuses. An anonymous caller must read the identity refusal, not this.
        { action: 'check-access' },
      ),
    )
    expect(res.status).toBe(401)
  })
})
