/**
 * WS-2: invitation mail delivery state through the real handlers. The state comes only from the
 * mail system's events (gated by a shared secret, 503 when unset), an out-of-order event is refused,
 * and a resend starts a fresh state line and counts the send.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { createWorkspace, getDb, workspaceInvites, workspaceMembers } from '@learning-hub/db'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-invite-mail-')), 'w.db')

let route: typeof import('@/server/handlers/admin/invite-mail/route')
let events: typeof import('@/server/handlers/admin/invite-mail/events/route')
let owner: Awaited<ReturnType<typeof makeTestOwner>>
const TOKEN = 'test-mail-token'

const post = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: JSON.stringify(body),
})

// Workspace creation is rate limited to five per day, so every test in this file shares one.
let shared: string | null = null
function workspace() {
  if (shared) return shared
  const created = createWorkspace({
    name: 'Mail',
    slug: `mail-${Math.random().toString(36).slice(2, 7)}`,
    creatorId: 'u-mail',
    creatorEmail: 'o@mail.test',
    creatorLanguage: 'en',
  })
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId })
    .where(eq(workspaceMembers.workspaceId, created.workspaceId))
    .run()
  shared = created.workspaceId as string
  return shared
}

function invite(workspaceId: string, email = 'new@mail.test') {
  const id = `inv-${Math.random().toString(36).slice(2, 9)}`
  getDb()
    .insert(workspaceInvites)
    .values({
      id,
      workspaceId,
      email,
      role: 'editor',
      tokenHash: `hash-${id}`,
      invitedBy: owner.actorId,
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      // Two days back: past the resend interval and outside today's workspace resend count.
      lastSentAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    })
    .run()
  return id
}

const read = async (workspaceId: string): Promise<{ rows: MailRow[] }> =>
  (await route.GET(owner.request(`/api/admin/invite-mail?workspaceId=${workspaceId}`))).json()
interface MailRow {
  inviteId: string
  address: string
  state: string
  sendCount: number
  bounceKind: string | null
  actions: string[]
  resend: { allowed: boolean; nextAllowedAt: string | null }
}
const row = (body: { rows: MailRow[] }, inviteId: string) =>
  body.rows.find((r) => r.inviteId === inviteId) as MailRow

beforeAll(async () => {
  owner = await makeTestOwner({ origin: 'http://localhost' })
  route = await import('@/server/handlers/admin/invite-mail/route')
  events = await import('@/server/handlers/admin/invite-mail/events/route')
})

afterAll(() => {
  delete process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN
})

describe('GET /api/admin/invite-mail', () => {
  it('refuses an anonymous caller', async () => {
    const res = await route.GET(
      new Request('http://localhost/api/admin/invite-mail?workspaceId=x', {
        headers: { host: 'localhost' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('reads an invitation with no event as sending, never as a bare invite', async () => {
    const id = workspace()
    const inviteId = invite(id)
    expect(row(await read(id), inviteId)).toMatchObject({
      state: 'sending',
      sendCount: 1,
      bounceKind: null,
    })
  })
})

describe('POST /api/admin/invite-mail/events', () => {
  it('answers 503 while the shared secret is unset', async () => {
    delete process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN
    const id = workspace()
    const inviteId = invite(id)
    const res = await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post({ workspaceId: id, inviteId, address: 'new@mail.test', kind: 'sent' }),
      }),
    )
    expect(res.status).toBe(503)
  })

  it('refuses a wrong token and accepts the right one', async () => {
    process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN = TOKEN
    const id = workspace()
    const inviteId = invite(id)
    const bad = await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          { workspaceId: id, inviteId, address: 'new@mail.test', kind: 'sent' },
          { 'x-learning-hub-mail-token': 'nope' },
        ),
      }),
    )
    expect(bad.status).toBe(401)

    const ok = await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          { workspaceId: id, inviteId, address: 'new@mail.test', kind: 'delivered' },
          { 'x-learning-hub-mail-token': TOKEN },
        ),
      }),
    )
    expect(ok.status).toBe(200)
    expect(row(await read(id), inviteId)).toMatchObject({ state: 'delivered' })
  })

  it('refuses an event that cannot follow the current state', async () => {
    process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN = TOKEN
    const id = workspace()
    const inviteId = invite(id)
    await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          { workspaceId: id, inviteId, address: 'new@mail.test', kind: 'delivered' },
          { 'x-learning-hub-mail-token': TOKEN },
        ),
      }),
    )
    const res = await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          { workspaceId: id, inviteId, address: 'new@mail.test', kind: 'sent' },
          { 'x-learning-hub-mail-token': TOKEN },
        ),
      }),
    )
    expect(res.status).toBe(409)
    expect(row(await read(id), inviteId)).toMatchObject({ state: 'delivered' })
  })

  it('a bounce names its kind and offers the actions that kind can use', async () => {
    process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN = TOKEN
    const id = workspace()
    const inviteId = invite(id, 'gone@mail.test')
    await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          {
            workspaceId: id,
            inviteId,
            address: 'gone@mail.test',
            kind: 'bounced',
            bounceKind: 'address_rejected',
          },
          { 'x-learning-hub-mail-token': TOKEN },
        ),
      }),
    )
    const mail = row(await read(id), inviteId)
    expect(mail).toMatchObject({ state: 'bounced', bounceKind: 'address_rejected' })
    expect(mail.actions).toEqual(['fix_address', 'revoke'])
  })
})

describe('POST /api/admin/invite-mail', () => {
  it('resends, starts a fresh state line and counts the send', async () => {
    process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN = TOKEN
    const id = workspace()
    const inviteId = invite(id)
    const res = await route.POST(
      owner.request('/api/admin/invite-mail', post({ workspaceId: id, inviteId })),
    )
    expect(res.status, await res.clone().text()).toBe(200)
    const body = await res.json()
    expect(body.row).toMatchObject({ inviteId, state: 'sending', sendCount: 2 })
  })

  it('does not resend to an address that complained', async () => {
    process.env.LEARNING_HUB_MAIL_WEBHOOK_TOKEN = TOKEN
    const id = workspace()
    const inviteId = invite(id, 'junk@mail.test')
    await events.POST(
      new Request('http://localhost/api/admin/invite-mail/events', {
        ...post(
          { workspaceId: id, inviteId, address: 'junk@mail.test', kind: 'complained' },
          { 'x-learning-hub-mail-token': TOKEN },
        ),
      }),
    )
    const res = await route.POST(
      owner.request('/api/admin/invite-mail', post({ workspaceId: id, inviteId })),
    )
    expect(res.status).toBe(409)
  })
})
