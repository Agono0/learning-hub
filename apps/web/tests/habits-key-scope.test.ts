/**
 * A key's scopes bound what it can do on the habits routes (#2579, #3130).
 *
 * Before: no habits handler asked for a capability, so any key the owner had issued reached all
 * twelve methods whatever its scopes said, and GET /api/habits returned every habit. The only
 * thing keeping a member out was the owner-only default in requirePrincipal, which has nothing to
 * do with habits. Now the reads ask for `habits.read` and the writes for `habits.write`. No scope
 * translates to either, so no key holds them; the owner's own session does.
 *
 * Written to fail on the previous handlers (code reading of the diff; never executed locally).
 * Same shape as api-keys-scope-bound.test.ts.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-habits-key-')), 'h.db')

type Handler = (req: Request, ctx: { params: Promise<{ id: string }> }) => Promise<Response>
type Call = { name: string; method: string; path: string; handler: Handler }

let owner: TestOwner
let keys: Record<string, string>
let calls: Call[]

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const workspaceId = db.createWorkspace({
    name: 'Habits keys',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  const mint = (label: string, scopes: string[]) =>
    db.apiKeysRepo.createApiKey({ workspaceId, principalId: owner.actorId, label, scopes }).value
  keys = {
    automation: mint('automations only', ['automation:read']),
    deckRead: mint('deck reader', ['deck:read']),
    deckWrite: mint('deck writer', ['deck:write']),
  }

  const list = await import('../src/server/handlers/habits/route')
  const one = await import('../src/server/handlers/habits/[id]/route')
  const plan = await import('../src/server/handlers/habits/[id]/plan/route')
  const insights = await import('../src/server/handlers/habits/[id]/insights/route')
  const entries = await import('../src/server/handlers/habits/[id]/entries/route')
  const checkin = await import('../src/server/handlers/habits/checkin/route')
  const reminders = await import('../src/server/handlers/habits/reminders/route')
  const practiceOff = await import('../src/server/handlers/habits/practice-off/route')
  const sessionTime = await import('../src/server/handlers/habits/session-time/route')
  const c = (name: string, method: string, path: string, handler: unknown): Call => ({
    name,
    method,
    path,
    handler: handler as Handler,
  })
  calls = [
    c('list', 'GET', '/api/habits', list.GET),
    c('create', 'POST', '/api/habits', list.POST),
    c('patch', 'PATCH', '/api/habits/1', one.PATCH),
    c('delete', 'DELETE', '/api/habits/1', one.DELETE),
    c('plan get', 'GET', '/api/habits/1/plan', plan.GET),
    c('plan put', 'PUT', '/api/habits/1/plan', plan.PUT),
    c('insights', 'GET', '/api/habits/1/insights', insights.GET),
    c('entries', 'POST', '/api/habits/1/entries', entries.POST),
    c('checkin', 'POST', '/api/habits/checkin', checkin.POST),
    c('reminders', 'GET', '/api/habits/reminders', reminders.GET),
    c('practice-off', 'POST', '/api/habits/practice-off', practiceOff.POST),
    c('session-time', 'GET', '/api/habits/session-time', sessionTime.GET),
  ]
})

describe('habits routes and API key scopes', () => {
  it('no scope a key can hold translates to a habits capability', () => {
    const held = capabilitiesForScopes(allScopes())
    expect(held).not.toContain('habits.read')
    expect(held).not.toContain('habits.write')
  })

  it('refuses every key on every habits method, whatever its scope', async () => {
    for (const call of calls) {
      for (const [label, key] of Object.entries(keys)) {
        const res = await call.handler(
          new Request(`http://localhost:3000${call.path}`, {
            method: call.method,
            headers: owner.bearer(key),
          }),
          ctx('1'),
        )
        expect(res.status, `${call.name} with the ${label} key`).toBe(403)
        const body = (await res.json()) as { code?: string }
        expect(body.code, `${call.name} with the ${label} key`).toBe('capability_missing')
      }
    }
  })

  it('still serves the owner session', async () => {
    const list = calls[0]!
    const res = await list.handler(owner.request('/api/habits'), ctx('1'))
    expect(res.status).toBe(200)
  })
})
