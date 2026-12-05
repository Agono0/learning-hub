/** The habits routes ask for a capability, and only the habit scopes carry it. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { apiKeysRepo, createWorkspace } from '@learning-hub/db'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi/scopes'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-habits-cap-')), 'db.sqlite')

let owner: TestOwner
let HABITS: typeof import('@/server/handlers/habits/route')
let REMINDERS: typeof import('@/server/handlers/habits/reminders/route')
let CHECKIN: typeof import('@/server/handlers/habits/checkin/route')
let keys: string[] = []

const req = (path: string, method: string, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(method === 'GET' ? {} : { body: '{}' }),
  })

beforeAll(async () => {
  owner = await makeTestOwner()
  HABITS = await import('@/server/handlers/habits/route')
  REMINDERS = await import('@/server/handlers/habits/reminders/route')
  CHECKIN = await import('@/server/handlers/habits/checkin/route')
  const ws = createWorkspace({
    name: 'Habits',
    slug: 'habits-cap',
    creatorId: 'u-habits',
    creatorEmail: 'o@habits.test',
    creatorLanguage: 'en',
  }).workspaceId as string
  keys = ['page:write', 'page:read', 'exam:write'].map(
    (scope) =>
      apiKeysRepo.createApiKey({ workspaceId: ws, principalId: owner.actorId, label: scope, scopes: [scope] })
        .value,
  )
})

describe('habits routes', () => {
  it('admit a key that holds the habit scopes, and only for what each holds', async () => {
    const ws = createWorkspace({
      name: 'Habits keys',
      slug: 'habits-cap-keys',
      creatorId: 'u-habits-keys',
      creatorEmail: 'o@habits-keys.test',
      creatorLanguage: 'en',
    }).workspaceId as string
    const mint = (scope: string) =>
      apiKeysRepo.createApiKey({ workspaceId: ws, principalId: owner.actorId, label: scope, scopes: [scope] })
        .value
    const reader = owner.bearer(mint('habit:read'))
    const writer = owner.bearer(mint('habit:write'))
    expect((await HABITS.GET(req('/api/habits', 'GET', reader))).status).toBe(200)
    expect((await HABITS.POST(req('/api/habits', 'POST', reader))).status).toBe(403)
    expect((await HABITS.GET(req('/api/habits', 'GET', writer))).status).toBe(200)
    // Past the check an empty body is a validation error, not a refusal.
    expect((await HABITS.POST(req('/api/habits', 'POST', writer))).status).toBe(400)
  })

  it('only the two habit scopes translate to the habits capabilities', () => {
    const holders = (cap: string) =>
      allScopes().filter((scope) => capabilitiesForScopes([scope]).includes(cap))
    // The write scope implies the read scope, so it carries both names; nothing else carries either.
    expect(holders('habits.read').sort()).toEqual(['habit:read', 'habit:write'])
    expect(holders('habits.write')).toEqual(['habit:write'])
    expect(capabilitiesForScopes(['habit:read'])).toEqual(['habits.read'])
    expect(capabilitiesForScopes(['habit:write'])).toEqual(['habits.read', 'habits.write'])
  })

  it('refuse no credentials and every key whose scopes are not the habit scopes', async () => {
    expect((await HABITS.GET(req('/api/habits', 'GET'))).status).toBe(401)
    for (const key of keys) {
      const h = owner.bearer(key)
      const read = await HABITS.GET(req('/api/habits', 'GET', h))
      expect(read.status).toBe(403)
      expect(((await read.json()) as { code?: string }).code).toBe('capability_missing')
      expect((await REMINDERS.GET(req('/api/habits/reminders', 'GET', h))).status).toBe(403)
      expect((await HABITS.POST(req('/api/habits', 'POST', h))).status).toBe(403)
      expect((await CHECKIN.POST(req('/api/habits/checkin', 'POST', h))).status).toBe(403)
    }
  })

  it('still answer the owner session', async () => {
    expect((await HABITS.GET(owner.request('/api/habits'))).status).toBe(200)
    expect((await REMINDERS.GET(owner.request('/api/habits/reminders'))).status).toBe(200)
  })
})
