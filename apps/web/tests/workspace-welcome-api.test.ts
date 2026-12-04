/**
 * The welcome route against a real database (spec 09.12, COL-150 and COL-151).
 *
 * The invite token is the credential, the session decides whose tip state is read, and the two writes
 * are the ones the spec names: the member has entered this workspace (once, never overwritten) and
 * the account has hidden the checklist (for good).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  getDb,
  onboardingTips,
  workspaceInvites,
  workspaceMembers,
  workspaces,
} from '@learning-hub/db'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-welcome-')), 'welcome.db')

const ORIGIN = 'http://localhost:3000'
const TOKEN = 'welcome-token-0123456789abcdef0123456789abcdef'

let route: typeof import('@/server/handlers/workspace-welcome/route')
let owner: TestOwner

function seed(): { memberId: string } {
  const db = getDb()
  db.insert(workspaces)
    .values({
      id: 'ws-1',
      name: 'Studio',
      slug: 'studio',
      createdBy: 'inviter-1',
      createdWith: {},
    })
    .run()
  db.insert(workspaceMembers)
    .values({
      id: 'inviter-1',
      workspaceId: 'ws-1',
      email: 'owner@example.test',
      displayName: 'Sam',
      role: 'owner',
      state: 'active',
    })
    .run()
  db.insert(workspaceMembers)
    .values({
      id: 'member-1',
      workspaceId: 'ws-1',
      email: 'new@example.test',
      displayName: 'Rana',
      role: 'member',
      state: 'active',
    })
    .run()
  db.insert(workspaceInvites)
    .values({
      id: 'inv-1',
      workspaceId: 'ws-1',
      email: 'new@example.test',
      role: 'member',
      tokenHash: sha256Hex(TOKEN),
      invitedBy: 'inviter-1',
      expiresAt: '2027-01-01T00:00:00.000Z',
    })
    .run()
  return { memberId: 'member-1' }
}

const get = (token: string, withSession = true) => {
  const req = owner.request(`/api/workspace-welcome?token=${encodeURIComponent(token)}`)
  if (!withSession) req.headers.delete('cookie')
  return route.GET(req)
}

const post = (json: Record<string, unknown>) =>
  route.POST(owner.request('/api/workspace-welcome', { method: 'POST', json }))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/workspace-welcome/route')
})

beforeEach(() => {
  const db = getDb()
  db.delete(onboardingTips).run()
  db.delete(workspaceInvites).run()
  db.delete(workspaceMembers).run()
  db.delete(workspaces).run()
  seed()
})

describe('GET /api/workspace-welcome', () => {
  it('refuses a caller with no session', async () => {
    const res = await get(TOKEN, false)
    expect(res.status).toBe(401)
  })

  it('answers 404 for a token this install never issued', async () => {
    const res = await get('not-a-real-invite-token-0000000000')
    expect(res.status).toBe(404)
  })

  it('answers the workspace, the inviter, the role and the member list', async () => {
    const res = await get(TOKEN)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      view: { workspaceName: string; inviterName: string; role: string; members: unknown[] }
      plan: { showChecklist: boolean; roleLine: string }
    }
    expect(body.view.workspaceName).toBe('Studio')
    expect(body.view.inviterName).toBe('Sam')
    expect(body.view.role).toBe('member')
    expect(body.view.members).toHaveLength(2)
    expect(body.plan.showChecklist).toBe(true)
    expect(body.plan.roleLine).toBe('workspaceWelcome.role.canEdit')
  })
})

describe('POST /api/workspace-welcome', () => {
  it('stamps the first entry once and keeps the first time', async () => {
    const first = await post({ token: TOKEN, action: 'seen' })
    expect(first.status).toBe(200)
    expect(((await first.json()) as { stamped: boolean }).stamped).toBe(true)
    const stampedAt = getDb()
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.id, 'member-1'))
      .get()!.onboardedAt
    expect(stampedAt).not.toBeNull()

    const second = await post({ token: TOKEN, action: 'seen' })
    expect(((await second.json()) as { stamped: boolean }).stamped).toBe(false)
    const again = getDb()
      .select()
      .from(workspaceMembers)
      .where(eq(workspaceMembers.id, 'member-1'))
      .get()!.onboardedAt
    expect(again).toBe(stampedAt)
  })

  it('hides the checklist for good, and the next read says so', async () => {
    expect((await post({ token: TOKEN, action: 'dismiss-checklist' })).status).toBe(200)
    const body = (await (await get(TOKEN)).json()) as {
      view: { checklistDismissed: boolean }
      plan: { showChecklist: boolean; checklistHidden: string | null }
    }
    expect(body.view.checklistDismissed).toBe(true)
    expect(body.plan.showChecklist).toBe(false)
    expect(body.plan.checklistHidden).toBe('dismissed')
  })
})
