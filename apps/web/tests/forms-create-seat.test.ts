/**
 * Creating a form is a write into a workspace, so the caller needs a seat in it.
 *
 * `POST /api/forms` checked the owner claim and nothing else, so a signed-in principal with a seat
 * in workspace A could create a form row naming workspace B: a write into another workspace's data
 * by someone who is not a member of it. Publishing that form already answered not-found for the
 * same caller (`handlers/forms/[id]/publish/route.ts`, `requireWorkspaceMember`), so the two routes
 * disagreed about one rule. The create now asks the same function publish asks.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders, ownerActorId } from './helpers/principal'
import { seatWorkspace } from './helpers/workspace-fixture'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-create-seat-')), 'seat.db')

const url = (p: string) => `http://create-seat.test${p}`
const post = (body: unknown) =>
  new Request(url('/api/forms'), {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const body = (workspaceId: string) => ({
  databaseId: 'db-seat',
  workspaceId,
  ownerId: ownerActorId(),
  title: 'Survey',
})

let forms: typeof import('@/server/handlers/forms/route')

beforeAll(async () => {
  forms = await import('@/server/handlers/forms/route')
})

describe('creating a form where the caller has no seat', () => {
  it('refuses, and says which rule refused', async () => {
    const res = await forms.POST(post(body('ws-no-seat')))
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('wrong_workspace')
  })

  it('still creates in a workspace the caller has a seat in', async () => {
    seatWorkspace('ws-seated')
    const res = await forms.POST(post(body('ws-seated')))
    expect(res.status).toBe(201)
    const form = (await res.json()) as { workspaceId: string; id: string }
    expect(form.workspaceId).toBe('ws-seated')
    expect(form.id).toMatch(/^form_/)
  })
})
