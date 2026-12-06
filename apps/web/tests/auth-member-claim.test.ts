/**
 * The member claim check (`apps/web/src/lib/auth.ts`, `assertMemberClaim`).
 *
 * `actorId` on a workspace-admin body names a MEMBER row, and the check is that the row carries the
 * caller's actor id. The case this file exists for is an id that resolves to no member at all: it
 * named nobody, so there was nothing it could match, and sending one satisfied the check.
 *
 * Four answers, held apart: the caller's own row is accepted, an id that matches no row is refused,
 * a real row from another workspace is refused, and an absent claim is still no claim - which is
 * the contract `admin/settings` relies on when it falls back to the principal for a body that sends
 * no `actorId`.
 *
 * Set `LEARNING_HUB_DB` before importing anything that opens the database, as the sibling suites do.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerActorId, ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-claim-')), 'claim.db')

let db: typeof import('@learning-hub/db')
let auth: typeof import('@/lib/auth')
let api: typeof import('@/lib/api')

let principal: ReturnType<typeof import('@/lib/auth').requirePrincipal>
let workspaceId: string
let ownMemberId: string
let otherWorkspaceId: string
let otherMemberId: string

/** Run the check and hand back what it threw, so a test can assert on the refusal itself. */
function refusal(run: () => void): { status?: number; code?: string } | null {
  try {
    run()
    return null
  } catch (error) {
    return error as { status?: number; code?: string }
  }
}

beforeAll(async () => {
  db = await import('@learning-hub/db')
  auth = await import('@/lib/auth')
  api = await import('@/lib/api')

  const mine = db.createWorkspace({
    name: 'Claim Check',
    slug: `claim-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: ownerActorId(),
    creatorEmail: 'owner@claim.test',
    creatorLanguage: 'en',
  })
  workspaceId = mine.workspaceId
  const own = db.memberIdForActor(workspaceId, ownerActorId())
  if (!own) throw new Error('the created workspace has no member row for its creator')
  ownMemberId = own

  // A second workspace whose owner member row is linked to a different actor, so the id is real
  // and belongs somewhere else.
  const other = db.createWorkspace({
    name: 'Claim Check Other',
    slug: `claim-${Math.random().toString(36).slice(2, 8)}`,
    creatorId: 'actor-someone-else',
    creatorEmail: 'other@claim.test',
    creatorLanguage: 'en',
  })
  otherWorkspaceId = other.workspaceId
  const otherRow = db.memberIdForActor(otherWorkspaceId, 'actor-someone-else')
  if (!otherRow) throw new Error('the second workspace has no member row for its creator')
  otherMemberId = otherRow

  principal = auth.requirePrincipal(
    new Request('http://localhost/api/workspaces/invites', { headers: ownerHeaders() }),
  )
})

describe('assertMemberClaim', () => {
  it('accepts the caller own member row', () => {
    expect(() => auth.assertMemberClaim(principal, workspaceId, ownMemberId)).not.toThrow()
  })

  it('refuses a member id that resolves to no row', () => {
    const error = refusal(() =>
      auth.assertMemberClaim(principal, workspaceId, 'member-that-does-not-exist'),
    )
    expect(error).toBeInstanceOf(api.ApiError)
    expect(error?.status).toBe(403)
    expect(error?.code).toBe('actor_mismatch')
  })

  it('refuses a real member id from another workspace', () => {
    const error = refusal(() => auth.assertMemberClaim(principal, workspaceId, otherMemberId))
    expect(error).toBeInstanceOf(api.ApiError)
    expect(error?.status).toBe(403)
    expect(error?.code).toBe('actor_mismatch')
  })

  it('treats an absent claim as no claim', () => {
    expect(() => auth.assertMemberClaim(principal, workspaceId, null)).not.toThrow()
    expect(() => auth.assertMemberClaim(principal, workspaceId, undefined)).not.toThrow()
  })
})
