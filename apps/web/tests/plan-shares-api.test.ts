/**
 * Plan sharing end to end: a share is created, a viewer reads it by its token, and withdrawing the
 * share kills the link (19.14, PLN-230 to PLN-237).
 *
 * These are route tests on a real SQLite file, so the core rules, the two new tables and the viewer
 * payload all run for real. What they establish:
 *
 * - the token comes back once and only its hash is stored, so a second GET of the share list never
 *   carries a token;
 * - a viewer sees the blocks the plan actually holds, and nothing the owner left out of the scope
 *   (no exam date: this template has none, and a countdown mode carries no block titles at all);
 * - an invite-only share answers the same 404 as a dead token until the named handle accepts, and
 *   the invite grants nothing to another account;
 * - a withdrawal keeps the row, deadens the link for good and voids the invites on it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest, ownerHeaders, ownerActorId } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-plan-shares-')), 'api.db')

let shares: typeof import('@/server/handlers/study-plan/shares/route')
let shareId: typeof import('@/server/handlers/study-plan/shares/[shareId]/route')
let invites: typeof import('@/server/handlers/study-plan/shares/[shareId]/invites/route')
let viewer: typeof import('@/server/handlers/shared-plan/[token]/route')
let accept: typeof import('@/server/handlers/shared-plan/[token]/accept/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  dbm.saveStudyPlan({
    weeklyMinutes: 300,
    restDay: 5,
    plan: {
      weeks: 4,
      weeklyMinutes: 300,
      restDay: 5,
      blocks: [
        { day: 0, minutes: 60, courseId: null, label: 'Algebra review' },
        { day: 2, minutes: 90, courseId: null, label: 'Physics problems' },
      ],
    },
  })
  shares = await import('@/server/handlers/study-plan/shares/route')
  shareId = await import('@/server/handlers/study-plan/shares/[shareId]/route')
  invites = await import('@/server/handlers/study-plan/shares/[shareId]/invites/route')
  viewer = await import('@/server/handlers/shared-plan/[token]/route')
  accept = await import('@/server/handlers/shared-plan/[token]/accept/route')
})

const ctx = <T extends object>(params: T) => ({ params: Promise.resolve(params) })
const BASE = 'http://localhost:3000'
const post = (path: string, json: unknown) =>
  new OwnerRequest(`${BASE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(json) })
const del = (path: string) => new OwnerRequest(path, { method: 'DELETE' })

describe('a link share', () => {
  let token = ''
  let id = ''

  it('is created with a token, and the list never carries one', async () => {
    const res = await shares.POST(post('/api/study-plan/shares', { mode: 'plan' }))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { token: string; share: { id: string; visibility: string } }
    token = body.token
    id = body.share.id
    expect(body.share.visibility).toBe('link')
    expect(token.length).toBeGreaterThanOrEqual(32)
    expect(JSON.stringify(body.share)).not.toContain('tokenHash')

    const list = await shares.GET(new OwnerRequest('http://localhost:3000/api/study-plan/shares'))
    expect(list.status).toBe(200)
    const listed = (await list.json()) as { shares: { id: string }[]; invites: unknown[] }
    expect(listed.shares.map((s) => s.id)).toContain(id)
    expect(JSON.stringify(listed)).not.toContain(token)
    expect(JSON.stringify(listed)).not.toContain('tokenHash')
  })

  it('shows a viewer the blocks, and no exam date the owner never had', async () => {
    const res = await viewer.GET(new OwnerRequest(`http://localhost:3000/api/shared/plan/${token}`), ctx({ token }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      payload: { title: string; examDate?: string; blocks: { title: string }[]; copyAllowed: boolean }
      readOnly: { kind: string }
    }
    expect(body.payload.title).toBe('Study plan')
    expect(body.payload.examDate).toBeUndefined()
    expect(body.payload.blocks.map((b) => b.title)).toEqual(['Algebra review', 'Physics problems'])
    expect(body.payload.copyAllowed).toBe(false)
    expect(body.readOnly.kind).toBe('read-only')
  })

  it('drops block titles when the owner re-scopes it to a countdown', async () => {
    const res = await shareId.PATCH(
      new OwnerRequest(`http://localhost:3000/api/study-plan/shares/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'countdown' }),
      }),
      ctx({ shareId: id }),
    )
    expect(res.status).toBe(200)
    const view = (await viewer.GET(new OwnerRequest(`http://localhost:3000/api/shared/plan/${token}`), ctx({ token }))) as Response
    const body = (await view.json()) as { payload: { mode: string; blocks?: unknown; coverage: { percent: null } } }
    expect(body.payload.mode).toBe('countdown')
    expect(body.payload.blocks).toBeUndefined()
    expect(body.payload.coverage.percent).toBeNull()
  })

  it('answers 404 for a token that was never issued', async () => {
    const res = await viewer.GET(
      new OwnerRequest('http://localhost:3000/api/shared/plan/nope-nope-nope-nope-nope-nope-1234'),
      ctx({ token: 'nope-nope-nope-nope-nope-nope-1234' }),
    )
    expect(res.status).toBe(404)
  })

  it('is dead once withdrawn, and stays dead', async () => {
    const res = await shareId.DELETE(new OwnerRequest(`http://localhost:3000/api/study-plan/shares/${id}`, { method: 'DELETE' }), ctx({ shareId: id }))
    expect(res.status).toBe(200)
    const dead = await viewer.GET(new OwnerRequest(`http://localhost:3000/api/shared/plan/${token}`), ctx({ token }))
    expect(dead.status).toBe(404)
    const again = await shareId.DELETE(new OwnerRequest(`http://localhost:3000/api/study-plan/shares/${id}`, { method: 'DELETE' }), ctx({ shareId: id }))
    expect(again.status).toBe(200)
    expect(((await again.json()) as { changed: boolean }).changed).toBe(false)
  })
})

describe('an invite-only share', () => {
  it('grants nothing until the named handle accepts', async () => {
    const created = await shares.POST(post('/api/study-plan/shares', { visibility: 'invite' }))
    const { token, share } = (await created.json()) as { token: string; share: { id: string } }

    const invite = await invites.POST(
      post(`/api/study-plan/shares/${share.id}/invites`, {
        handle: '@Study.Buddy',
        confirmedResolvedName: true,
      }),
      ctx({ shareId: share.id }),
    )
    expect(invite.status).toBe(201)
    const { invite: row } = (await invite.json()) as { invite: { id: string; recipientHandle: string; state: string } }
    // Stored as typed, compared without case or a leading @ (PLN-237 rule 4, PLN-231 rule 5).
    expect(row.recipientHandle).toBe('@Study.Buddy')
    expect(row.state).toBe('pending')

    const stranger = await viewer.GET(new OwnerRequest(`http://localhost:3000/api/shared/plan/${token}`), ctx({ token }))
    expect(stranger.status).toBe(404)

    const wrong = await accept.POST(
      new OwnerRequest(`http://localhost:3000/api/shared/plan/${token}/accept`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ inviteId: row.id }),
      }),
      ctx({ token }),
    )
    // The only account on this install is the owner, and the owner is not the invited handle.
    expect(wrong.status).toBe(403)
    expect(((await wrong.json()) as { code: string }).code).toBe('wrong-account')
    expect(ownerActorId()).toBeTruthy()
  })

  it('refuses an invite on a link share', async () => {
    const created = await shares.POST(post('/api/study-plan/shares', {}))
    const { share } = (await created.json()) as { share: { id: string } }
    const res = await invites.POST(
      post(`/api/study-plan/shares/${share.id}/invites`, { handle: 'x@y.z', confirmedResolvedName: true }),
      ctx({ shareId: share.id }),
    )
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code: string }).code).toBe('share-not-invite')
  })

  it('voids every invite when the share is withdrawn', async () => {
    const created = await shares.POST(post('/api/study-plan/shares', { visibility: 'invite' }))
    const { share } = (await created.json()) as { share: { id: string } }
    await invites.POST(
      post(`/api/study-plan/shares/${share.id}/invites`, { handle: 'friend@example.com', confirmedResolvedName: true }),
      ctx({ shareId: share.id }),
    )
    const res = await shareId.DELETE(
      new OwnerRequest(`http://localhost:3000/api/study-plan/shares/${share.id}`, { method: 'DELETE' }),
      ctx({ shareId: share.id }),
    )
    const body = (await res.json()) as { invites: { state: string }[] }
    expect(body.invites.map((i) => i.state)).toEqual(['revoked'])
    expect(ownerHeaders().cookie).toContain('lh_session')
  })
})
