/** WMG-001 to WMG-003 storage: replay, body trim, owner disable/enable, audited rotation. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { DELIVERY_BODY_RETENTION_MS } from '@learning-hub/core/webhooks'
import type { LearningHubDB } from '../src/index'
import * as hooks from '../src/repos/webhooks'
import { workspaceAuditLog } from '../src/schema'

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'l7wmg-')), 'db.sqlite') })
}

async function endpointWithDelivery(db: LearningHubDB, now: number) {
  const { endpoint, secret } = hooks.createEndpoint(
    { workspaceId: 'w', url: 'https://hooks.example.com/in', events: ['goal.completed'], now },
    db,
  )
  const { delivery } = hooks.recordAttempt(
    {
      endpointId: endpoint.id,
      eventId: 'evt_1',
      attempt: 1,
      ok: false,
      responseStatus: 500,
      nextAttemptAt: null,
      body: '{"x":1}',
      now,
    },
    db,
  )
  return { endpoint, secret, delivery }
}

const auditRows = (db: LearningHubDB, action: string) =>
  db.select().from(workspaceAuditLog).where(eq(workspaceAuditLog.action, action)).all()

describe('replay (WMG-002 rules 4 and 5)', () => {
  it('queues a retrying row due now with a derived key and the same body', async () => {
    const db = await setup()
    const now = Date.now()
    const { endpoint, delivery } = await endpointWithDelivery(db, now)
    const replay = hooks.replayDelivery(endpoint.id, delivery.id, { now }, db)
    expect(replay.status).toBe('retrying')
    expect(replay.nextAttemptAt).toBe(now)
    expect(replay.body).toBe('{"x":1}')
    expect(replay.eventId).toBe('evt_1')
    expect(replay.deliveryKey).toBe(`${delivery.deliveryKey}:replay:1`)
    // A replay of the replay derives from the original key and increments.
    const second = hooks.replayDelivery(endpoint.id, replay.id, { now }, db)
    expect(second.deliveryKey).toBe(`${delivery.deliveryKey}:replay:2`)
    // The sweep picks it up.
    expect(hooks.dueDeliveries(now, db).map((d) => d.id)).toContain(second.id)
  })
  it('is refused once the body was trimmed to metadata', async () => {
    const db = await setup()
    const now = Date.now()
    const { endpoint, delivery } = await endpointWithDelivery(db, now)
    hooks.trimDeliveryBodies({ now: now + DELIVERY_BODY_RETENTION_MS + 1 }, db)
    expect(hooks.getDelivery(endpoint.id, delivery.id, db)!.body).toBeNull()
    expect(() => hooks.replayDelivery(endpoint.id, delivery.id, {}, db)).toThrowError(
      /retention rule/,
    )
    expect(() => hooks.replayDelivery(endpoint.id, 'dlv_nope', {}, db)).toThrowError(
      /No such delivery/,
    )
  })
})

describe('body retention (WMG-002 rule 3)', () => {
  it('trims only bodies older than the window', async () => {
    const db = await setup()
    const now = Date.now()
    const { endpoint, delivery } = await endpointWithDelivery(
      db,
      now - DELIVERY_BODY_RETENTION_MS - 10,
    )
    const fresh = hooks.recordAttempt(
      {
        endpointId: endpoint.id,
        eventId: 'evt_2',
        attempt: 1,
        ok: true,
        body: '{"y":2}',
        now,
      },
      db,
    ).delivery
    expect(hooks.trimDeliveryBodies({ now }, db)).toBe(1)
    expect(hooks.getDelivery(endpoint.id, delivery.id, db)!.body).toBeNull()
    expect(hooks.getDelivery(endpoint.id, fresh.id, db)!.body).toBe('{"y":2}')
    expect(hooks.trimDeliveryBodies({ now }, db)).toBe(0)
  })
})

describe('disable and enable (WMG-003 rules 4, 5, 7 and 8)', () => {
  it('disables at once, keeps the log, writes an audit row, and re-enables clean', async () => {
    const db = await setup()
    const now = Date.now()
    const { endpoint, delivery } = await endpointWithDelivery(db, now)
    const off = hooks.setEndpointEnabled(endpoint.id, 'w', false, { actor: 'mem_1', now }, db)!
    expect(off.enabled).toBe(false)
    expect(off.disabledAt).toBe(now)
    expect(off.disabledReason).toBe('manual')
    // The delivery log survives.
    expect(hooks.listDeliveries(endpoint.id, 50, db).map((d) => d.id)).toContain(delivery.id)
    // A disabled endpoint's pending retries are dropped by the sweep.
    hooks.replayDelivery(endpoint.id, delivery.id, { now }, db)
    expect(hooks.dueDeliveries(now, db).length).toBe(1)
    const on = hooks.setEndpointEnabled(
      endpoint.id,
      'w',
      true,
      {
        actor: 'mem_2',
        now: now + 1000,
      },
      db,
    )!
    expect(on.enabled).toBe(true)
    expect(on.disabledAt).toBeNull()
    expect(on.failureCount).toBe(0)
    expect(on.failingSince).toBeNull()
    expect(hooks.getEndpoint(endpoint.id, 'w', db)!.enabled).toBe(true)
    const audits = [...auditRows(db, 'webhook.disabled'), ...auditRows(db, 'webhook.enabled')]
    expect(audits).toHaveLength(2)
    expect(audits[0]).toMatchObject({ workspaceId: 'w', target: endpoint.id })
    expect(audits.map((a) => a.actor).sort()).toEqual(['mem_1', 'mem_2'])
    expect(hooks.setEndpointEnabled(endpoint.id, 'other', false, { actor: 'm' }, db)).toBeNull()
  })
})

describe('audited rotation (WMG-003 rules 1, 5 and 8)', () => {
  it('returns the new secret once, keeps the old for the window, and audits', async () => {
    const db = await setup()
    const now = Date.now()
    const { endpoint, secret } = await endpointWithDelivery(db, now)
    const out = hooks.rotateEndpointSecretAudited(endpoint.id, 'w', { actor: 'mem_1', now }, db)!
    expect(out.secret.startsWith('whsec_')).toBe(true)
    expect(out.secret).not.toBe(secret)
    expect(JSON.stringify(out.endpoint)).not.toContain(out.secret)
    // Both secrets verify during the window; only the new one after.
    expect(hooks.secretsForDelivery(endpoint.id, db, now + 1000)).toEqual([out.secret, secret])
    expect(hooks.secretsForDelivery(endpoint.id, db, now + 25 * 3_600_000)).toEqual([out.secret])
    expect(out.endpoint.rotating).toBe(true)
    const audits = auditRows(db, 'webhook.secret.rotated')
    expect(audits).toHaveLength(1)
    expect(audits[0]).toMatchObject({ workspaceId: 'w', actor: 'mem_1', target: endpoint.id })
    expect(hooks.rotateEndpointSecretAudited(endpoint.id, 'other', { actor: 'm' }, db)).toBeNull()
  })
})
