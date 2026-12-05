/**
 * The workspace design policy and the decision a request gets (MKT-501).
 *
 * Nothing stores a policy yet, and the route says so instead of pretending: a read answers the
 * default policy with `persisted: false`, and a write answers 501 with a sentence naming what is
 * owed. A store put behind the port is how the refusal branches - a locked member theme, a locked
 * surface override, a contrast minimum the design misses, an exception that has run out - are
 * reachable here.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { DEFAULT_POLICY, EXCEPTION_MAX_DAYS } from '@learning-hub/core/design-systems/policy'
import { setDesignPolicyStore, type StoredDesignPolicy } from '@/server/design-policy-store'
import { getOwnerActorId } from '@learning-hub/db'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'designs-policy-')), 'db.sqlite')

const URL_BASE = 'http://localhost/api/designs'
const DAY = 86_400_000

function post(body: unknown): Request {
  return new Request(URL_BASE, {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** The account these requests act as. The handler answers for it, not for a field in the body. */
function actingActor(): string {
  ownerHeaders()
  const actorId = getOwnerActorId()
  if (!actorId) throw new Error('no owner is paired on this install')
  return actorId
}

async function call(body: unknown) {
  const api = await import('@/server/handlers/designs/route')
  return api.POST(post(body))
}

/** A memory store, standing in for the column that is owed. */
function useMemoryStore(initial?: StoredDesignPolicy) {
  let current: StoredDesignPolicy = initial ?? { policy: DEFAULT_POLICY, exceptions: [] }
  setDesignPolicyStore({
    read: () => current,
    write: (next) => {
      current = next
    },
  })
  return () => current
}

afterEach(() => setDesignPolicyStore(null))

const t = createTranslator('en').t

describe('with nowhere to keep a policy', () => {
  it('reads the default and says it is not stored', async () => {
    const body = await (await call({ action: 'policy.read' })).json()
    expect(body.policy).toEqual(DEFAULT_POLICY)
    expect(body.persisted).toBe(false)
    expect(body.locked).toBeNull()
  })

  it('refuses to save, and says what is owed rather than accepting it', async () => {
    const res = await call({
      action: 'policy.write',
      policy: { ...DEFAULT_POLICY, minContrast: 'AAA' },
    })
    expect(res.status).toBe(501)
    const body = await res.json()
    expect(body.persisted).toBe(false)
    expect(body.error).toContain('nowhere to keep a design policy')
  })

  it('decides against the default, so a member design is allowed', async () => {
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: false,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision).toEqual({ allowed: true, refusal: null, effectiveDesignId: 'sand' })
    expect(body.refusal).toBeNull()
    expect(body.persisted).toBe(false)
  })
})

describe('with a store behind the port', () => {
  it('keeps the policy an owner writes, and reads it back', async () => {
    const read = useMemoryStore()
    const res = await call({
      action: 'policy.write',
      policy: {
        defaultDesignId: 'workspace-default',
        allowMemberTheme: true,
        allowSurfaceOverride: true,
        minContrast: 'AAA',
      },
    })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.persisted).toBe(true)
    expect(body.locked).toEqual({ icon: 'lock', labelKey: 'design.policy.locked' })
    expect(t(body.locked.labelKey)).not.toBe('design.policy.locked')
    expect(read().policy.minContrast).toBe('AAA')
  })

  it('refuses a design that misses the contrast minimum, and names the admin role', async () => {
    useMemoryStore({
      policy: {
        defaultDesignId: 'workspace-default',
        allowMemberTheme: true,
        allowSurfaceOverride: true,
        minContrast: 'AAA',
      },
      exceptions: [],
    })
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: false,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision.allowed).toBe(false)
    expect(body.decision.refusal).toBe('contrast')
    expect(body.decision.effectiveDesignId).toBe('workspace-default')
    expect(body.refusal).toEqual({
      key: 'design.policy.refused.contrast',
      namesRole: 'admin',
      namesPerson: false,
    })
    expect(t(body.refusal.key)).not.toBe(body.refusal.key)
    expect(body.fallback).toEqual({ designId: 'workspace-default', notice: true })
  })

  it('refuses a member theme when the workspace keeps one design', async () => {
    useMemoryStore({
      policy: {
        defaultDesignId: 'workspace-default',
        allowMemberTheme: false,
        allowSurfaceOverride: true,
        minContrast: 'AA',
      },
      exceptions: [],
    })
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: false,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision.refusal).toBe('member_theme')
    expect(t(body.refusal.key)).not.toBe(body.refusal.key)
  })

  it('refuses a surface override when the workspace turns them off', async () => {
    useMemoryStore({
      policy: {
        defaultDesignId: null,
        allowMemberTheme: true,
        allowSurfaceOverride: false,
        minContrast: 'AA',
      },
      exceptions: [],
    })
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: true,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision.refusal).toBe('surface_override')
  })

  it('lets an exception inside its 90 days carry the same request through', async () => {
    const me = actingActor()
    const read = useMemoryStore()
    await call({
      action: 'policy.write',
      policy: {
        defaultDesignId: 'workspace-default',
        allowMemberTheme: true,
        allowSurfaceOverride: true,
        minContrast: 'AAA',
      },
      exceptions: [{ memberId: me, designId: 'sand', expiresAt: Date.now() + 10 * DAY }],
    })
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: false,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision.allowed).toBe(true)
    expect(body.decision.effectiveDesignId).toBe('sand')
    expect(body.fallback).toEqual({ designId: 'sand', notice: false })
    expect(read().exceptions).toHaveLength(1)
  })

  it('does not let an exception that has run out carry anything', async () => {
    const me = actingActor()
    useMemoryStore({
      policy: {
        defaultDesignId: 'workspace-default',
        allowMemberTheme: true,
        allowSurfaceOverride: true,
        minContrast: 'AAA',
      },
      exceptions: [{ memberId: me, designId: 'sand', expiresAt: Date.now() - DAY }],
    })
    const body = await (
      await call({
        action: 'policy.decide',
        designId: 'sand',
        surfaceOverride: false,
        contrast: 'AA',
      })
    ).json()
    expect(body.decision.allowed).toBe(false)
    expect(body.decision.refusal).toBe('contrast')
  })

  it('clamps an exception to 90 days when it is written', async () => {
    const read = useMemoryStore()
    const before = Date.now()
    await call({
      action: 'policy.write',
      policy: DEFAULT_POLICY,
      exceptions: [{ memberId: 'member-1', designId: 'sand', expiresAt: before + 365 * DAY }],
    })
    const [stored] = read().exceptions
    const after = Date.now()
    expect(stored.expiresAt).toBeLessThanOrEqual(after + EXCEPTION_MAX_DAYS * DAY)
    expect(stored.expiresAt).toBeGreaterThan(before + 89 * DAY)
  })
})
