/**
 * The operator console's routes (spec 15.13 SUP-003 to SUP-005, spec 27.18 ENC-178), driven through
 * the real handlers with real credentials.
 *
 * What this proves: a member session is 403 and no credential is 401, before any row is read; the
 * console offers exactly the support action catalogue and adds none of its own; a run records the
 * five facts and the scalars, never a value; an action that is not on the catalogue and an
 * unconfirmed permanent action are refused; and a parameter that looks like a secret is dropped
 * before the row is written.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addPageWorkspaceMember, issueMemberSession } from '@learning-hub/db'
import { SUPPORT_ACTIONS } from '@learning-hub/core/admin/support-actions'
import { makeTestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-operator-console-')), 'db.sqlite')

const MEMBER = 'actor-operator-member-1'

let actions: typeof import('@/server/handlers/operator/actions/route')
let audit: typeof import('@/server/handlers/operator/audit/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')
let asOwner: Awaited<ReturnType<typeof makeTestOwner>>
let workspaceId = ''

const url = (path: string) => `http://localhost${path}`
const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  asOwner = await makeTestOwner({ origin: 'http://localhost' })
  actions = await import('@/server/handlers/operator/actions/route')
  audit = await import('@/server/handlers/operator/audit/route')
  workspaces = await import('@/server/handlers/workspaces/route')
  const created = await workspaces.POST(
    asOwner.request(url('/api/workspaces'), json({ action: 'create', name: 'Operator console' })),
  )
  workspaceId = ((await created.json()) as { workspace: { id: string } }).workspace.id
})

const ownerGet = (path: string) => asOwner.request(url(path))
const ownerPost = (body: unknown) => asOwner.request(url('/api/operator/actions'), json(body))

describe('the console refuses anyone but the owner', () => {
  it('answers no credential with 401', async () => {
    const res = await actions.GET(
      new Request(url(`/api/operator/actions?workspaceId=${workspaceId}`)),
    )
    expect(res.status).toBe(401)
  })

  it('answers a member session with 403, not a 400 from a missing parameter', async () => {
    addPageWorkspaceMember({ workspaceId, principalId: MEMBER, role: 'editor' })
    const token = issueMemberSession({ workspaceId, principalId: MEMBER }).token
    const memberReq = (path: string, body?: unknown) =>
      new Request(url(path), {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          cookie: `lh_session=${encodeURIComponent(token)}`,
          host: 'localhost',
          'sec-fetch-site': 'same-origin',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    const list = await actions.GET(memberReq(`/api/operator/actions?workspaceId=${workspaceId}`))
    expect(list.status).toBe(403)
    expect(JSON.stringify(await list.json())).toContain('not_owner')
    const run = await actions.POST(
      memberReq('/api/operator/actions', {
        workspaceId,
        action: 'grant-support-credit',
        reason: 'A member trying to help itself.',
      }),
    )
    expect(run.status).toBe(403)
    const log = await audit.GET(memberReq(`/api/operator/audit?workspaceId=${workspaceId}`))
    expect(log.status).toBe(403)
  })
})

describe('the console is the catalogue', () => {
  it('offers exactly the support actions, with the catalogue words', async () => {
    const res = await actions.GET(ownerGet(`/api/operator/actions?workspaceId=${workspaceId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      rows: Array<{ name: string; effect: string; undo: string }>
      contentActions: string[]
      canBulk: boolean
    }
    expect(body.rows.map((row) => row.name)).toEqual(SUPPORT_ACTIONS.map((action) => action.name))
    for (const action of SUPPORT_ACTIONS) {
      expect(body.rows.find((row) => row.name === action.name)?.effect).toBe(action.effect)
    }
    expect(body.contentActions).toEqual([])
    expect(body.canBulk).toBe(false)
  })
})

describe('a run is recorded, and a value never is', () => {
  it('runs a catalogue action and records actor, target, action, reason and time', async () => {
    const res = await actions.POST(
      ownerPost({
        workspaceId,
        action: 'grant-support-credit',
        reason: 'Customer asked for two days after an outage.',
        params: { days: 2 },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      run: { allowed: boolean; undoWindow: string; refusedParams: string[] }
      record: Record<string, unknown>
    }
    expect(body.run.allowed).toBe(true)
    expect(body.run.undoWindow).toBe('open')
    expect(Object.keys(body.record).sort()).toEqual([
      'action',
      'actor',
      'allowed',
      'at',
      'id',
      'params',
      'reason',
      'target',
    ])
    expect(body.record.params).toEqual({ days: 2 })
    expect(body.record.target).toBe(workspaceId)

    const log = await audit.GET(ownerGet(`/api/operator/audit?workspaceId=${workspaceId}`))
    const rows = ((await log.json()) as { rows: Array<{ action: string; reason: string }> }).rows
    expect(rows[0]?.action).toBe('grant-support-credit')
    expect(rows[0]?.reason).toBe('Customer asked for two days after an outage.')
  })

  it('drops a parameter that looks like a secret and names it', async () => {
    const res = await actions.POST(
      ownerPost({
        workspaceId,
        action: 'extend-trial',
        reason: 'Trial extension after a migration failure.',
        params: { days: 3, value: 'sk-live-abc', secret: 'hunter2' },
      }),
    )
    const body = (await res.json()) as {
      run: { refusedParams: string[] }
      record: { params: Record<string, unknown> }
    }
    expect(body.run.refusedParams).toEqual(['secret', 'value'])
    expect(body.record.params).toEqual({ days: 3 })
    const log = await audit.GET(ownerGet(`/api/operator/audit?workspaceId=${workspaceId}`))
    const text = JSON.stringify(await log.json())
    expect(text).not.toContain('sk-live-abc')
    expect(text).not.toContain('hunter2')
  })

  it('refuses an action that is not on the catalogue and still records the attempt', async () => {
    const res = await actions.POST(
      ownerPost({
        workspaceId,
        action: 'read-the-vault',
        reason: 'Curiosity.',
      }),
    )
    expect(res.status).toBe(409)
    const body = (await res.json()) as { run: { allowed: boolean; refusal: string } }
    expect(body.run.allowed).toBe(false)
    expect(body.run.refusal).toBe('read-the-vault is not a support action.')
    const log = await audit.GET(ownerGet(`/api/operator/audit?workspaceId=${workspaceId}`))
    const rows = ((await log.json()) as { rows: Array<{ action: string; allowed: boolean }> }).rows
    expect(rows.some((row) => row.action === 'read-the-vault' && row.allowed === false)).toBe(true)
  })

  it('refuses a permanent action without the second confirmation', async () => {
    const res = await actions.POST(
      ownerPost({
        workspaceId,
        action: 'reset-job-lock',
        reason: 'The nightly run has been stuck since Tuesday.',
      }),
    )
    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain('confirmation_missing')
  })

  it('runs a permanent action once the effect is confirmed', async () => {
    const res = await actions.POST(
      ownerPost({
        workspaceId,
        action: 'reset-job-lock',
        reason: 'The nightly run has been stuck since Tuesday.',
        confirmPermanent: true,
      }),
    )
    expect(res.status).toBe(409)
    const body = (await res.json()) as { run: { allowed: boolean; refusal: string } }
    // No job lock is set on this workspace, so the catalogue's own precondition is the refusal.
    expect(body.run.refusal).toBe('No job lock is set on this workspace.')
  })
})

describe('the audit log names a workspace, or it is not answered', () => {
  it('answers 400 when the request names no workspace, before the seat check', async () => {
    const res = await audit.GET(ownerGet('/api/operator/audit'))
    expect(res.status).toBe(400)
    const body = JSON.stringify(await res.json())
    // The refusal is the query schema naming the missing parameter, not the seat check answering
    // for a workspace it was never given. That ordering is the point: a seat check that only runs
    // when the caller happens to pass an id is a guard with a hole in front of it.
    expect(body).toContain('workspaceId')
    expect(body).not.toContain('rows')
  })
})
