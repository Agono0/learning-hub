/** Lane L7 storage: migrations 100-102, automation rules and runs, webhooks, API keys. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import * as auto from '../src/repos/automations'
import * as hooks from '../src/repos/webhooks'
import * as keys from '../src/repos/api-keys'
import { runKey } from '@learning-hub/core/automations'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7-')), 'db.sqlite') })
}

const draft = {
  name: 'Tell me',
  trigger: { type: 'event', event: 'quest.completed' },
  conditions: [],
  actions: [{ type: 'send_notification', params: { title: 'hi' } }],
}

describe('migrations', () => {
  it('100-102 are registered in order', () => {
    assertMigrationOrder(MIGRATIONS)
    for (const id of [100, 101, 102, 223, 224])
      expect(MIGRATIONS.some((m) => m.id === id)).toBe(true)
  })
})

describe('automation rules and runs', () => {
  it('creates disabled, validates, and finds by event once enabled', async () => {
    const db = await setup()
    expect(() =>
      auto.createRule(
        {
          workspaceId: 'w',
          ownerId: 'u',
          draft: { ...draft, trigger: { type: 'event', event: 'billing.x' } },
        },
        db,
      ),
    ).toThrow(/cannot be used/)
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft }, db)
    expect(r.enabled).toBe(false)
    expect(auto.listRulesForEvent('quest.completed', db)).toHaveLength(0)
    auto.setEnabled(r.id, true, db)
    expect(auto.listRulesForEvent('quest.completed', db).map((x) => x.id)).toEqual([r.id])
    auto.pauseRule(r.id, 'failures', db)
    expect(auto.listRulesForEvent('quest.completed', db)).toHaveLength(0)
    expect(auto.getRule(r.id, db)?.pausedReason).toBe('failures')
    // Editing clears a failure pause but a person must still turn it back on.
    auto.updateRule(r.id, { ...draft, name: 'Renamed' }, db)
    expect(auto.getRule(r.id, db)).toMatchObject({
      name: 'Renamed',
      pausedReason: null,
      enabled: false,
    })
  })
  it('deduplicates runs by key and tracks retries and failure streaks', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft }, db)
    const a = auto.claimRun({ ruleId: r.id, workspaceId: 'w', sourceId: 'e1', now: 1 }, db)
    expect(a?.runKey).toBe(runKey(r.id, 'e1'))
    expect(auto.claimRun({ ruleId: r.id, workspaceId: 'w', sourceId: 'e1' }, db)).toBeNull()
    expect(auto.hasRun(r.id, 'e1', db)).toBe(true)
    auto.finishRun(
      a!.id,
      {
        outcome: 'failed',
        retryable: true,
        steps: [{ index: 0, type: 'x', outcome: 'failed', message: 'down', params: {} }],
      },
      { retryAt: 100, now: 2 },
      db,
    )
    expect(auto.dueRetries(99, db)).toHaveLength(0)
    expect(auto.dueRetries(100, db)).toHaveLength(1)
    auto.finishRun(a!.id, { outcome: 'failed', retryable: false, steps: [] }, { now: 3 }, db)
    expect(auto.consecutiveFailures(r.id, db)).toBe(1)
    const b = auto.claimRun({ ruleId: r.id, workspaceId: 'w', sourceId: 'e2', now: 5 }, db)!
    auto.finishRun(b.id, { outcome: 'success', retryable: false, steps: [] }, { now: 6 }, db)
    expect(auto.consecutiveFailures(r.id, db)).toBe(0)
    expect(auto.countRunsSince('w', 0, db)).toBe(2)
  })
  it('pauses a leaving owner’s rules and reassigns paused', async () => {
    const db = await setup()
    const r = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft }, db)
    auto.setEnabled(r.id, true, db)
    expect(auto.pauseRulesOfOwner('w', 'u', db)).toBe(1)
    expect(auto.getRule(r.id, db)?.pausedReason).toBe('owner-left')
    const moved = auto.reassignRule(r.id, 'v', db)
    expect(moved).toMatchObject({ ownerId: 'v', pausedReason: null, enabled: false })
    expect(auto.deleteRule(r.id, db)).toBe(true)
    expect(auto.getRule(r.id, db)).toBeNull()
  })
})

describe('webhooks', () => {
  it('returns the secret once and no read path leaks it', async () => {
    const db = await setup()
    const { endpoint, secret } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'] },
      db,
    )
    expect(secret.startsWith('whsec_')).toBe(true)
    const reads = JSON.stringify([
      hooks.listEndpoints('w', db),
      hooks.getEndpoint(endpoint.id, 'w', db),
      endpoint,
    ])
    expect(reads).not.toContain(secret)
    expect(reads).not.toContain('secretEnc')
    expect(hooks.secretsForDelivery(endpoint.id, db)).toEqual([secret])
    expect(hooks.getEndpoint(endpoint.id, 'other', db)).toBeNull()
  })
  it('refuses bad URLs and events at save time', async () => {
    const db = await setup()
    expect(() =>
      hooks.createEndpoint(
        { workspaceId: 'w', url: 'http://x.example.com', events: ['goal.completed'] },
        db,
      ),
    ).toThrow()
    expect(() =>
      hooks.createEndpoint(
        { workspaceId: 'w', url: 'https://x.example.com', events: ['bogus'] },
        db,
      ),
    ).toThrow(/Unknown/)
  })
  it('rotation keeps both secrets until the overlap ends', async () => {
    const db = await setup()
    const { endpoint, secret } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'], now: 0 },
      db,
    )
    const rot = hooks.rotateEndpointSecret(endpoint.id, 'w', db, 1000)!
    expect(rot.endpoint.rotating).toBe(true)
    expect(hooks.secretsForDelivery(endpoint.id, db, 2000)).toEqual([rot.secret, secret])
    expect(hooks.secretsForDelivery(endpoint.id, db, 1000 + 25 * 3_600_000)).toEqual([rot.secret])
  })
  it('auto-disables once, ignores tests, and re-enable resets', async () => {
    const db = await setup()
    const { endpoint } = hooks.createEndpoint(
      { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'] },
      db,
    )
    hooks.updateEndpoint(endpoint.id, 'w', { failureThreshold: 3 }, db)
    hooks.recordAttempt(
      { endpointId: endpoint.id, eventId: 'e', attempt: 1, ok: false, test: true, now: 1 },
      db,
    )
    let disabled = 0
    for (let i = 0; i < 5; i++) {
      const r = hooks.recordAttempt(
        {
          endpointId: endpoint.id,
          eventId: `e${i}`,
          attempt: 1,
          ok: false,
          responseStatus: 500,
          now: 10 + i,
        },
        db,
      )
      if (r.justDisabled) disabled++
    }
    expect(disabled).toBe(1)
    const ep = hooks.getEndpoint(endpoint.id, 'w', db)!
    expect(ep).toMatchObject({ enabled: false, lastFailureReason: 'status 500' })
    expect(hooks.endpointsForEvent('w', 'goal.completed', db)).toHaveLength(0)
    const back = hooks.updateEndpoint(endpoint.id, 'w', { enabled: true }, db)!
    expect(back).toMatchObject({ enabled: true, failureCount: 0, disabledAt: null })
    expect(hooks.listDeliveries(endpoint.id, 50, db).length).toBeGreaterThan(5)
  })
  it('seals and unseals, and rejects a tampered value', async () => {
    const db = await setup()
    const s = hooks.seal('hello', db)
    expect(s).not.toContain('hello')
    expect(hooks.unseal(s, db)).toBe('hello')
    const parts = s.split('.')
    parts[2] = Buffer.alloc(16, 1).toString('base64')
    expect(() => hooks.unseal(parts.join('.'), db)).toThrow()
  })
  it('streams events with a cursor, retention and a backlog preview', async () => {
    const db = await setup()
    const now = 10 * 24 * 3_600_000
    hooks.appendEvent({ workspaceId: 'w', type: 'goal.completed', data: {}, now: 1 }, db) // past retention
    for (let i = 0; i < 5; i++)
      hooks.appendEvent(
        {
          workspaceId: 'w',
          type: i % 2 ? 'goal.completed' : 'habit.checked',
          data: { i },
          now: now - 1000 + i,
        },
        db,
      )
    const p1 = hooks.readEvents('w', { limit: 2, now }, db)
    if ('error' in p1) throw new Error('cursor')
    expect(p1.events).toHaveLength(2)
    const p2 = hooks.readEvents('w', { limit: 10, cursor: p1.next!, now }, db)
    if ('error' in p2) throw new Error('cursor')
    expect(p2.events).toHaveLength(3)
    expect(hooks.readEvents('w', { cursor: '??', now }, db)).toEqual({ error: 'bad_cursor' })
    const only = hooks.readEvents('w', { types: ['goal.completed'], now }, db)
    if ('error' in only) throw new Error('cursor')
    expect(only.events).toHaveLength(2)
    expect(hooks.backlogPreview('w', ['goal.completed'], now - 2000, db).count).toBe(2)
    expect(hooks.pruneEvents(now, db)).toBe(1)
  })

  /**
   * Install-wide by design (#5173): retention is a time rule over `hub_events` and every workspace's
   * events age out the same way, so one call prunes them all. A session-facing caller would delete
   * another workspace's events, which is why this shape is pinned here.
   */
  it('prunes every workspace in one call, which is why a route cannot use it as it stands', async () => {
    const db = await setup()
    const now = 10 * 24 * 3_600_000
    hooks.appendEvent({ workspaceId: 'w-one', type: 'goal.completed', data: {}, now: 1 }, db)
    hooks.appendEvent({ workspaceId: 'w-two', type: 'goal.completed', data: {}, now: 1 }, db)
    hooks.appendEvent({ workspaceId: 'w-two', type: 'goal.completed', data: {}, now }, db)
    expect(hooks.pruneEvents(now, db)).toBe(2)
    const left = hooks.readEvents('w-two', { now }, db)
    if ('error' in left) throw new Error('cursor')
    expect(left.events).toHaveLength(1)
  })
})

describe('API keys', () => {
  const active = () => true
  it('shows the value once; reads never carry it or the hash', async () => {
    const db = await setup()
    const { key, value } = keys.createApiKey(
      { workspaceId: 'w', principalId: 'u', label: 'ci', scopes: ['row:write'] },
      db,
    )
    const reads = JSON.stringify([keys.listApiKeys('w', db), keys.getApiKey(key.id, 'w', db)])
    expect(reads).not.toContain(value)
    expect(reads).not.toContain('"hash"')
    expect(reads).toContain(key.prefix)
  })
  it('authenticates, records last use, and refuses revoked, expired and removed principals', async () => {
    const db = await setup()
    const a = keys.createApiKey(
      { workspaceId: 'w', principalId: 'u', label: 'a', scopes: ['row:read'], now: 0 },
      db,
    )
    const ok = keys.authenticateKey(
      a.value,
      { route: 'GET /api/v1/rows', now: 5, principalActive: active },
      db,
    )
    expect(ok.ok).toBe(true)
    expect(keys.getApiKey(a.key.id, 'w', db)).toMatchObject({
      lastUsedAt: 5,
      lastUsedRoute: 'GET /api/v1/rows',
    })
    expect(
      keys.authenticateKey(a.value, { route: 'x', now: 5, principalActive: () => false }, db),
    ).toEqual({ ok: false, refusal: 'principal_removed' })
    keys.revokeApiKey(a.key.id, 'w', db)
    expect(
      keys.authenticateKey(a.value, { route: 'x', now: 6, principalActive: active }, db),
    ).toEqual({ ok: false, refusal: 'revoked' })
    const e = keys.createApiKey(
      {
        workspaceId: 'w',
        principalId: 'u',
        label: 'e',
        scopes: ['row:read'],
        expiresAt: 100,
        now: 0,
      },
      db,
    )
    expect(
      keys.authenticateKey(e.value, { route: 'x', now: 100, principalActive: active }, db),
    ).toEqual({ ok: false, refusal: 'expired' })
    expect(
      keys.authenticateKey(
        'lhk_aaaaaaaa_bbbbbbbbbbbbbbbbbbbbbbbb',
        { route: 'x', principalActive: active },
        db,
      ),
    ).toEqual({ ok: false, refusal: 'unknown' })
  })
  it('narrows freely, widens only interactively, rotates in one step', async () => {
    const db = await setup()
    const a = keys.createApiKey(
      { workspaceId: 'w', principalId: 'u', label: 'a', scopes: ['row:write', 'page:read'] },
      db,
    )
    expect(
      keys.setApiKeyScopes(a.key.id, 'w', ['row:read'], { interactive: false }, db)?.scopes,
    ).toEqual(['row:read'])
    expect(() =>
      keys.setApiKeyScopes(a.key.id, 'w', ['row:write'], { interactive: false }, db),
    ).toThrow(/session/)
    expect(
      keys.setApiKeyScopes(a.key.id, 'w', ['row:write'], { interactive: true }, db)?.scopes,
    ).toEqual(['row:write'])
    const rot = keys.rotateApiKey(a.key.id, 'w', 'u', db)!
    expect(rot.value).not.toBe(a.value)
    expect(
      keys.authenticateKey(a.value, { route: 'x', principalActive: active }, db),
    ).toMatchObject({ ok: false, refusal: 'revoked' })
    expect(keys.authenticateKey(rot.value, { route: 'x', principalActive: active }, db).ok).toBe(
      true,
    )
    expect(() =>
      keys.createApiKey(
        { workspaceId: 'w', principalId: 'u', label: 'x', scopes: ['key:write'] },
        db,
      ),
    ).toThrow(/not available/)
  })
})

describe('rule template provenance (AUA-003)', () => {
  it('stores the template id and version for explanation, and nothing links back', async () => {
    const db = await setup()
    const r = auto.createRule(
      { workspaceId: 'w', ownerId: 'u', draft, template: { id: 'weekly-review', version: 1 } },
      db,
    )
    expect(r.templateId).toBe('weekly-review')
    expect(r.templateVersion).toBe(1)
    // An authored rule carries no provenance.
    const plain = auto.createRule({ workspaceId: 'w', ownerId: 'u', draft }, db)
    expect(plain.templateId).toBeNull()
    expect(plain.templateVersion).toBeNull()
  })
})
