/**
 * The two self views are the caller's own record: a member session reaches them, the record is the
 * caller's own even when the request names another member, and a caller with no seat gets an empty
 * list rather than a refusal.
 *
 * Driven through the handlers with real member sessions and a real audit event on the member's own
 * line.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  addPageWorkspaceMember,
  createPageWorkspace,
  ensureMemberWithHandle,
  getDb,
  issueMemberSession,
} from '@learning-hub/db'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { memberSession } from './helpers/member-session'
import { seatOwnerIn } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-self-record-')), 'db.sqlite')

const url = (p: string) => `http://localhost${p}`

type Handlers = {
  reads: typeof import('@/server/handlers/me/reads/route')
  audit: typeof import('@/server/handlers/me/audit/route')
}

let H: Handlers
let W = ''
let memberA = ''
let memberB = ''
const tokens: Record<string, string> = {}
const PAGE = 'page-self-view-0001'

const as = (who: string, p: string) =>
  new Request(url(p), {
    headers: {
      cookie: tokens[who] as string,
      host: 'localhost',
      'sec-fetch-site': 'same-origin',
    },
  })

beforeAll(async () => {
  H = {
    reads: await import('@/server/handlers/me/reads/route'),
    audit: await import('@/server/handlers/me/audit/route'),
  }
  // One id that is both a page workspace (where a member's page seat lives) and a workspace row
  // (where the member's own record lives).
  W = createPageWorkspace('Self views').id
  await seatOwnerIn(W)
  memberA = ensureMemberWithHandle({
    workspaceId: W,
    actorId: 'actor_self_a',
    email: 'a@example.test',
    displayName: 'A',
    handle: 'member_self_a',
    role: 'viewer',
  }).memberId
  memberB = ensureMemberWithHandle({
    workspaceId: W,
    actorId: 'actor_self_b',
    email: 'b@example.test',
    displayName: 'B',
    handle: 'member_self_b',
    role: 'viewer',
  }).memberId
  // The page seat is what a member session is minted from; the member row is what the self views
  // read the caller's own line through.
  for (const actor of ['actor_self_a', 'actor_self_b'])
    addPageWorkspaceMember({ workspaceId: W, principalId: actor, role: 'viewer' })
  // The member's own line, written the way the read audit writes it.
  appendAuditEvent(getDb(), { workspaceId: W, actor: memberA, action: 'page.read', target: PAGE })
  for (const [who, actor] of [
    ['a', 'actor_self_a'],
    ['b', 'actor_self_b'],
  ] as const)
    tokens[who] =
      `lh_session=${encodeURIComponent(issueMemberSession({ workspaceId: W, principalId: actor }).token)}`
  // A member of another workspace holds a session but no seat in this one.
  const elsewhere = createPageWorkspace('Elsewhere').id
  await seatOwnerIn(elsewhere)
  tokens.no_seat = (await memberSession('actor_without_a_seat', { workspaceId: elsewhere })).cookie
})

it('returns the caller their own record and an empty list to a caller with no seat', async () => {
  const mine = await H.reads.GET(as('a', `/api/me/reads?workspaceId=${W}`))
  expect(mine.status).toBe(200)
  const reads = (await mine.json()) as { reads: { pageId: string }[] }
  expect(reads.reads.map((row) => row.pageId)).toEqual([PAGE])

  const other = await H.reads.GET(as('b', `/api/me/reads?workspaceId=${W}`))
  expect(other.status).toBe(200)
  expect(((await other.json()) as { reads: unknown[] }).reads).toEqual([])

  const noSeat = await H.reads.GET(as('no_seat', `/api/me/reads?workspaceId=${W}`))
  expect(noSeat.status).toBe(200)
  expect(((await noSeat.json()) as { reads: unknown[] }).reads).toEqual([])

  const auditMine = await H.audit.GET(as('a', `/api/me/audit?workspaceId=${W}`))
  expect(auditMine.status).toBe(200)
  expect(JSON.stringify(await auditMine.json())).toContain(PAGE)

  const auditOther = await H.audit.GET(as('b', `/api/me/audit?workspaceId=${W}`))
  expect(auditOther.status).toBe(200)
  expect(JSON.stringify(await auditOther.json())).not.toContain(PAGE)

  const auditNoSeat = await H.audit.GET(as('no_seat', `/api/me/audit?workspaceId=${W}`))
  expect(auditNoSeat.status).toBe(200)
  expect(JSON.stringify(await auditNoSeat.json())).not.toContain(PAGE)
})
